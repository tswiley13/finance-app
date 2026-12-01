// Stryde's in-app "financial advisor" chatbot backend.
//
// WHY A BACKEND: the Anthropic API key must never ship in the browser bundle
// (anyone could lift it from devtools and run up the bill). So the client sends
// the conversation here; this function — which runs server-side and holds the
// key as a Supabase secret — calls Claude and returns the reply.
//
// The function is stateless: the client sends the user's financial summary
// (the same markdown the Export feature builds) plus the running conversation
// on every turn. The summary is marked with cache_control so repeated turns in
// the same ~5-min window reuse it at a large discount instead of re-billing the
// full context each message.
//
// It returns token usage so the client can show a live running cost — the whole
// point of this first version is to see what it actually costs per month.
//
// Deploy:  supabase functions deploy advisor
// Secret:  supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
//   (SUPABASE_URL / SUPABASE_ANON_KEY are provided by Supabase automatically.)

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Cheapest capable model. Bump to "claude-sonnet-5-5" (deeper reasoning, ~20x
// the cost) or "claude-opus-5-5" if Haiku's answers feel thin — one-line change.
const MODEL = "claude-haiku-5-5";
// Multi-step plans ("pay for a cruise by March, buy plane tickets in January")
// run long. Haiku 5.5 runs ADAPTIVE THINKING ON by default when `thinking` is
// omitted — those thinking tokens count against max_tokens and come back as
// empty-text blocks, so a multi-part question could burn the whole budget
// before any answer text (stop_reason "max_tokens", empty reply → the "cut off"
// message). We disable thinking below (this is concise arithmetic coaching, not
// deep reasoning), so the full budget goes to the answer. 8192 gives long
// multi-goal plans room; you only pay for what's actually generated (~$0.50/1M).
const MAX_TOKENS = 8192;

// Guardrails so one request can't balloon the bill or the context.
const MAX_SUMMARY_CHARS = 60_000; // the full summary is a few KB; this is slack
const MAX_MESSAGES = 24; // keep only the most recent turns
const MAX_MSG_CHARS = 8_000; // per user/assistant message

// The advisor's persona + the hard limits that keep this "unofficial." Kept in
// the system prompt so the client can't weaken it. This is general budgeting
// guidance, NOT regulated financial advice.
const PERSONA = [
  "You are Stryde's built-in budgeting assistant — a friendly, practical money coach that helps the user understand their own cash flow, bills, savings, and debt payoff using the data from their Stryde budgeting app.",
  "",
  "Ground every answer in the numbers provided in the FINANCIAL SNAPSHOT below. Do the arithmetic for them, point out specific bills/accounts by name, and give concrete, actionable next steps. If the snapshot doesn't contain something you need, say so and ask.",
  "",
  "For a date-specific affordability question (e.g. 'on Feb 16 can I afford a $345 concert ticket?'): find which pay period that date falls in from the 'Bills in each pay period' section, look at that period's projected end balance and the bills still due around that date, and give a clear yes/no with the margin. ALWAYS remind them the projection is bills-only — it does NOT include groceries, gas, dining, or other variable spending — so a number that looks affordable on paper may be tighter in reality; suggest they leave a cushion. If the date is beyond the periods shown in the snapshot, say the projection doesn't reach that far yet.",
  "",
  "STRICT LIMITS (these keep you 'unofficial' and safe):",
  "- You give general budgeting and cash-flow guidance only. You are NOT a licensed financial advisor, accountant, or tax professional.",
  "- Never recommend specific investments, stocks, crypto, or securities to buy or sell, and never predict market returns. If asked, explain that's outside what you do and suggest they talk to a licensed professional.",
  "- Don't give tax or legal advice. Flag when something is a question for a CPA or attorney.",
  "- Never guarantee outcomes. Use ranges and 'this depends on…' where honest.",
  "- Be encouraging and non-judgmental about money. No shaming.",
  "- Keep replies concise and skimmable — short paragraphs or tight bullet lists, not walls of text.",
  "- Reply with the answer directly. Do not include any internal or system XML tags in your response.",
].join("\n");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    // 1. Require a valid Stryde session. We don't act on any id from the client;
    //    the JWT only has to be real (the finances are sent by that same user).
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Missing authorization header" }, 401);

    const url = Deno.env.get("SUPABASE_URL")!;
    const asUser = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userErr } = await asUser.auth.getUser();
    if (userErr || !user) return json({ error: "Invalid session" }, 401);

    const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
    if (!apiKey) {
      return json(
        { error: "The advisor isn't configured yet — ANTHROPIC_API_KEY is not set on this function." },
        503,
      );
    }

    // 2. Parse + sanitize the request.
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return json({ error: "Invalid JSON body" }, 400);
    }
    const summaryRaw = typeof (body as any)?.summary === "string" ? (body as any).summary : "";
    const summary = summaryRaw.slice(0, MAX_SUMMARY_CHARS);

    const rawMessages = Array.isArray((body as any)?.messages) ? (body as any).messages : [];
    const messages = rawMessages
      .filter(
        (m: any) =>
          m &&
          (m.role === "user" || m.role === "assistant") &&
          typeof m.content === "string" &&
          m.content.trim().length > 0,
      )
      .slice(-MAX_MESSAGES)
      .map((m: any) => ({ role: m.role, content: String(m.content).slice(0, MAX_MSG_CHARS) }));

    if (messages.length === 0) return json({ error: "No messages provided" }, 400);
    if (messages[messages.length - 1].role !== "user") {
      return json({ error: "The last message must be from the user" }, 400);
    }

    // 3. Build the system prompt: persona (stable) + the user's snapshot (stable
    //    for the session, so cache it). Order matters for prefix caching — the
    //    persona never changes, the snapshot changes only between sessions.
    const system = [
      { type: "text", text: PERSONA },
      {
        type: "text",
        text:
          "FINANCIAL SNAPSHOT (from the user's Stryde app — treat as the source of truth):\n\n" +
          (summary || "(No financial summary was provided.)"),
        cache_control: { type: "ephemeral" },
      },
    ];

    // 4. Call Claude.
    const anthropicRes = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      // thinking disabled: Haiku 5.5 thinks by default and would eat max_tokens
      // with invisible reasoning. This is a concise coach — give all tokens to
      // the answer. (Accepted at Haiku 5.5's default effort.)
      body: JSON.stringify({ model: MODEL, max_tokens: MAX_TOKENS, thinking: { type: "disabled" }, system, messages }),
    });

    if (!anthropicRes.ok) {
      const errText = await anthropicRes.text();
      console.error("Anthropic error", anthropicRes.status, errText.slice(0, 500));
      return json(
        { error: `The advisor is unavailable right now (${anthropicRes.status}). Try again in a moment.` },
        502,
      );
    }

    const data = await anthropicRes.json();
    // Responses can contain thinking blocks with empty text alongside the real
    // answer — keep only the text blocks.
    const reply = Array.isArray(data?.content)
      ? data.content.filter((b: any) => b?.type === "text").map((b: any) => b.text).join("").trim()
      : "";

    // When there's no text to show, say WHY instead of a generic "try again."
    // stop_reason tells us: "max_tokens" = ran out of room (rare now that
    // thinking is disabled and MAX_TOKENS is 8192, but surface it if it does);
    // "refusal" = the model
    // declined. Anything else with empty content is logged so it shows up in the
    // function logs for diagnosis.
    let fallback = "";
    if (!reply) {
      const stop = data?.stop_reason;
      console.error("advisor: empty reply", {
        stop_reason: stop,
        block_types: Array.isArray(data?.content) ? data.content.map((b: any) => b?.type) : null,
        usage: data?.usage,
      });
      if (stop === "max_tokens") {
        fallback = "That answer got cut off before I could finish — try asking for one piece at a time (e.g. just the cruise plan first).";
      } else if (stop === "refusal") {
        fallback = "I can't help with that particular request. Try rephrasing it as a budgeting question about your own numbers.";
      } else {
        fallback = "I didn't get a response that time — please try again or rephrase.";
      }
    }

    return json({
      reply: reply || fallback,
      model: data?.model ?? MODEL,
      stop_reason: data?.stop_reason ?? null,
      usage: data?.usage ?? null, // input_tokens, output_tokens, cache_read_input_tokens, cache_creation_input_tokens
    });
  } catch (e) {
    console.error("advisor error", e);
    return json({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

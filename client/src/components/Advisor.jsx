import { useState, useRef, useEffect, useMemo } from "react";
import { Sparkles, X, Send, Loader2 } from "lucide-react";
import { supabase } from "../supabase";

// In-app "financial advisor" chat. Talks to the `advisor` Supabase Edge
// Function (which holds the Anthropic key server-side). The user's financial
// summary — the same markdown the Export feature builds — is captured when the
// panel opens and sent as context with each turn.
//
// Shows a live running cost so we can see what the feature actually costs.

// $ per 1M tokens, mirroring the edge function's MODEL. Keep in sync if you
// change the model there. (Haiku 5.5 pricing for prompts up to 100K tokens.)
const PRICING = {
  "claude-haiku-5-5": { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 },
  "claude-sonnet-5-5": { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
  "claude-opus-5-5": { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 },
};

function costOf(model, usage) {
  if (!usage) return 0;
  const p = PRICING[model] || PRICING["claude-haiku-5-5"];
  const inp = usage.input_tokens || 0;
  const out = usage.output_tokens || 0;
  const cr = usage.cache_read_input_tokens || 0;
  const cw = usage.cache_creation_input_tokens || 0;
  return (inp * p.input + out * p.output + cr * p.cacheRead + cw * p.cacheWrite) / 1_000_000;
}

const STARTERS = [
  "Where can I cut back to save more?",
  "What's the fastest way to pay off my debt?",
  "Can I afford a $500 purchase this month?",
  "Explain where my money is going.",
];

// Tiny, dependency-free markdown-ish renderer: **bold**, bullet lines, and
// paragraph breaks. Good enough for chat replies; no HTML injection (we only
// ever build React text nodes).
function renderText(text) {
  const lines = String(text).split("\n");
  const out = [];
  let bullets = null;
  const flush = () => {
    if (bullets) {
      out.push(
        <ul key={`u${out.length}`} style={{ margin: "4px 0", paddingLeft: "18px" }}>
          {bullets.map((b, i) => (
            <li key={i} style={{ marginBottom: "3px" }}>{inline(b)}</li>
          ))}
        </ul>,
      );
      bullets = null;
    }
  };
  lines.forEach((raw) => {
    const line = raw.replace(/\s+$/, "");
    const m = line.match(/^\s*[-*]\s+(.*)$/);
    if (m) {
      (bullets ||= []).push(m[1]);
    } else if (line.trim() === "") {
      flush();
    } else {
      flush();
      out.push(<p key={`p${out.length}`} style={{ margin: "4px 0" }}>{inline(line)}</p>);
    }
  });
  flush();
  return out;
}
function inline(s) {
  // Split on **bold** and render the odd segments bold.
  return String(s)
    .split(/(\*\*[^*]+\*\*)/g)
    .filter(Boolean)
    .map((seg, i) =>
      seg.startsWith("**") && seg.endsWith("**") ? (
        <strong key={i}>{seg.slice(2, -2)}</strong>
      ) : (
        <span key={i}>{seg}</span>
      ),
    );
}

export default function Advisor({ open, onClose, getSummary }) {
  const [messages, setMessages] = useState([]); // {role, content}
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [cost, setCost] = useState(0);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  // Capture the financial snapshot once per open, so the whole session reasons
  // over a consistent picture (and the cached context stays stable).
  const summary = useMemo(() => {
    if (!open) return "";
    try {
      return getSummary?.()?.markdown || "";
    } catch {
      return "";
    }
  }, [open, getSummary]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, loading]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
  }, [open]);

  async function send(text) {
    const content = (text ?? input).trim();
    if (!content || loading) return;
    setError("");
    setInput("");
    const next = [...messages, { role: "user", content }];
    setMessages(next);
    setLoading(true);
    try {
      const { data, error: fnErr } = await supabase.functions.invoke("advisor", {
        body: { summary, messages: next },
      });
      if (fnErr) {
        // Pull the function's JSON {error} out of the HTTP error if present.
        let msg = fnErr.message || "Something went wrong.";
        try {
          const body = await fnErr.context?.json?.();
          if (body?.error) msg = body.error;
        } catch { /* keep msg */ }
        throw new Error(msg);
      }
      if (data?.error) throw new Error(data.error);
      setMessages((m) => [...m, { role: "assistant", content: data.reply }]);
      setCost((c) => c + costOf(data.model, data.usage));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      // Drop the optimistic user turn's pairing visually? No — keep it; the
      // error banner explains what happened and they can retry.
    } finally {
      setLoading(false);
    }
  }

  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 90 }}
      />
      {/* Panel */}
      <div
        style={{
          position: "fixed", top: 0, right: 0, bottom: 0, zIndex: 91,
          width: "min(440px, 100vw)", display: "flex", flexDirection: "column",
          background: "#1A1830", borderLeft: "1px solid rgba(255,255,255,0.1)",
          boxShadow: "-16px 0 48px rgba(0,0,0,0.5)", fontFamily: "'Inter', sans-serif",
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "16px", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "32px", height: "32px", borderRadius: "9px", background: "rgba(108,99,255,0.18)" }}>
            <Sparkles size={17} style={{ color: "#A99DFF" }} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: "15px", fontWeight: 700, color: "#F0F6FC" }}>AI Advisor</div>
            <div style={{ fontSize: "11px", color: "#8B8FA8" }}>Budgeting help from your own numbers</div>
          </div>
          <button onClick={onClose} aria-label="Close" style={{ background: "none", border: "none", color: "#8B8FA8", cursor: "pointer", padding: "4px" }}>
            <X size={20} />
          </button>
        </div>

        {/* Disclaimer */}
        <div style={{ padding: "8px 16px", fontSize: "10.5px", lineHeight: 1.4, color: "#8B8FA8", background: "rgba(255,255,255,0.03)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
          General budgeting guidance based on your Stryde data — <strong style={{ color: "#A99DFF" }}>not professional financial advice</strong>. For investment, tax, or legal decisions, talk to a licensed professional.
        </div>

        {/* Messages */}
        <div ref={scrollRef} style={{ flex: 1, overflowY: "auto", padding: "16px", display: "flex", flexDirection: "column", gap: "12px" }}>
          {messages.length === 0 && !loading && (
            <div style={{ color: "#C9CDE0", fontSize: "13px" }}>
              <p style={{ marginTop: 0 }}>Hi! Ask me anything about your budget, bills, savings, or debt. I'll use the numbers from your Stryde app.</p>
              <div style={{ display: "flex", flexDirection: "column", gap: "7px", marginTop: "12px" }}>
                {STARTERS.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    style={{ textAlign: "left", padding: "9px 12px", borderRadius: "9px", background: "rgba(108,99,255,0.1)", border: "1px solid rgba(108,99,255,0.28)", color: "#C9BFFF", fontSize: "12.5px", cursor: "pointer", fontFamily: "inherit" }}
                  >
                    {s}
                  </button>
                ))}
              </div>
              {!summary && (
                <p style={{ color: "#F59E6B", fontSize: "11.5px", marginTop: "14px" }}>
                  Heads up: no financial summary was captured — open the advisor from the dashboard so it can read your current numbers.
                </p>
              )}
            </div>
          )}

          {messages.map((m, i) => (
            <div
              key={i}
              style={{
                alignSelf: m.role === "user" ? "flex-end" : "flex-start",
                maxWidth: "88%",
                padding: "9px 13px",
                borderRadius: m.role === "user" ? "14px 14px 3px 14px" : "14px 14px 14px 3px",
                background: m.role === "user" ? "#6C63FF" : "rgba(255,255,255,0.06)",
                color: m.role === "user" ? "#fff" : "#E8EAF2",
                fontSize: "13px", lineHeight: 1.5,
                whiteSpace: "pre-wrap", wordBreak: "break-word",
              }}
            >
              {m.role === "user" ? m.content : <div>{renderText(m.content)}</div>}
            </div>
          ))}

          {loading && (
            <div style={{ alignSelf: "flex-start", display: "flex", alignItems: "center", gap: "7px", color: "#8B8FA8", fontSize: "12.5px", padding: "4px 2px" }}>
              <Loader2 size={15} style={{ animation: "advisor-spin 1s linear infinite" }} /> Thinking…
            </div>
          )}

          {error && (
            <div style={{ alignSelf: "stretch", padding: "9px 12px", borderRadius: "9px", background: "rgba(248,113,113,0.12)", border: "1px solid rgba(248,113,113,0.35)", color: "#FCA5A5", fontSize: "12px" }}>
              {error}
            </div>
          )}
        </div>

        {/* Composer */}
        <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", padding: "12px 14px" }}>
          <div style={{ display: "flex", gap: "8px", alignItems: "flex-end" }}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder="Ask about your budget…"
              rows={1}
              style={{
                flex: 1, resize: "none", maxHeight: "120px", padding: "10px 12px",
                borderRadius: "11px", background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.12)", color: "#F0F6FC",
                fontSize: "13px", fontFamily: "inherit", outline: "none", lineHeight: 1.4,
              }}
            />
            <button
              onClick={() => send()}
              disabled={loading || !input.trim()}
              aria-label="Send"
              style={{
                display: "flex", alignItems: "center", justifyContent: "center",
                width: "40px", height: "40px", borderRadius: "11px", flexShrink: 0,
                background: loading || !input.trim() ? "rgba(108,99,255,0.3)" : "#6C63FF",
                border: "none", color: "#fff",
                cursor: loading || !input.trim() ? "default" : "pointer",
              }}
            >
              <Send size={17} />
            </button>
          </div>
          <div style={{ marginTop: "7px", fontSize: "10.5px", color: "#6B6F85", textAlign: "right" }}>
            This session: ~{cost < 0.01 ? `${(cost * 100).toFixed(2)}¢` : `$${cost.toFixed(3)}`}
          </div>
        </div>
      </div>
      <style>{`@keyframes advisor-spin { to { transform: rotate(360deg); } }`}</style>
    </>
  );
}

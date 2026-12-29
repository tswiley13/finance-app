import { useState, useEffect, useRef, Fragment } from "react";
import { useSearchParams } from "react-router-dom";
import { buildFinancialSummary } from "../financialSummary";
import Advisor from "../components/Advisor";
import SpendingPlan from "../components/SpendingPlan";
import { usePlaidLink } from "react-plaid-link";
import { supabase } from "../supabase";
import { QRCodeSVG as QRCode } from "qrcode.react";
import {
  LayoutDashboard,
  Receipt,
  Wallet,
  CreditCard,
  Tag,
  Calendar,
  TrendingDown,
  TrendingUp,
  BarChart2,
  Settings,
  LogOut,
  UserPlus,
  Landmark,
  Menu,
  X,
  RefreshCw,
  Download,
  Copy,
  FileText,
  Table,
  PieChart,
  Sparkles,
} from "lucide-react";

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=DM+Mono:wght@400;500&display=swap');

  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #13111F; color: #F0F6FC; font-family: 'Inter', sans-serif; -webkit-font-smoothing: antialiased; }

  .app-shell { display: flex; min-height: 100vh; max-width: 100%; min-width: 0; overflow-x: clip; }

  .sidebar {
    width: 260px; flex-shrink: 0; background: #13111F;
    display: flex; flex-direction: column;
    position: fixed; top: 0; left: 0; bottom: 0;
  }

  .sidebar-logo { height: 88px; padding: 0 20px; display: flex; flex-direction: column; justify-content: center; border-bottom: 1px solid rgba(255,255,255,0.06); flex-shrink: 0; }
  .logo-text { font-size: 22px; font-weight: 800; letter-spacing: 0.06em; color: #F0F6FC; text-transform: uppercase; }
  .logo-tag { font-size: 11px; color: #6C63FF; letter-spacing: 0.2em; text-transform: uppercase; margin-top: 3px; font-weight: 500; }

  .nav { padding: 8px 12px; flex: 1; display: flex; flex-direction: column; gap: 1px; overflow-y: auto; }
  .nav-label { font-size: 9px; color: #5C6080; letter-spacing: 0.15em; text-transform: uppercase; padding: 0 8px; margin: 20px 0 4px; font-weight: 600; }
  .nav-item { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 7px; cursor: pointer; font-size: 13px; color: #8B8FA8; font-weight: 400; transition: all 0.1s ease; border: none; background: none; width: 100%; text-align: left; font-family: 'Inter', sans-serif; }
  .nav-item:hover { background: rgba(108,99,255,0.1); color: #F0F6FC; }
  .nav-item.active { background: rgba(108,99,255,0.15); color: #6C63FF; font-weight: 500; }
  .nav-dot { width: 5px; height: 5px; border-radius: 50%; background: #6C63FF; flex-shrink: 0; }
  .nav-dot-muted { width: 5px; height: 5px; border-radius: 50%; background: rgba(255,255,255,0.15); flex-shrink: 0; }

  .sidebar-footer { padding: 12px; border-top: 1px solid rgba(255,255,255,0.06); }
  .signout-btn { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 7px; cursor: pointer; font-size: 13px; color: #8B8FA8; border: none; background: none; width: 100%; text-align: left; font-family: 'Inter', sans-serif; transition: all 0.1s ease; }
  .signout-btn:hover { background: rgba(255,255,255,0.05); color: rgba(255,255,255,0.6); }

  .main { margin-left: 260px; flex: 1; min-width: 0; padding: 0; max-width: 100%; overflow-x: clip; }

  .topbar { display: flex; justify-content: space-between; align-items: center; height: 88px; padding: 0 32px; border-bottom: 1px solid rgba(255,255,255,0.05); margin-bottom: 0; }
  .welcome-name { font-size: 20px; font-weight: 700; color: #F0F6FC; letter-spacing: -0.02em; }
  .welcome-date { font-size: 12px; color: #8B8FA8; margin-top: 3px; }

  .period-badge { background: rgba(108,99,255,0.08); border: 1px solid rgba(108,99,255,0.2); border-radius: 10px; padding: 10px 16px; text-align: center; }
  .period-label { font-size: 13px; font-weight: 600; color: #F0F6FC; margin-bottom: 4px; }
  .period-name { font-size: 13px; font-weight: 600; color: #F0F6FC; margin-top: 3px; }
  .period-dates { font-size: 13px; color: #00D4AA; margin-top: 6px; font-family: 'DM Mono', monospace; }

  .content-area { padding: 28px 32px 60px; width: 100%; max-width: 100%; min-width: 0; overflow-x: clip; }

  .stat-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 28px; }
  .stat-card { background: #1A1826; border: 1px solid rgba(255,255,255,0.06); border-radius: 12px; padding: 20px 22px; position: relative; overflow: hidden; }
  .stat-card::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 1px; background: linear-gradient(90deg, rgba(0,212,170,0.8), transparent); }
  .stat-label { font-size: 10px; color: #8B8FA8; letter-spacing: 0.1em; text-transform: uppercase; font-weight: 600; margin-bottom: 10px; }
  .stat-amount { font-family: 'DM Mono', monospace; font-size: 26px; font-weight: 500; color: #00D4AA; line-height: 1; }
  .stat-amount.neutral { color: #4ADE80; }
  .stat-amount.negative { color: #F87171; }

  .dashboard-grid { display: grid; grid-template-columns: 1.45fr 1fr; gap: 12px; align-items: start; width: 100%; }
  .dashboard-left { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
  .dashboard-right { display: flex; flex-direction: column; gap: 12px; min-width: 0; }

  .panel { background: #1A1826; border: 1px solid rgba(255,255,255,0.06); border-radius: 12px; padding: 20px; transition: border-color 0.2s ease, box-shadow 0.2s ease; }
  .panel:hover { border-color: rgba(108,99,255,0.3); box-shadow: 0 0 0 1px rgba(108,99,255,0.1), 0 4px 20px rgba(108,99,255,0.05); }
  .panel-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
  .panel-title { font-size: 11px; color: #8B8FA8; letter-spacing: 0.1em; text-transform: uppercase; font-weight: 600; }
  .panel-count { font-size: 11px; color: #8B8FA8; font-family: 'DM Mono', monospace; }

  .row-item { display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid rgba(255,255,255,0.04); }
  .row-item:last-child { border-bottom: none; }
  .row-name { font-size: 13.5px; color: #F0F6FC; font-weight: 500; }
  .row-sub { font-size: 11px; color: #8B8FA8; margin-top: 3px; }
  .row-amount { font-family: 'DM Mono', monospace; font-size: 14px; color: #00D4AA; font-weight: 500; }
  .empty-state { font-size: 13px; color: #5C6080; font-style: italic; padding: 16px 0; }

  .accumulating-bar { height: 2px; background: rgba(255,255,255,0.06); border-radius: 2px; margin-top: 8px; overflow: hidden; }
  .accumulating-fill { height: 100%; background: linear-gradient(90deg, #00D4AA, #6C63FF); border-radius: 2px; }

  .tag { display: inline-block; font-size: 9px; letter-spacing: 0.08em; text-transform: uppercase; padding: 2px 7px; border-radius: 4px; background: rgba(108,99,255,0.15); color: #6C63FF; margin-left: 8px; vertical-align: middle; font-weight: 600; }

  .content-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }

  .stat-row-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 28px; }
  .stat-row-5 { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; margin-bottom: 28px; }
  .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

  /* At <=1024px the sidebar is hidden (see index.css), so the content area is
     full-width-but-narrow — exactly a tablet / unfolded-foldable / split-screen.
     Collapse the two-column bodies and multi-column stat rows at the SAME
     breakpoint so there is no dead zone where a desktop layout renders in a
     tablet-width space and overflows. */
  @media (max-width: 1024px) {
    .stat-row-4 { grid-template-columns: repeat(2, 1fr) !important; gap: 8px !important; }
    .stat-row-5 { grid-template-columns: repeat(2, 1fr) !important; gap: 8px !important; }
    .stat-amount { font-size: 20px !important; }
    .dashboard-grid { grid-template-columns: 1fr !important; }
    .content-grid { grid-template-columns: 1fr !important; }
    .stat-row { grid-template-columns: repeat(2, 1fr) !important; }
  }

  /* Reclaim horizontal room on phones so the dense What-If rows aren't cramped. */
  @media (max-width: 768px) {
    .content-area { padding: 16px 12px 40px !important; }
  }

  @media (max-width: 640px) {
    .stat-row { grid-template-columns: 1fr !important; }
    .form-grid { grid-template-columns: 1fr !important; }
  }

  .desktop-only { display: flex; }
  .mobile-only { display: none; }

  .hamburger-btn {
    display: none;
    align-items: center; justify-content: center;
    background: none; border: none; cursor: pointer;
    color: #F0F6FC; padding: 6px; border-radius: 6px;
    transition: background 0.15s ease;
  }
  .hamburger-btn:hover { background: rgba(255,255,255,0.08); }

  .topbar-greeting { display: flex; flex-direction: column; gap: 1px; }
  .topbar-period { }

  .mobile-nav-overlay {
    display: none;
    position: fixed; inset: 0; background: rgba(0,0,0,0.55); z-index: 199;
  }
  .mobile-nav-drawer {
    display: none;
    flex-direction: column;
    position: fixed; top: 0; left: 0; bottom: 0; width: 280px;
    background: #13111F; z-index: 200;
    border-right: 1px solid rgba(255,255,255,0.08);
    overflow-y: auto;
  }
  .mobile-nav-drawer-header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 20px 16px; border-bottom: 1px solid rgba(255,255,255,0.06);
  }
  .mobile-nav-drawer-logo {
    font-size: 20px; font-weight: 800; letter-spacing: 0.06em;
    color: #F0F6FC; text-transform: uppercase;
  }
  .mobile-nav-close {
    background: none; border: none; cursor: pointer;
    color: #8B8FA8; padding: 4px; border-radius: 6px;
  }
  .mobile-nav-drawer-nav { padding: 8px 12px; flex: 1; display: flex; flex-direction: column; gap: 1px; }
  .mobile-nav-drawer-footer { padding: 12px; border-top: 1px solid rgba(255,255,255,0.06); }
`;

const SUPABASE_FUNCTIONS_URL = "https://zxrmeucubrcbuhqxtjco.supabase.co/functions/v1";

function PlaidLinkOpener({ token, onSuccess, onExit }) {
  const { open, ready } = usePlaidLink({ token, onSuccess, onExit });
  useEffect(() => {
    if (ready) open();
  }, [ready, open]);
  return null;
}

// A single "Move to <account>" row. Each entry is a NEW transfer the user just
// made — the empty field adds to the running total, so they never have to add
// it up themselves. The row shows what's still left to move. `transferred` is
// the saved running total; `onSave(total)` persists it (0 clears).
function MoveRow({ name, isSavings, needed, transferred, isCurrent, onSave, fmt }) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const moved = Math.min(transferred || 0, needed);
  const remaining = Math.max(0, needed - moved);
  const done = remaining < 0.01 && needed > 0;
  const money = (n) => `$${fmt(n)}`;

  function addMove() {
    const add = Math.max(0, parseFloat(draft) || 0);
    if (add > 0) onSave(Math.min(needed, (transferred || 0) + add));
    setDraft("");
    setAdding(false);
  }
  function cancel() { setDraft(""); setAdding(false); }

  const btn = (bg, border, color) => ({ fontSize: "11px", fontWeight: 600, padding: "3px 10px", borderRadius: "5px", cursor: "pointer", border, background: bg, color });

  return (
    <div style={{ padding: "7px 0", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px" }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: "13px", color: done ? "#6E7681" : "#F0F6FC", textDecoration: done ? "line-through" : "none" }}>
            {name}{isSavings ? " · savings" : ""}
          </div>
          {isCurrent && transferred > 0 && (
            <div style={{ fontSize: "10px", color: done ? "#4ADE80" : "#8B8FA8", marginTop: "2px" }}>
              {done ? `✓ ${money(moved)} moved` : `${money(moved)} moved · ${money(remaining)} left`}
              {" · "}
              <span onClick={() => onSave(0)} style={{ color: "#6E7681", cursor: "pointer", textDecoration: "underline" }}>reset</span>
            </div>
          )}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          {/* Headline: what's still left to move (full amount when nothing's logged). */}
          <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: done ? "#6E7681" : "#60A5FA", whiteSpace: "nowrap" }}>
            {money(isCurrent ? remaining : needed)}
          </span>
          {isCurrent && !done && !adding && (
            <>
              <button onClick={() => { setDraft(""); setAdding(true); }} style={btn("rgba(96,165,250,0.12)", "1px solid rgba(96,165,250,0.4)", "#60A5FA")}>+ Add</button>
              <button onClick={() => onSave(needed)} title="Mark the whole amount moved" style={btn("transparent", "1px solid rgba(255,255,255,0.12)", "#8B8FA8")}>All</button>
            </>
          )}
        </div>
      </div>
      {isCurrent && adding && !done && (
        <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "7px", flexWrap: "wrap" }}>
          <span style={{ fontSize: "11px", color: "#8B8FA8" }}>I just moved</span>
          <input
            type="number" inputMode="decimal" autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") addMove(); if (e.key === "Escape") cancel(); }}
            placeholder="amount"
            style={{ width: "92px", padding: "5px 7px", fontSize: "12px", fontFamily: "'DM Mono', monospace", background: "#0D1117", border: "1px solid rgba(96,165,250,0.4)", borderRadius: "5px", color: "#F0F6FC" }}
          />
          <span style={{ fontSize: "11px", color: "#8B8FA8" }}>into {name}</span>
          <button onClick={addMove} style={btn("rgba(96,165,250,0.15)", "1px solid rgba(96,165,250,0.4)", "#60A5FA")}>Save</button>
          <button onClick={cancel} style={btn("transparent", "1px solid rgba(255,255,255,0.12)", "#8B8FA8")}>Cancel</button>
        </div>
      )}
    </div>
  );
}

function PlaidConnectButton({ userId, onSuccess, updateMode = false, label }) {
  const [linkToken, setLinkToken] = useState(null);
  const [fetching, setFetching] = useState(false);
  const [plaidError, setPlaidError] = useState(null);

  async function fetchLinkToken() {
    setFetching(true);
    setPlaidError(null);
    try {
      const { data, error } = await supabase.functions.invoke("plaid-create-link-token", {
        body: { user_id: userId, update_mode: updateMode },
      });
      if (error) throw error;
      if (data?.link_token) {
        setLinkToken(data.link_token);
      } else {
        setPlaidError(data?.error_message || data?.error || JSON.stringify(data));
        setFetching(false);
      }
    } catch (err) {
      setPlaidError(err.message);
      setFetching(false);
    }
  }

  async function handleSuccess(public_token, metadata) {
    if (!updateMode) {
      // Full connect — exchange for a new access token
      await supabase.functions.invoke("plaid-exchange-token", {
        body: {
          public_token,
          institution_name: metadata.institution?.name,
          accounts: metadata.accounts,
        },
      });
    }
    // Update mode — existing token is now reactivated, just sync
    setLinkToken(null);
    setFetching(false);
    onSuccess();
  }

  function handleExit() {
    setLinkToken(null);
    setFetching(false);
  }

  return (
    <div>
      {linkToken && (
        <PlaidLinkOpener token={linkToken} onSuccess={handleSuccess} onExit={handleExit} />
      )}
      <button
        onClick={fetchLinkToken}
        disabled={fetching}
        style={{
          background: fetching ? "#2D2B45" : "none",
          border: `1px solid ${updateMode ? "rgba(251,191,36,0.5)" : "rgba(108,99,255,0.5)"}`,
          color: updateMode ? "#FBBF24" : "#6C63FF",
          padding: "8px 16px",
          borderRadius: "8px",
          cursor: fetching ? "not-allowed" : "pointer",
          fontSize: "13px",
          fontWeight: "600",
          fontFamily: "'Inter', sans-serif",
        }}
      >
        {fetching ? "Connecting..." : updateMode ? "Reconnect Bank" : (label || "+ Connect Bank")}
      </button>
      {plaidError && (
        <div style={{ fontSize: "12px", color: "#F87171", marginTop: "8px", maxWidth: "260px", wordBreak: "break-word" }}>
          {plaidError}
        </div>
      )}
    </div>
  );
}

function localDateStr(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

// Monthly-average multipliers. Biweekly = 26 checks/yr ÷ 12 (NOT ×2, which drops
// the two extra-paycheck months a year); weekly = 52/12. Used everywhere a "per
// month" estimate is shown so the Income page, Bills page and Monthly Overview
// all agree. billMult returns 0 for one-time so those never count as recurring.
function billMult(freq) {
  const f = freq || "monthly";
  if (f === "payday" || f === "biweekly") return 26 / 12;
  if (f === "weekly") return 52 / 12;
  if (f === "semi-monthly") return 2;
  if (f === "quarterly") return 1 / 3;
  if (f === "annually") return 1 / 12;
  if (f === "one-time") return 0;
  return 1;
}
function incMult(freq) {
  if (freq === "biweekly") return 26 / 12;
  if (freq === "weekly") return 52 / 12;
  return 1;
}

const DEFAULT_CATEGORIES = [
  { name: "Housing" },
  { name: "Utilities" },
  { name: "Insurance" },
  { name: "Subscriptions" },
  { name: "Loans" },
  { name: "Transportation" },
  { name: "Food & Gas" },
  { name: "Savings" },
  { name: "Other" },
];

// Common household expense categories seeded into a new monthly budget so users
// aren't staring at a blank page. Bill-backed categories (whatever the user's
// bills already use) get merged in on top of these when the template is created.
const BUDGET_TEMPLATE = [
  "Housing / Rent",
  "Utilities",
  "Groceries",
  "Dining Out",
  "Transportation",
  "Auto & Gas",
  "Insurance",
  "Health & Medical",
  "Phone & Internet",
  "Subscriptions",
  "Entertainment",
  "Personal Care",
  "Clothing",
  "Childcare",
  "Pets",
  "Debt Payments",
  "Gifts & Donations",
  "Savings",
  "Miscellaneous",
];

// Variable (weekly) spending — groceries, gas, and other day-to-day costs that
// aren't scheduled bills. Each category is { id, name, amount, cadence }. This
// MUST match shared/src/finance.js:periodVariableSpending so web, mobile, and
// macOS reduce End Balance by the same amount.
const DAYS_PER_MONTH = 30.4375; // 365.25 / 12
const DAY_MS = 86400000;

// What the categories cost over one pay period. For the current period we only
// count days from `today` forward — spending before today is already reflected
// in the live balance, so counting the whole period would double-subtract it.
function periodVariableSpending(categories, periodStart, periodEnd, today = null, filter = null) {
  if (!Array.isArray(categories) || categories.length === 0) return 0;
  const start = today && today > periodStart ? today : periodStart;
  const days = Math.max(0, (periodEnd - start) / DAY_MS);
  if (days <= 0) return 0;
  return categories.reduce((sum, c) => {
    if (filter && !filter(c)) return sum;
    const amount = Number(c?.amount) || 0;
    if (amount <= 0) return sum;
    const perDay = c?.cadence === "monthly" ? amount / DAYS_PER_MONTH : amount / 7;
    return sum + perDay * days;
  }, 0);
}

// A budget line tagged "pay yourself" savings. Such a line still leaves checking
// (reduces End Balance) but ALSO grows the projected Savings balance.
const isSavingsBudgetLine = (c) => c?.kind === "savings";
function periodSavingsBudget(categories, periodStart, periodEnd, today = null) {
  return periodVariableSpending(categories, periodStart, periodEnd, today, isSavingsBudgetLine);
}

// Monthly-equivalent total of all categories — for the AI snapshot / summary.
function monthlyVariableSpending(categories) {
  if (!Array.isArray(categories)) return 0;
  return categories.reduce((sum, c) => {
    const amount = Number(c?.amount) || 0;
    if (amount <= 0) return sum;
    return sum + (c?.cadence === "monthly" ? amount : amount * (DAYS_PER_MONTH / 7));
  }, 0);
}

function Dashboard() {
  const [household, setHousehold] = useState(null);
  const [payPeriods, setPayPeriods] = useState([]);
  const [income, setIncome] = useState([]);
  const [bills, setBills] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeNav, setActiveNav] = useState("dashboard");
  const [isMobile, setIsMobile] = useState(typeof window !== "undefined" && window.innerWidth <= 640);
  // Mid-size widths (unfolded foldables, small tablets, split-screen) are above
  // the phone breakpoint but too narrow for the multi-column desktop layout —
  // its wide stat numbers overflow. Treat them as "narrow": stack to one column.
  // <=1024 matches where the sidebar hides: below it the usable content area is
  // tablet-width, so two-column bodies must collapse to one.
  const [isNarrow, setIsNarrow] = useState(typeof window !== "undefined" && window.innerWidth <= 1024);
  const [scrollToInvite, setScrollToInvite] = useState(false);
  const [editingBill, setEditingBill] = useState(null);
  const [billName, setBillName] = useState("");
  const [billAmount, setBillAmount] = useState("");
  const [dueDay, setDueDay] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [billCategory, setBillCategory] = useState("");
  const [billFormError, setBillFormError] = useState("");
  const [billOwner, setBillOwner] = useState("joint");
  const [billAccountId, setBillAccountId] = useState("");
  const [transferToAccountId, setTransferToAccountId] = useState("");
  const [isTransferItem, setIsTransferItem] = useState(false); // Bill (leaves you) vs Transfer (to your own account)
  const [isBillAccumulating, setIsBillAccumulating] = useState(false);
  const [isVariable, setIsVariable] = useState(false);
  const [billFrequency, setBillFrequency] = useState("");
  const [billDueDay2, setBillDueDay2] = useState("");
  const [billDueDate, setBillDueDate] = useState(""); // exact date for a one-time payment
  const [billStartDate, setBillStartDate] = useState(""); // when a recurring bill first becomes active (blank = already active)
  // Latest dashboard projection, captured during render so Export can reuse the
  // exact numbers shown on the tiles (no re-deriving the pay-period chain).
  const exportRef = useRef({ rows: [], snapshot: null });
  // Prevents two pay-period regenerations from racing (which duplicates periods).
  const regenLock = useRef(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showAdvisor, setShowAdvisor] = useState(false);
  const [showSpendingPlan, setShowSpendingPlan] = useState(false);
  const [exportToast, setExportToast] = useState("");
  const [billDueMonth, setBillDueMonth] = useState("");
  const [quickEditBillAmountId, setQuickEditBillAmountId] = useState(null);
  const [quickEditBillAmountVal, setQuickEditBillAmountVal] = useState("");
  const [showBillForm, setShowBillForm] = useState(false);
  const [showAdvancedBill, setShowAdvancedBill] = useState(false);
  const [editingIncome, setEditingIncome] = useState(null);
  const [showIncomeForm, setShowIncomeForm] = useState(false);
  const [incomeName, setIncomeName] = useState("");
  const [incomeOwner, setIncomeOwner] = useState("joint");
  const [incomeType, setIncomeType] = useState("salary");
  const [incomeFrequency, setIncomeFrequency] = useState("biweekly");
  const [fixedAmount, setFixedAmount] = useState("");
  const [nextPayDate, setNextPayDate] = useState("");
  const [depositAccountId, setDepositAccountId] = useState("");
  const [editingAccount, setEditingAccount] = useState(null);
  const [showAccountForm, setShowAccountForm] = useState(false);
  const [accountName, setAccountName] = useState("");
  const [bankName, setBankName] = useState("");
  const [lastFour, setLastFour] = useState("");
  const [accountType, setAccountType] = useState("checking");
  const [currentBalance, setCurrentBalance] = useState("");
  const [isPrimary, setIsPrimary] = useState(false);
  const [isAccumulating, setIsAccumulating] = useState(false);
  const [accumulationTarget, setAccumulationTarget] = useState("");
  const [accDueDay, setAccDueDay] = useState("");
  const [accumulationCurrent, setAccumulationCurrent] = useState("");
  const [resetType, setResetType] = useState("manual");
  const [resetDay, setResetDay] = useState("");
  const [quickEditAccountId, setQuickEditAccountId] = useState(null);
  const [quickEditBalance, setQuickEditBalance] = useState("");
  const [quickEditBillId, setQuickEditBillId] = useState(null);
  const [quickEditBillAmount, setQuickEditBillAmount] = useState("");
  const [transferringId, setTransferringId] = useState(null);
  const [transferAmount, setTransferAmount] = useState("");
  const [transfers, setTransfers] = useState({});
  const [fundingPartial, setFundingPartial] = useState(null); // acctId whose "amount moved" input is open
  const [fundingPartialVal, setFundingPartialVal] = useState("");
  const [setAsideDone, setSetAsideDone] = useState({});
  const [quickEditIncomeId, setQuickEditIncomeId] = useState(null);
  const [quickEditIncomeAmount, setQuickEditIncomeAmount] = useState("");
  const [confirmDeleteBillId, setConfirmDeleteBillId] = useState(null);
  const [confirmDeleteIncomeId, setConfirmDeleteIncomeId] = useState(null);
  const [confirmDeleteAccountId, setConfirmDeleteAccountId] = useState(null);
  const [categories, setCategories] = useState([]);
  const [newCategory, setNewCategory] = useState("");
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  // Monthly budget: one row per category (persisted in the `budgets` table).
  const [budgets, setBudgets] = useState([]);
  const [budgetDraftCat, setBudgetDraftCat] = useState("");
  const [budgetDraftAmt, setBudgetDraftAmt] = useState("");
  const [seedingBudget, setSeedingBudget] = useState(false);
  const [showBudgetForm, setShowBudgetForm] = useState(false);
  const [members, setMembers] = useState([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [confirmRegenerate, setConfirmRegenerate] = useState(false);
  const [debts, setDebts] = useState([]);
  const [pendingPaidBill, setPendingPaidBill] = useState(null);
  const [pendingPaidAmount, setPendingPaidAmount] = useState("");
  const [showDebtForm, setShowDebtForm] = useState(false);
  const [editingDebt, setEditingDebt] = useState(null);
  const [debtName, setDebtName] = useState("");
  const [debtOwner, setDebtOwner] = useState("joint");
  const [debtCategory, setDebtCategory] = useState("Credit Card");
  const [debtBalance, setDebtBalance] = useState("");
  const [debtInterestRate, setDebtInterestRate] = useState("");
  const [debtMinPayment, setDebtMinPayment] = useState("");
  const [debtOriginalBalance, setDebtOriginalBalance] = useState(""); // what the loan started at
  const [debtTermMonths, setDebtTermMonths] = useState("");        // original loan term
  const [debtMonthsRemaining, setDebtMonthsRemaining] = useState(""); // months left → payoff date
  const [debtPayoffOrder, setDebtPayoffOrder] = useState("");
  const [confirmDeleteDebtId, setConfirmDeleteDebtId] = useState(null);
  const [confirmPayoffDebtId, setConfirmPayoffDebtId] = useState(null);
  const [nextTransfers, setNextTransfers] = useState({});
  const [whatIfMode, setWhatIfMode] = useState(false);
  const [whatIfBills, setWhatIfBills] = useState({});      // { [id]: { amount, enabled } }
  const [whatIfIncome, setWhatIfIncome] = useState({});    // { [id]: { amount, enabled } }
  const [whatIfExtraBills, setWhatIfExtraBills] = useState([]);   // [{id,name,amount,frequency,due_day}]
  const [whatIfExtraIncome, setWhatIfExtraIncome] = useState([]); // [{id,name,amount,frequency}]
  const [whatIfNextId, setWhatIfNextId] = useState(1);
  // Draft entry forms for What-If mode — committed to the lists above on "Add".
  const [whatIfBillDraft, setWhatIfBillDraft] = useState({ name: "", amount: "", frequency: "monthly", due_day: "" });
  const [whatIfIncomeDraft, setWhatIfIncomeDraft] = useState({ name: "", amount: "", frequency: "monthly" });
  const [showAddIncome, setShowAddIncome] = useState(false); // collapsed "Add income" form in scenario editor
  // Saved What-If scenarios (persisted). activeScenarioId = the one currently loaded.
  const [scenarios, setScenarios] = useState([]);
  const [activeScenarioId, setActiveScenarioId] = useState(null);
  const [scenarioName, setScenarioName] = useState("");
  // Which bill's name is being edited inline in What-If (click-to-edit).
  const [editingBillNameId, setEditingBillNameId] = useState(null);
  const [editingIncomeNameId, setEditingIncomeNameId] = useState(null);
  // While a bill amount is being edited, freeze the list order so the row
  // doesn't jump around on every keystroke; re-sort on blur/Enter.
  const [frozenBillOrder, setFrozenBillOrder] = useState(null);
  const billOrderRef = useRef([]); // latest rendered bill order, captured for freeze-on-focus
  const [scenarioSaved, setScenarioSaved] = useState(""); // transient "saved" confirmation
  const [editingHouseholdName, setEditingHouseholdName] = useState(false);
  const [newHouseholdName, setNewHouseholdName] = useState("");
  const [newMemberName, setNewMemberName] = useState("");
  const [showAddMember, setShowAddMember] = useState(false);
  const [confirmDeleteMemberId, setConfirmDeleteMemberId] = useState(null);
  const [userEmail, setUserEmail] = useState("");
  const [userId, setUserId] = useState("");
  const [plaidConnected, setPlaidConnected] = useState(false);
  const [plaidSyncing, setPlaidSyncing] = useState(false);
  const [plaidReconnectNeeded, setPlaidReconnectNeeded] = useState(false);
  const [earlyPayments, setEarlyPayments] = useState(new Set());
  // Per-period income amount overrides, keyed `${income_id}-${period_start}`.
  // Lets an hourly/variable paycheck differ from the planned amount for ONE
  // pay period without changing income.fixed_amount everywhere.
  const [incomeOverrides, setIncomeOverrides] = useState({});
  const [billPayments, setBillPayments] = useState({});
  const [plaidLastSynced, setPlaidLastSynced] = useState(() => {
    try {
      const saved = localStorage.getItem("plaidLastSynced");
      return saved ? new Date(saved) : null;
    } catch { return null; }
  });
  const [expandedPeriods, setExpandedPeriods] = useState(new Set([0]));
  // Dashboard pay-period view: "next6" = detailed cards for the next 6 periods
  // (default); "outlook" = the full rolling 6-month window, condensed and
  // grouped by month.
  const [periodView, setPeriodView] = useState("next6");
  const [skippedBillPeriods, setSkippedBillPeriods] = useState(new Set());
  const [minimumBuffer, setMinimumBuffer] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  function navigate(page) {
    setActiveNav(page);
    setSearchParams({ tab: page }, { replace: false });
  }

  // Sync activeNav when browser back/forward changes URL
  useEffect(() => {
    const tab = searchParams.get("tab") || "dashboard";
    setActiveNav(tab);
  }, [searchParams]);

  // Track viewport so layouts with fixed-width columns can adapt on phones
  useEffect(() => {
    const onResize = () => {
      setIsMobile(window.innerWidth <= 640);
      setIsNarrow(window.innerWidth <= 1024);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Load the saved monthly budget once we know the household.
  useEffect(() => {
    if (!household?.id) return;
    let cancelled = false;
    supabase
      .from("budgets")
      .select("*")
      .eq("household_id", household.id)
      .then(({ data }) => { if (!cancelled) setBudgets(data || []); });
    return () => { cancelled = true; };
  }, [household?.id]);

  // Auto sign-out after 15 minutes of inactivity
  useEffect(() => {
    const TIMEOUT_MS = 15 * 60 * 1000;
    let timer;

    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(() => supabase.auth.signOut(), TIMEOUT_MS);
    };

    const events = ["mousemove", "mousedown", "keydown", "touchstart", "scroll"];
    events.forEach(e => window.addEventListener(e, reset, { passive: true }));
    reset();

    return () => {
      clearTimeout(timer);
      events.forEach(e => window.removeEventListener(e, reset));
    };
  }, []);

  useEffect(() => {
    if (scrollToInvite && activeNav === "settings") {
      setTimeout(() => {
        document.getElementById("invite-section")?.scrollIntoView({ behavior: "smooth", block: "center" });
        setScrollToInvite(false);
      }, 100);
    }
  }, [scrollToInvite, activeNav]);

  async function syncPlaidBalances(householdId) {
    setPlaidSyncing(true);
    try {
      const { data, error: fnError } = await supabase.functions.invoke("plaid-sync-balances", {
        body: { household_id: householdId },
      });
      if (fnError) {
        // Log the error only, never account/balance payloads.
        console.error("[Plaid] Sync failed");
      }
      // Check if bank login has expired (only show warning if token was deleted and nothing synced)
      if (data?.loginRequired) {
        setPlaidReconnectNeeded(true);
        setPlaidConnected(false);
      } else if (data?.synced > 0) {
        setPlaidReconnectNeeded(false);
        setPlaidConnected(true);
      }
      const { data: refreshed } = await supabase.from("accounts").select("*").eq("household_id", householdId);
      if (refreshed) setAccounts(refreshed);
      const syncedAt = new Date();
      localStorage.setItem("plaidLastSynced", syncedAt.toISOString());
      setPlaidLastSynced(syncedAt);
    } catch {
      console.error("[Plaid] Sync error");
    }
    setPlaidSyncing(false);
  }

  useEffect(() => {
    async function loadData() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        setUserEmail(user.email || "");
        setUserId(user.id);
        const { data: memberRow, error: memberError } = await supabase
          .from("household_members")
          .select("household_id")
          .eq("user_id", user.id)
          .limit(1)
          .maybeSingle();

        if (!memberRow) {
          setLoading(false);
          return;
        }

        const { data: householdData } = await supabase
          .from("households")
          .select("id, name, invite_code")
          .eq("id", memberRow.household_id)

          .single();

        if (!householdData) {
          setLoading(false);
          return;
        }

        setHousehold(householdData);

        const [
          periodsRes,
          incomeRes,
          billsRes,
          accountsRes,
          categoriesRes,
          membersRes,
          debtsRes,
          scenariosRes,
          plaidRes,
          skipRes,
          earlyRes,
          bpRes,
          transferRes,
          incomeOverrideRes,
        ] = await Promise.all([
          supabase
            .from("pay_periods")
            .select("*")
            .eq("household_id", householdData.id)
            .order("start_date"),
          supabase
            .from("income")
            .select("*")
            .eq("household_id", householdData.id),
          supabase
            .from("bills")
            .select("*")
            .eq("household_id", householdData.id),
          supabase
            .from("accounts")
            .select("*")
            .eq("household_id", householdData.id),
          supabase
            .from("categories")
            .select("*")
            .eq("household_id", householdData.id)
            .order("name"),
          supabase
            .from("household_members")
            .select("*")
            .eq("household_id", householdData.id),
          supabase
            .from("debts")
            .select("*")
            .eq("household_id", householdData.id)
            .order("payoff_order"),
          supabase
            .from("what_if_scenarios")
            .select("*")
            .eq("household_id", householdData.id)
            .order("updated_at", { ascending: false }),
          // User-scoped lookups — only need user.id, so they batch with the rest
          supabase
            .from("plaid_items")
            .select("id")
            .eq("user_id", user.id)
            .limit(1),
          supabase
            .from("bill_skips")
            .select("bill_id, period_start")
            .eq("user_id", user.id),
          supabase
            .from("income_early_payments")
            .select("income_id, period_start")
            .eq("user_id", user.id),
          supabase
            .from("bill_payments")
            .select("bill_id, period_start, paid_date, paid_amount, is_paid")
            .eq("user_id", user.id),
          supabase
            .from("period_transfers")
            .select("row_key, amount, period_start")
            .eq("user_id", user.id),
          supabase
            .from("income_period_amounts")
            .select("income_id, period_start, amount")
            .eq("user_id", user.id),
        ]);

        setPayPeriods(periodsRes.data || []);
        setDebts(debtsRes.data || []);
        setScenarios(scenariosRes.data || []);
        setIncome(incomeRes.data || []);
        setBills(billsRes.data || []);
        setAccounts(accountsRes.data || []);
        setCategories(categoriesRes.data || []);
        setMembers(membersRes.data || []);

        const plaidItems = plaidRes.data;
        const connected = !!(plaidItems && plaidItems.length > 0);
        setPlaidConnected(connected);

        const skipRows = skipRes.data;
        if (skipRows) {
          setSkippedBillPeriods(new Set(skipRows.map(r => `${r.bill_id}-${r.period_start}`)));
        }

        const earlyRows = earlyRes.data;
        if (earlyRows) {
          setEarlyPayments(new Set(earlyRows.map(r => `${r.income_id}-${r.period_start}`)));
        }

        // Per-period income amount overrides (safe if the table isn't created
        // yet — the query just returns no data and overrides stay empty).
        const overrideRows = incomeOverrideRes.data;
        if (overrideRows) {
          const ovMap = {};
          overrideRows.forEach(r => { ovMap[`${r.income_id}-${r.period_start}`] = Number(r.amount); });
          setIncomeOverrides(ovMap);
        }

        const bpRows = bpRes.data;
        if (bpRows) {
          const bpMap = {};
          bpRows.forEach(r => { bpMap[`${r.bill_id}-${r.period_start}`] = r; });
          setBillPayments(bpMap);
        }

        const today2 = localDateStr();
        const transferRows = transferRes.data;
        if (transferRows && transferRows.length > 0) {
          const periodsData2 = periodsRes.data || [];
          const sortedPeriods = [...periodsData2].sort((a, b) => new Date(a.start_date) - new Date(b.start_date));
          const curPeriod = sortedPeriods.find(p => p.start_date <= today2 && p.end_date >= today2);
          const curIdx = sortedPeriods.indexOf(curPeriod);
          const nextPeriod = curIdx >= 0 ? sortedPeriods[curIdx + 1] : null;
          if (curPeriod) {
            setTransfers(transferRows
              .filter(r => r.period_start === curPeriod.start_date)
              .reduce((acc, r) => ({ ...acc, [r.row_key]: r.amount }), {}));
          }
          if (nextPeriod) {
            setNextTransfers(transferRows
              .filter(r => r.period_start === nextPeriod.start_date)
              .reduce((acc, r) => ({ ...acc, [r.row_key]: r.amount }), {}));
          }
        }

        setLoading(false);

        // Auto-regenerate so the rolling 6-month window stays topped up: trigger
        // when there are no periods yet, or when coverage drops below ~5 months
        // ahead (a 1-month buffer below the 6-month target so it doesn't
        // regenerate on every single load as periods elapse).
        const periodsData = periodsRes.data || [];
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const coverageThreshold = new Date(todayStart);
        coverageThreshold.setMonth(coverageThreshold.getMonth() + 5);
        const latestEnd = periodsData.reduce((max, p) => {
          const d = new Date(p.end_date + "T12:00:00");
          return d > max ? d : max;
        }, new Date(0));
        if (periodsData.length === 0 || latestEnd < coverageThreshold) {
          // Trigger silent regeneration — will run after state is set. silent:true
          // so it never pops an alert (it runs on every load; a popup would nag).
          setTimeout(() => regeneratePayPeriods({ silent: true }), 500);
        }

        if (connected) {
          const today = localDateStr();
          const lastSyncDate = localStorage.getItem("plaidLastSyncDate");
          if (lastSyncDate !== today) {
            localStorage.setItem("plaidLastSyncDate", today);
            syncPlaidBalances(householdData.id);
          }
        }
      } catch (err) {
        console.log("Load error:", err.message);
        setLoading(false);
      }
    }
    loadData();
  }, []);

  function getCurrentPayPeriod() {
    const today = new Date();
    const todayStr = today.toLocaleDateString("en-CA");
    return payPeriods.find((p) => {
      return todayStr >= p.start_date && todayStr <= p.end_date;
    });
  }

  function getSuffix(d) {
    if ([1, 21, 31].includes(d)) return "st";
    if ([2, 22].includes(d)) return "nd";
    if ([3, 23].includes(d)) return "rd";
    return "th";
  }

  function fmt(n) {
    return (n || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  function fmtDate(s) {
    return new Date(s + "T12:00:00").toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  }

  // Start date of the pay period that contains today (or null if none).
  function currentPeriodStartStr() {
    const d = new Date();
    const todayStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const cp = payPeriods.find((p) => todayStr >= p.start_date && todayStr <= p.end_date);
    return cp ? cp.start_date : null;
  }

  // "Due" on the Bills page = still owed in the CURRENT pay period. Driven by the
  // per-period payment records (billPayments), NOT the legacy bill.is_paid /
  // bill.paid_date columns, which the current payment flow never writes — so the
  // old version always returned true and paid/partial state never showed.
  function isBillDue(bill) {
    if ((bill.frequency || "monthly") === "one-time") return !isOneTimeBillDone(bill);
    const cp = currentPeriodStartStr();
    if (!cp) return true;
    return !isBillFullyPaid(bill, cp);
  }

  // Per-period payment helpers — keyed on billId + period start_date string
  function getBillPaymentRecord(billId, periodStart) {
    return billPayments[`${billId}-${periodStart}`] || null;
  }
  function isBillPaidInPeriod(billId, periodStart) {
    const p = getBillPaymentRecord(billId, periodStart);
    return p ? (p.is_paid || (p.paid_amount || 0) > 0) : false;
  }
  function getBillPaidAmount(billId, periodStart) {
    const p = getBillPaymentRecord(billId, periodStart);
    return p ? (p.paid_amount || 0) : 0;
  }
  // Fully paid = flagged paid, or amount paid already covers the template.
  // (isBillPaidInPeriod is true for partials too, so it can't stand in here.)
  function isBillFullyPaid(bill, periodStart) {
    const p = getBillPaymentRecord(bill.id, periodStart);
    if (!p) return false;
    return p.is_paid || (p.paid_amount || 0) >= (bill.amount || 0);
  }
  // What a bill actually costs the period: the real amount paid once fully
  // paid (may differ from the template), otherwise the template amount.
  function getBillPeriodCost(bill, periodStart) {
    return isBillFullyPaid(bill, periodStart)
      ? getBillPaidAmount(bill.id, periodStart)
      : (bill.amount || 0);
  }
  // A one-time payment only ever lands in one period, so any fully-paid record
  // means it's finished — hide it from the active Bills list.
  function isOneTimeBillDone(bill) {
    if ((bill.frequency || "monthly") !== "one-time") return false;
    return Object.entries(billPayments).some(
      ([key, rec]) => key.startsWith(`${bill.id}-`) && (rec.is_paid || (rec.paid_amount || 0) >= (bill.amount || 0))
    );
  }

  function isBillDueInPeriod(bill) {
    // Bills always recur — scheduling is handled by dueInPeriod below
    return true;
  }

  async function addBill() {
    if (isSaving) return;
    const isPayday = (billFrequency || "monthly") === "payday";
    const isOneTime = billFrequency === "one-time";
    if (!billName || !billAmount || (!isPayday && !isOneTime && !dueDay) || (isOneTime && !billDueDate) || !billAccountId) {
      setBillFormError("Please fill in all required fields.");
      return;
    }
    if ((billFrequency || "monthly") === "semi-monthly" && !billDueDay2) {
      setBillFormError("Semi-monthly bills require a second due day.");
      return;
    }
    setBillFormError("");

    setIsSaving(true);
    const householdData = household;

    // One-time bills store the full date; due_day (NOT NULL) mirrors its day.
    const oneTimeDay = isOneTime && billDueDate ? parseInt(billDueDate.slice(8, 10)) : null;

    const { data: savedBill, error } = await supabase
      .from("bills")
      .insert({
        household_id: householdData.id,
        name: billName,
        amount: parseFloat(billAmount),
        due_day: isPayday ? 0 : isOneTime ? oneTimeDay : parseInt(dueDay),
        due_date: isOneTime ? billDueDate : null,
        start_date: !isOneTime && billStartDate ? billStartDate : null,
        payment_method: paymentMethod,
        category: billCategory,
        owner: billOwner,
        account_id: billAccountId || null,
        transfer_to_account_id: (isBillAccumulating || isTransferItem) ? (transferToAccountId || null) : null,
        is_transfer: isTransferItem,
        is_variable: isVariable,
        frequency: billFrequency || "monthly",
        due_day_2: (billFrequency || "monthly") === "semi-monthly" && billDueDay2 ? parseInt(billDueDay2) : null,
        due_month: (billFrequency === "quarterly" || billFrequency === "annually") && billDueMonth ? parseInt(billDueMonth) : null,
        is_active: true,
        is_paid: false,
      })
      .select()
      .single();

    if (error) {
      console.log("Error:", error.message);
      setIsSaving(false);
      return;
    }

    setBills([...bills, savedBill]);
    setBillName("");
    setBillAmount("");
    setDueDay("");
    setBillDueDate("");
    setBillStartDate("");
    setPaymentMethod("");
    setBillCategory("");
    setBillOwner("joint");
    setBillAccountId("");
    setTransferToAccountId("");
    setIsTransferItem(false);
    setIsBillAccumulating(false);
    setIsVariable(false);
    setBillFrequency("monthly");
    setBillDueDay2("");
    setBillDueMonth("");
    setShowBillForm(false);
    setIsSaving(false);
  }

  async function updateBill() {
    if (isSaving) return;
    const isPaydayEdit = (billFrequency || "monthly") === "payday";
    const isOneTimeEdit = billFrequency === "one-time";
    if (!billName || !billAmount || (!isPaydayEdit && !isOneTimeEdit && !dueDay) || (isOneTimeEdit && !billDueDate) || !billAccountId) {
      setBillFormError("Please fill in all required fields.");
      return;
    }
    if ((billFrequency || "monthly") === "semi-monthly" && !billDueDay2) {
      setBillFormError("Semi-monthly bills require a second due day.");
      return;
    }
    setBillFormError("");

    const oneTimeDayEdit = isOneTimeEdit && billDueDate ? parseInt(billDueDate.slice(8, 10)) : null;
    const editedDueDay = isPaydayEdit ? 0 : isOneTimeEdit ? oneTimeDayEdit : parseInt(dueDay);

    setIsSaving(true);
    const { error } = await supabase
      .from("bills")
      .update({
        name: billName,
        amount: parseFloat(billAmount),
        due_day: editedDueDay,
        due_date: isOneTimeEdit ? billDueDate : null,
        start_date: !isOneTimeEdit && billStartDate ? billStartDate : null,
        payment_method: paymentMethod,
        category: billCategory,
        owner: billOwner,
        account_id: billAccountId || null,
        transfer_to_account_id: (isBillAccumulating || isTransferItem) ? (transferToAccountId || null) : null,
        is_transfer: isTransferItem,
        is_variable: isVariable,
        frequency: billFrequency || "monthly",
        due_day_2: (billFrequency || "monthly") === "semi-monthly" && billDueDay2 ? parseInt(billDueDay2) : null,
        due_month: (billFrequency === "quarterly" || billFrequency === "annually") && billDueMonth ? parseInt(billDueMonth) : null,
      })
      .eq("id", editingBill.id);

    if (error) {
      console.log("Error:", error.message);
      setIsSaving(false);
      return;
    }

    setBills(
      bills.map((b) =>
        b.id === editingBill.id
          ? {
              ...b,
              name: billName,
              amount: parseFloat(billAmount),
              due_day: editedDueDay,
              due_date: isOneTimeEdit ? billDueDate : null,
              start_date: !isOneTimeEdit && billStartDate ? billStartDate : null,
              payment_method: paymentMethod,
              category: billCategory,
              owner: billOwner,
              account_id: billAccountId,
              transfer_to_account_id: (isBillAccumulating || isTransferItem) ? (transferToAccountId || null) : null,
              is_transfer: isTransferItem,
              is_variable: isVariable,
              frequency: billFrequency,
              due_day_2: billFrequency === "semi-monthly" && billDueDay2 ? parseInt(billDueDay2) : null,
              due_month: (billFrequency === "quarterly" || billFrequency === "annually") && billDueMonth ? parseInt(billDueMonth) : null,
            }
          : b,
      ),
    );

    setEditingBill(null);
    setBillName("");
    setBillAmount("");
    setDueDay("");
    setBillDueDate("");
    setBillStartDate("");
    setPaymentMethod("");
    setBillCategory("");
    setBillOwner("joint");
    setBillAccountId("");
    setTransferToAccountId("");
    setIsTransferItem(false);
    setIsBillAccumulating(false);
    setIsVariable(false);
    setBillFrequency("monthly");
    setBillDueDay2("");
    setIsSaving(false);
  }

  // One reusable, good-looking type control for the add + edit bill forms.
  // Bill = money that leaves you; Transfer = money you move to your own account.
  // When Transfer, a single optional destination picker appears right below it,
  // so there's exactly one place to describe a transfer.
  function billTypeToggle() {
    const opts = [
      { v: false, label: "Bill", sub: "Money that leaves you" },
      { v: true, label: "Transfer", sub: "To your own account" },
    ];
    return (
      <div style={{ marginBottom: "14px" }}>
        <div style={{ display: "flex", gap: "4px", background: "rgba(255,255,255,0.04)", borderRadius: "10px", padding: "4px", maxWidth: "340px" }}>
          {opts.map((opt) => {
            const active = isTransferItem === opt.v;
            const accent = opt.v ? "#60A5FA" : "#6C63FF";
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => { setIsTransferItem(opt.v); if (opt.v) setIsBillAccumulating(false); else setTransferToAccountId(""); }}
                style={{
                  flex: 1, padding: "8px 12px", borderRadius: "7px", border: "none", cursor: "pointer", textAlign: "center",
                  background: active ? accent : "transparent",
                  color: active ? "#fff" : "#8B8FA8",
                  transition: "background 0.15s, color 0.15s",
                }}
              >
                <div style={{ fontSize: "13px", fontWeight: 700 }}>{opt.label}</div>
                <div style={{ fontSize: "10px", opacity: 0.85, marginTop: "1px" }}>{opt.sub}</div>
              </button>
            );
          })}
        </div>
        {isTransferItem && (
          <select
            value={transferToAccountId}
            onChange={(e) => setTransferToAccountId(e.target.value)}
            style={{ marginTop: "10px", width: "100%", maxWidth: "340px", display: "block", background: "rgba(96,165,250,0.08)", border: "1px solid rgba(96,165,250,0.25)", color: "#F2F0EB", padding: "9px 12px", borderRadius: "7px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }}
          >
            <option value="">Move it to… (optional — pick an account to track)</option>
            {accounts.map((acct, i) => (
              <option key={i} value={acct.id}>{acct.name}{acct.is_accumulating ? " (goal)" : acct.account_type === "savings" ? " (savings)" : ""}</option>
            ))}
          </select>
        )}
      </div>
    );
  }

  // ── Export: a downloadable / copyable financial summary for AI planning ──────
  const exportItemStyle = { display: "flex", alignItems: "center", gap: "10px", width: "100%", textAlign: "left", background: "none", border: "none", padding: "9px 10px", borderRadius: "7px", cursor: "pointer", color: "#F0F6FC" };
  const exportItemTitle = { fontSize: "13px", fontWeight: 600, fontFamily: "'Inter', sans-serif" };
  const exportItemSub = { fontSize: "11px", color: "#8B8FA8", fontFamily: "'Inter', sans-serif", marginTop: "1px" };
  function buildSummary() {
    const { rows = [], snapshot = null } = exportRef.current || {};
    // The advisor's "discretionary" figure now comes from the user's actual
    // variable-spending categories (groceries, gas, …) when they've set any;
    // the old single self-reported number is the fallback.
    const varMonthly = monthlyVariableSpending(household?.variable_spending);
    return buildFinancialSummary({ accounts, income, bills, debts, rows, snapshot, generatedAt: new Date(), monthlyDiscretionary: varMonthly > 0 ? varMonthly : household?.monthly_discretionary });
  }
  function downloadFile(filename, text, mime) {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
  async function exportCopy() {
    const { markdown } = buildSummary();
    try {
      await navigator.clipboard.writeText(markdown);
      setExportToast("Summary copied — paste it into Claude or ChatGPT.");
    } catch {
      downloadFile("stryde-financial-summary.md", markdown, "text/markdown");
      setExportToast("Clipboard blocked — downloaded the summary instead.");
    }
    setShowExportMenu(false);
    setTimeout(() => setExportToast(""), 4000);
  }
  function exportMarkdown() {
    downloadFile("stryde-financial-summary.md", buildSummary().markdown, "text/markdown");
    setShowExportMenu(false);
  }
  function exportCsv() {
    downloadFile("stryde-financial-summary.csv", buildSummary().csv, "text/csv");
    setShowExportMenu(false);
  }
  async function saveDiscretionary(val) {
    const num = val === "" || val == null ? null : parseFloat(val);
    setHousehold((h) => ({ ...h, monthly_discretionary: num }));
    await supabase.from("households").update({ monthly_discretionary: num }).eq("id", household.id);
  }

  // Variable (weekly) spending categories — groceries, gas, etc. Persisted as a
  // JSONB array on the household so all three clients read the same list.
  async function saveVariableSpending(cats) {
    const clean = (cats || [])
      .map((c) => ({
        id: c.id,
        name: (c.name || "").trim(),
        amount: Number(c.amount) || 0,
        cadence: c.cadence === "monthly" ? "monthly" : "weekly",
        kind: c.kind === "savings" ? "savings" : "spending",
      }))
      .filter((c) => c.name || c.amount > 0);
    setHousehold((h) => ({ ...h, variable_spending: clean }));
    if (household?.id) {
      await supabase.from("households").update({ variable_spending: clean }).eq("id", household.id);
    }
  }

  // ── Saved What-If scenarios ──────────────────────────────────────────────────
  function currentScenarioData() {
    return {
      bills: whatIfBills,
      income: whatIfIncome,
      extraBills: whatIfExtraBills,
      extraIncome: whatIfExtraIncome,
    };
  }
  function loadScenario(id) {
    const s = scenarios.find((x) => x.id === id);
    if (!s) return;
    const d = s.data || {};
    setWhatIfBills(d.bills || {});
    setWhatIfIncome(d.income || {});
    setWhatIfExtraBills(d.extraBills || []);
    setWhatIfExtraIncome(d.extraIncome || []);
    setWhatIfNextId(Date.now()); // avoid id collisions with loaded hypotheticals
    setActiveScenarioId(id);
    setScenarioName(""); // the name field is for naming a NEW scenario, not the loaded one
    setWhatIfMode(true); // loading a scenario turns What-If on so it's visible
  }
  // Save the current What-If state as a NEW saved scenario, then clear the field.
  async function saveScenarioAsNew() {
    const name = scenarioName.trim();
    if (!name) { alert("Type a name for the scenario first (e.g. \"Renting a house\")."); return; }
    const payload = { household_id: household.id, name, data: currentScenarioData(), updated_at: new Date().toISOString() };
    const { data, error } = await supabase.from("what_if_scenarios").insert(payload).select().single();
    if (error) { alert("Couldn't save scenario: " + error.message); return; }
    setScenarios((prev) => [data, ...prev]);
    setActiveScenarioId(data.id);
    setScenarioName(""); // clear the input after saving
    flashScenarioSaved(`Saved “${name}”`);
  }
  // Update the currently-loaded scenario's state (keeps its existing name).
  async function saveScenario() {
    const active = scenarios.find((s) => s.id === activeScenarioId);
    if (!active) return saveScenarioAsNew();
    const payload = { data: currentScenarioData(), updated_at: new Date().toISOString() };
    const { data, error } = await supabase.from("what_if_scenarios").update(payload).eq("id", active.id).select().single();
    if (error) { alert("Couldn't save changes: " + error.message); return; }
    setScenarios((prev) => prev.map((s) => (s.id === active.id ? data : s)));
    flashScenarioSaved(`Saved changes to “${active.name}”`);
  }
  function flashScenarioSaved(msg) {
    setScenarioSaved(msg);
    setTimeout(() => setScenarioSaved(""), 2500);
  }
  async function deleteScenario(id) {
    const s = scenarios.find((x) => x.id === id);
    if (s && !confirm(`Delete the scenario “${s.name}”? This can't be undone.`)) return;
    const { error } = await supabase.from("what_if_scenarios").delete().eq("id", id);
    if (error) { alert("Couldn't delete scenario: " + error.message); return; }
    setScenarios((prev) => prev.filter((s) => s.id !== id));
    if (activeScenarioId === id) { setActiveScenarioId(null); setScenarioName(""); }
  }
  // Make an independent copy of a saved scenario ("… (copy)") and load it.
  async function duplicateScenario(id) {
    const s = scenarios.find((x) => x.id === id);
    if (!s) return;
    const name = `${s.name} (copy)`;
    const { data, error } = await supabase.from("what_if_scenarios")
      .insert({ household_id: household.id, name, data: s.data || {}, updated_at: new Date().toISOString() })
      .select().single();
    if (error) { alert("Couldn't duplicate scenario: " + error.message); return; }
    setScenarios((prev) => [data, ...prev]);
    const d = data.data || {};
    setWhatIfBills(d.bills || {});
    setWhatIfIncome(d.income || {});
    setWhatIfExtraBills(d.extraBills || []);
    setWhatIfExtraIncome(d.extraIncome || []);
    setWhatIfNextId(Date.now());
    setActiveScenarioId(data.id);
    setScenarioName("");
    flashScenarioSaved(`Duplicated “${s.name}”`);
  }

  async function deleteBill(billId) {
    const { error } = await supabase.from("bills").delete().eq("id", billId);
    if (error) {
      console.log("Error:", error.message);
      setIsSaving(false);
      return;
    }
    setBills(bills.filter((b) => b.id !== billId));
  }

  async function markBillPaid(bill, actualAmount, periodStart) {
    if (!periodStart) {
      const todayStr = localDateStr();
      const cp = payPeriods.find(p => p.start_date <= todayStr && p.end_date >= todayStr);
      periodStart = cp?.start_date || todayStr;
    }
    const paidAmt = actualAmount !== undefined && actualAmount !== "" ? parseFloat(actualAmount) : bill.amount;
    const key = `${bill.id}-${periodStart}`;
    const existing = billPayments[key];
    const prevPaid = existing?.paid_amount || 0;
    const totalPaid = prevPaid + paidAmt;
    const isFullyPaid = totalPaid >= bill.amount;
    const today = localDateStr();

    const record = {
      user_id: userId,
      bill_id: bill.id,
      period_start: periodStart,
      paid_date: today,
      paid_amount: totalPaid,
      is_paid: isFullyPaid,
    };

    const { error } = await supabase.from("bill_payments").upsert(record, { onConflict: "user_id,bill_id,period_start" });
    if (error) { alert("Could not mark bill paid: " + error.message); return; }
    setBillPayments(prev => ({ ...prev, [key]: record }));
  }

  async function markBillUnpaid(bill, periodStart) {
    if (!periodStart) {
      const todayStr = localDateStr();
      const cp = payPeriods.find(p => p.start_date <= todayStr && p.end_date >= todayStr);
      periodStart = cp?.start_date || todayStr;
    }
    const key = `${bill.id}-${periodStart}`;
    const { error } = await supabase.from("bill_payments")
      .delete()
      .eq("user_id", userId)
      .eq("bill_id", bill.id)
      .eq("period_start", periodStart);
    if (error) { console.log("Error:", error.message); return; }
    setBillPayments(prev => { const next = { ...prev }; delete next[key]; return next; });
  }

  async function skipBill(billId, periodKey) {
    const key = `${billId}-${periodKey}`;
    const { error } = await supabase.from("bill_skips").insert({
      user_id: userId,
      bill_id: billId,
      period_start: periodKey,
    });
    if (error && error.code !== "23505") return; // 23505 = unique violation (already skipped)
    setSkippedBillPeriods(prev => new Set([...prev, key]));
  }

  async function restoreBill(billId, periodKey) {
    const key = `${billId}-${periodKey}`;
    const { error } = await supabase.from("bill_skips")
      .delete()
      .eq("user_id", userId)
      .eq("bill_id", billId)
      .eq("period_start", periodKey);
    if (error) return;
    setSkippedBillPeriods(prev => { const n = new Set(prev); n.delete(key); return n; });
  }

  async function saveBillAmount(billId, newAmount) {
    const parsed = parseFloat(newAmount);
    if (!parsed || parsed <= 0) { setQuickEditBillAmountId(null); return; }
    await supabase.from("bills").update({ amount: parsed }).eq("id", billId);
    setBills(prev => prev.map(b => b.id === billId ? { ...b, amount: parsed } : b));
    setQuickEditBillAmountId(null);
  }

  async function markIncomeReceived(incomeId, periodStart) {
    const key = `${incomeId}-${periodStart}`;
    const today = localDateStr();
    const { error } = await supabase.from("income_early_payments").insert({
      user_id: userId,
      income_id: incomeId,
      period_start: periodStart,
      received_date: today,
    });
    if (error && error.code !== "23505") return;
    setEarlyPayments(prev => new Set([...prev, key]));
  }

  async function unmarkIncomeReceived(incomeId, periodStart) {
    const key = `${incomeId}-${periodStart}`;
    const { error } = await supabase.from("income_early_payments")
      .delete()
      .eq("user_id", userId)
      .eq("income_id", incomeId)
      .eq("period_start", periodStart);
    if (error) return;
    setEarlyPayments(prev => { const n = new Set(prev); n.delete(key); return n; });
  }

  // The effective income amount for a given pay period: a per-period override
  // if one was set (hourly/variable paycheck), otherwise the planned amount.
  function getIncomeAmount(inc, periodStart) {
    const ov = incomeOverrides[`${inc.id}-${periodStart}`];
    return ov != null ? ov : (inc.fixed_amount || 0);
  }

  // Set an override for ONE pay period only (does not touch income.fixed_amount).
  async function saveIncomePeriodAmount(incomeId, periodStart, newAmount) {
    const key = `${incomeId}-${periodStart}`;
    const parsed = parseFloat(newAmount);
    if (parsed == null || isNaN(parsed) || parsed < 0) { setQuickEditIncomeId(null); return; }
    const { error } = await supabase
      .from("income_period_amounts")
      .upsert(
        { user_id: userId, income_id: incomeId, period_start: periodStart, amount: parsed },
        { onConflict: "user_id,income_id,period_start" },
      );
    if (error) { console.log("Error saving income override:", error.message); }
    else setIncomeOverrides(prev => ({ ...prev, [key]: parsed }));
    setQuickEditIncomeId(null);
    setQuickEditIncomeAmount("");
  }

  // Remove the override so this period falls back to the planned amount.
  async function clearIncomePeriodAmount(incomeId, periodStart) {
    const key = `${incomeId}-${periodStart}`;
    const { error } = await supabase
      .from("income_period_amounts")
      .delete()
      .eq("user_id", userId)
      .eq("income_id", incomeId)
      .eq("period_start", periodStart);
    if (error) return;
    setIncomeOverrides(prev => { const n = { ...prev }; delete n[key]; return n; });
  }

  function getRemainingIncomeThisMonth() {
    const today = new Date();
    const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    let total = 0;

    income.forEach((inc) => {
      if (!inc.next_pay_date || !inc.fixed_amount) return;

      const baseDate = new Date(inc.next_pay_date);
      const interval =
        inc.frequency === "weekly" ? 7 : inc.frequency === "biweekly" ? 14 : 0;

      if (interval === 0) {
        // Monthly — check if next_pay_date is after today and before end of month
        if (baseDate > today && baseDate <= endOfMonth) {
          total += inc.fixed_amount;
        }
      } else {
        // Biweekly or weekly — project forward
        let payDate = new Date(baseDate);
        while (payDate <= endOfMonth) {
          if (payDate > today) {
            total += inc.fixed_amount;
          }
          payDate.setDate(payDate.getDate() + interval);
        }
      }
    });

    return total;
  }

  function getPayPeriodBreakdown() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcomingPeriods = [...payPeriods]
      .filter((p) => {
        const end = new Date(p.end_date + "T12:00:00");
        return end >= today;
      })
      .sort((a, b) => new Date(a.start_date) - new Date(b.start_date))
      // Up to the full rolling 6-month window (~13 biweekly / ~26 weekly); the
      // dashboard tabs then show either the first 6 or all of these.
      .slice(0, 30);

    // Pre-compute per-period contributions from accumulating accounts with a due_day
    const allContributions = [];
    const coveredAccountIds = new Set();

    // Account-driven: accumulating accounts with due_day + accumulation_target
    accounts.forEach((acct) => {
      if (!acct.is_accumulating || !acct.due_day || !acct.accumulation_target) return;
      const target = acct.accumulation_target;
      const saved = Math.min(acct.current_balance || 0, target);
      const stillNeeded = Math.max(0, target - saved);
      if (stillNeeded === 0) return;
      let dueDate = new Date(today.getFullYear(), today.getMonth(), acct.due_day);
      if (dueDate <= today) dueDate = new Date(today.getFullYear(), today.getMonth() + 1, acct.due_day);
      let periodsCount = 0;
      for (const p of upcomingPeriods) {
        periodsCount++;
        if (dueDate <= new Date(p.end_date + "T23:59:59")) break;
      }
      const totalPeriods = Math.max(1, periodsCount);
      coveredAccountIds.add(acct.id);
      allContributions.push({ name: acct.name, amount: stillNeeded / totalPeriods, dueDate, saved, target, accountId: acct.id });
    });

    // Bill-driven: bills that transfer to an accumulating account (e.g. Rent → Mortgage savings)
    // Use the bill's due_day and the destination account's current balance
    bills.forEach((bill) => {
      if (!bill.transfer_to_account_id) return;
      const dest = accounts.find((a) => a.id === bill.transfer_to_account_id);
      if (!dest?.is_accumulating) return;
      if (coveredAccountIds.has(dest.id)) return; // already handled by account-driven
      const target = bill.amount;
      const saved = Math.min(dest.current_balance || 0, target);
      const stillNeeded = Math.max(0, target - saved);
      if (stillNeeded === 0) return;
      let dueDate = new Date(today.getFullYear(), today.getMonth(), bill.due_day);
      if (dueDate <= today) dueDate = new Date(today.getFullYear(), today.getMonth() + 1, bill.due_day);
      let periodsCount = 0;
      for (const p of upcomingPeriods) {
        periodsCount++;
        if (dueDate <= new Date(p.end_date + "T23:59:59")) break;
      }
      const totalPeriods = Math.max(1, periodsCount);
      coveredAccountIds.add(dest.id);
      allContributions.push({ name: dest.name, amount: stillNeeded / totalPeriods, dueDate, saved, target, accountId: dest.id });
    });

    return upcomingPeriods.map((period) => {
      const periodStart = new Date(period.start_date + "T00:00:00");
      const periodEnd = new Date(period.end_date + "T23:59:59");

      let periodIncome = 0;
      const periodIncomeItems = [];

      income.forEach((inc) => {
        if (!inc.next_pay_date || !inc.fixed_amount) return;

        const baseDate = new Date(inc.next_pay_date + "T12:00:00");
        const interval =
          inc.frequency === "weekly"
            ? 7
            : inc.frequency === "biweekly"
              ? 14
              : 0;

        if (interval === 0) {
          // Monthly — check if this income's pay day falls in the period
          // for either the period's start month or end month
          const payDay = baseDate.getDate();
          const candidateDates = [
            new Date(periodStart.getFullYear(), periodStart.getMonth(), payDay, 12, 0, 0),
            new Date(periodEnd.getFullYear(), periodEnd.getMonth(), payDay, 12, 0, 0),
          ];
          // Dedupe: inside one calendar month both candidates collide, which
          // would count the monthly deposit twice.
          const seenPayDates = new Set();
          candidateDates.forEach((d) => {
            const key = d.toISOString().split("T")[0];
            if (d >= periodStart && d <= periodEnd && !seenPayDates.has(key)) {
              seenPayDates.add(key);
              periodIncome += inc.fixed_amount;
              periodIncomeItems.push({ ...inc, actualPayDate: key });
            }
          });
        } else {
          // Walk backwards from next_pay_date to find the earliest
          // occurrence at or before periodEnd, then sweep forward
          let payDate = new Date(baseDate);
          while (payDate > periodEnd) {
            payDate.setDate(payDate.getDate() - interval);
          }
          while (payDate <= periodEnd) {
            if (payDate >= periodStart) {
              periodIncome += inc.fixed_amount;
              periodIncomeItems.push({
                ...inc,
                actualPayDate: payDate.toISOString().split("T")[0],
              });
            }
            payDate = new Date(payDate);
            payDate.setDate(payDate.getDate() + interval);
          }
        }
      });

      const periodBills = bills.filter((bill) => {
        if (!isBillDueInPeriod(bill)) return false;

        // Start date: a bill isn't active until its start_date. If the whole
        // period ends before it begins, the bill doesn't belong here yet.
        if (bill.start_date) {
          const billStart = new Date(bill.start_date + "T00:00:00");
          if (periodEnd < billStart) return false;
        }

        const freq = bill.frequency || "monthly";

        // One-time: only in the single pay period containing its exact date.
        if (freq === "one-time") {
          if (!bill.due_date) return false;
          const d = new Date(bill.due_date + "T12:00:00");
          return d >= periodStart && d <= periodEnd;
        }

        // Biweekly / Pay Day: appears in every pay period
        if (freq === "biweekly" || freq === "payday") return true;

        // Quarterly: due every 3 months starting from due_month
        if (freq === "quarterly") {
          if (!bill.due_month || !bill.due_day) return false;
          const startMonth = bill.due_month - 1; // 0-indexed
          const dueDates = [0, 3, 6, 9].map(offset => {
            const m = (startMonth + offset) % 12;
            const y = periodStart.getFullYear() + (startMonth + offset >= 12 ? 1 : 0);
            return new Date(y, m, bill.due_day, 23, 59, 59);
          });
          return dueDates.some(d => d >= periodStart && d <= periodEnd);
        }
        // Annually: due once per year in due_month on due_day
        if (freq === "annually") {
          if (!bill.due_month || !bill.due_day) return false;
          const thisYear = new Date(periodStart.getFullYear(), bill.due_month - 1, bill.due_day, 23, 59, 59);
          const nextYear = new Date(periodStart.getFullYear() + 1, bill.due_month - 1, bill.due_day, 23, 59, 59);
          return (thisYear >= periodStart && thisYear <= periodEnd) || (nextYear >= periodStart && nextYear <= periodEnd);
        }

        // Helper: check if a given due_day falls within this pay period
        const dueInPeriod = (day) => {
          if (!day) return false;
          const dueDateThisMonth = new Date(periodStart.getFullYear(), periodStart.getMonth(), day, 23, 59, 59);
          const dueDateNextMonth = new Date(periodStart.getFullYear(), periodStart.getMonth() + 1, day, 23, 59, 59);
          return (
            (dueDateThisMonth >= periodStart && dueDateThisMonth <= periodEnd) ||
            (dueDateNextMonth >= periodStart && dueDateNextMonth <= periodEnd)
          );
        };

        // Semi-monthly: show in whichever period contains due_day OR due_day_2
        if (freq === "semi-monthly") return dueInPeriod(bill.due_day) || dueInPeriod(bill.due_day_2);

        // Monthly (default)
        return dueInPeriod(bill.due_day);
      });

      const billActualDate = (bill) => {
        const freq = bill.frequency || "monthly";
        if (freq === "one-time" && bill.due_date) return new Date(bill.due_date + "T12:00:00");
        if (freq === "payday" || freq === "biweekly") return periodStart;
        if (!bill.due_day) return periodEnd;
        const thisMonth = new Date(periodStart.getFullYear(), periodStart.getMonth(), bill.due_day);
        const nextMonth = new Date(periodStart.getFullYear(), periodStart.getMonth() + 1, bill.due_day);
        if (thisMonth >= periodStart && thisMonth <= periodEnd) return thisMonth;
        if (nextMonth >= periodStart && nextMonth <= periodEnd) return nextMonth;
        return nextMonth;
      };
      periodBills.sort((a, b) => {
        const dateA = billActualDate(a);
        const dateB = billActualDate(b);
        if (dateA - dateB !== 0) return dateA - dateB;
        return (a.name || "").localeCompare(b.name || "");
      });

      const periodBillsTotal = periodBills.reduce((sum, b) => {
        // Fully paid → nothing left (an over-payment must not become a negative
        // "remaining" that quietly shrinks the total). Partial → only the
        // outstanding remainder still counts.
        if (isBillFullyPaid(b, period.start_date)) return sum;
        const paidAmt = getBillPaidAmount(b.id, period.start_date);
        return sum + Math.max(0, (b.amount || 0) - paidAmt);
      }, 0);

      const isCurrentPeriod = periodStart <= today && periodEnd >= today;


      // Show Set Aside in all periods where saving is still relevant (due date hasn't passed at period start)
      const contributions = allContributions.filter((c) => periodStart < c.dueDate);

      // Open-ended savings: "paying yourself." It already counts in billsTotal, so
      // it is not subtracted again — these rows only grow the projected savings
      // balance and show an informational per-period line. A bill links to savings
      // either by an explicit transfer, OR by category "Savings" pointing at a
      // savings account (so the "transfer to another account" box isn't required).
      const savingsDestFor = (b) => {
        const isPlainSavings = (a) => a && a.account_type === "savings" && !a.is_accumulating;
        if (b.transfer_to_account_id) {
          const dest = accounts.find((a) => a.id === b.transfer_to_account_id);
          if (isPlainSavings(dest)) return dest;
        }
        if ((b.category || "").trim().toLowerCase() === "savings") {
          const dest = accounts.find((a) => a.id === b.account_id);
          if (isPlainSavings(dest)) return dest;
        }
        return null;
      };
      const savingsContributions = periodBills
        .map((b) => {
          const dest = savingsDestFor(b);
          if (!dest) return null;
          const paidAmt = getBillPaidAmount(b.id, period.start_date);
          return {
            name: dest.name,
            accountId: dest.id,
            billId: b.id,
            amount: Math.max(0, (b.amount || 0) - paidAmt),
          };
        })
        .filter((c) => c && c.amount > 0);

      const savingsAdded = savingsContributions.reduce((s, c) => s + c.amount, 0);

      // Distribution plan: how this period's money gets moved out of checking.
      // Each unpaid bill is grouped by the account you move the money INTO — a
      // dedicated "bills" account, a savings/envelope account, etc. Bills paid
      // straight from checking land in a "from checking" bucket. Goals are
      // excluded (funded via Set Aside). Group amounts sum to billsTotal.
      const distMap = {};
      periodBills.forEach((b) => {
        if (skippedBillPeriods.has(`${b.id}-${period.start_date}`)) return; // skipped → no move
        if (isBillFullyPaid(b, period.start_date)) return;
        const amount = Math.max(0, (b.amount || 0) - getBillPaidAmount(b.id, period.start_date));
        if (amount <= 0) return;
        let key, group;
        if (b.is_transfer) {
          const td = b.transfer_to_account_id ? accounts.find((a) => a.id === b.transfer_to_account_id) : null;
          if (td && td.is_accumulating) return;
          key = td ? td.id : `bill-${b.id}`;
          group = { key, accountId: td ? td.id : null, name: td ? td.name : b.name, isSavings: td ? td.account_type === "savings" : false, isChecking: false, amount: 0 };
        } else {
          let dest = null;
          if (b.transfer_to_account_id) dest = accounts.find((a) => a.id === b.transfer_to_account_id) || null;
          else if (b.account_id) { const a = accounts.find((x) => x.id === b.account_id); if (a && !a.is_primary) dest = a; }
          if (dest && dest.is_accumulating) return;
          key = dest ? dest.id : "__checking";
          group = { key, accountId: dest ? dest.id : null, name: dest ? dest.name : "From checking", isSavings: dest ? dest.account_type === "savings" : false, isChecking: !dest, amount: 0 };
        }
        if (!distMap[key]) distMap[key] = group;
        distMap[key].amount += amount;
      });
      const distribution = Object.values(distMap).sort((a, b) => b.amount - a.amount);

      return {
        period,
        isCurrentPeriod,
        income: periodIncome,
        incomeItems: periodIncomeItems,
        bills: periodBills,
        billsTotal: periodBillsTotal,
        distribution,
        leftOver: periodIncome - periodBillsTotal,
        contributions,
        savingsContributions,
        savingsAdded,
      };
    });
  }

  async function addIncome() {
    if (isSaving) return;
    if (!incomeName || !fixedAmount || !nextPayDate) {
      alert("Please fill in all required income fields.");
      return;
    }

    setIsSaving(true);
    const householdData = household;

    const { data: savedIncome, error } = await supabase
      .from("income")
      .insert({
        household_id: householdData.id,
        name: incomeName,
        owner: incomeOwner,
        type: incomeType,
        frequency: incomeFrequency,
        fixed_amount: parseFloat(fixedAmount),
        next_pay_date: nextPayDate,
        deposit_account_id: depositAccountId || null,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      console.log("Error:", error.message);
      setIsSaving(false);
      return;
    }

    setIncome([...income, savedIncome]);
    setIncomeName("");
    setIncomeOwner("joint");
    setIncomeType("salary");
    setIncomeFrequency("biweekly");
    setFixedAmount("");
    setNextPayDate("");
    setDepositAccountId("");
    setShowIncomeForm(false);
    setIsSaving(false);

    // Pay periods are built from income — regenerate so they appear immediately
    // (reads income fresh from the DB, so the just-saved row is included).
    await regeneratePayPeriods();
  }

  async function updateIncome() {
    if (isSaving) return;
    if (!incomeName || !fixedAmount) {
      alert("Please fill in all required income fields.");
      return;
    }

    const { error } = await supabase
      .from("income")
      .update({
        name: incomeName,
        owner: incomeOwner,
        type: incomeType,
        frequency: incomeFrequency,
        fixed_amount: parseFloat(fixedAmount),
        next_pay_date: nextPayDate,
        deposit_account_id: depositAccountId || null,
      })
      .eq("id", editingIncome.id);

    if (error) {
      console.log("Error:", error.message);
      setIsSaving(false);
      return;
    }

    setIncome(
      income.map((i) =>
        i.id === editingIncome.id
          ? {
              ...i,
              name: incomeName,
              owner: incomeOwner,
              type: incomeType,
              frequency: incomeFrequency,
              fixed_amount: parseFloat(fixedAmount),
              next_pay_date: nextPayDate,
              deposit_account_id: depositAccountId || null,
            }
          : i,
      ),
    );

    setEditingIncome(null);
    setIncomeName("");
    setIncomeOwner("joint");
    setIncomeType("salary");
    setIncomeFrequency("biweekly");
    setFixedAmount("");
    setNextPayDate("");
    setDepositAccountId("");
    setIsSaving(false);

    // Pay date / frequency drive the periods — rebuild to match.
    await regeneratePayPeriods();
  }

  async function deleteIncome(incomeId) {
    const { error } = await supabase.from("income").delete().eq("id", incomeId);
    if (error) {
      console.log("Error:", error.message);
      setIsSaving(false);
      return;
    }
    setIncome(income.filter((i) => i.id !== incomeId));
    // Periods are built from income — rebuild without the removed source.
    await regeneratePayPeriods();
  }

  async function updateAccount() {
    if (isSaving) return;
    if (!accountName || !bankName || !lastFour) {
      alert("Please fill in all required account fields.");
      return;
    }
    if (isAccumulating && (!accumulationTarget || !accDueDay)) {
      alert("Saving accounts require a savings target and due day of month.");
      return;
    }
    setIsSaving(true);

    const { error } = await supabase
      .from("accounts")
      .update({
        name: accountName,
        bank_name: bankName,
        last_four: lastFour,
        account_type: accountType,
        current_balance: parseFloat(currentBalance) || 0,
        is_primary: isPrimary,
        is_accumulating: isAccumulating,
        accumulation_target: accumulationTarget ? parseFloat(accumulationTarget) : null,
        accumulation_current: accumulationCurrent ? parseFloat(accumulationCurrent) : 0,
        due_day: isAccumulating && accDueDay ? parseInt(accDueDay) : null,
        reset_type: resetType,
        reset_day: resetDay ? parseInt(resetDay) : null,
        minimum_buffer: minimumBuffer ? parseFloat(minimumBuffer) : 0,
      })
      .eq("id", editingAccount.id);

    if (error) {
      console.log("Error:", error.message);
      setIsSaving(false);
      return;
    }

    // Only one account can be primary — clear it on every other account.
    if (isPrimary) {
      await supabase
        .from("accounts")
        .update({ is_primary: false })
        .eq("household_id", household.id)
        .neq("id", editingAccount.id);
    }

    setAccounts(
      accounts.map((a) =>
        a.id === editingAccount.id
          ? {
              ...a,
              name: accountName,
              bank_name: bankName,
              last_four: lastFour,
              account_type: accountType,
              current_balance: parseFloat(currentBalance) || 0,
              is_primary: isPrimary,
              is_accumulating: isAccumulating,
              accumulation_target: parseFloat(accumulationTarget) || null,
              accumulation_current: parseFloat(accumulationCurrent) || 0,
              due_day: isAccumulating && accDueDay ? parseInt(accDueDay) : null,
              reset_type: resetType,
              reset_day: parseInt(resetDay) || null,
              minimum_buffer: minimumBuffer ? parseFloat(minimumBuffer) : 0,
            }
          : (isPrimary ? { ...a, is_primary: false } : a),
      ),
    );

    setEditingAccount(null);
    setAccountName("");
    setBankName("");
    setLastFour("");
    setAccountType("checking");
    setCurrentBalance("");
    setIsPrimary(false);
    setIsAccumulating(false);
    setAccumulationTarget("");
    setAccumulationCurrent("");
    setAccDueDay("");
    setResetType("manual");
    setResetDay("");
    setMinimumBuffer("");
    setIsSaving(false);
  }

  async function deleteAccount(accountId) {
    const { error } = await supabase
      .from("accounts")
      .delete()
      .eq("id", accountId);
    if (error) {
      console.log("Error:", error.message);
      setIsSaving(false);
      return;
    }
    setAccounts(accounts.filter((a) => a.id !== accountId));
  }

  async function confirmTransfer(rowKey, amount, targetAccountId = null) {
    const parsed = parseFloat(amount);
    if (!parsed || parsed <= 0) return;

    const today = localDateStr();
    const currentPeriod = payPeriods.find(p => p.start_date <= today && p.end_date >= today);
    const periodKey = currentPeriod?.start_date || today;

    const newAmount = (transfers[rowKey] || 0) + parsed;

    await supabase.from("period_transfers").upsert({
      user_id: userId,
      period_start: periodKey,
      row_key: rowKey,
      amount: newAmount,
    }, { onConflict: "user_id,period_start,row_key" });

    setTransfers(prev => ({ ...prev, [rowKey]: newAmount }));
    setTransferringId(null);
    setTransferAmount("");
  }

  async function confirmNextTransfer(rowKey, amount, nextPeriodKey) {
    const parsed = parseFloat(amount);
    if (!parsed || parsed <= 0 || !nextPeriodKey) return;

    const newAmount = (nextTransfers[rowKey] || 0) + parsed;

    await supabase.from("period_transfers").upsert({
      user_id: userId,
      period_start: nextPeriodKey,
      row_key: rowKey,
      amount: newAmount,
    }, { onConflict: "user_id,period_start,row_key" });

    setNextTransfers(prev => ({ ...prev, [rowKey]: newAmount }));
    setTransferringId(null);
    setTransferAmount("");
  }

  async function undoNextTransfer(rowKey, nextPeriodKey) {
    if (!nextPeriodKey) return;
    await supabase.from("period_transfers")
      .delete()
      .eq("user_id", userId)
      .eq("period_start", nextPeriodKey)
      .eq("row_key", rowKey);
    setNextTransfers(prev => {
      const next = { ...prev };
      delete next[rowKey];
      return next;
    });
  }

  // Mark a distribution "Move to" row as moved (or undo) from the pay-period card.
  // Writes the full amount to period_transfers so the current-period End Balance's
  // funded-bill logic also sees it, then reflects it in the transfers map.
  async function markMoveDone(rowKey, amount, periodKey) {
    await supabase.from("period_transfers").upsert({
      user_id: userId, period_start: periodKey, row_key: rowKey, amount,
    }, { onConflict: "user_id,period_start,row_key" });
    setTransfers(prev => ({ ...prev, [rowKey]: amount }));
  }

  async function unmarkMoveDone(rowKey, periodKey) {
    await supabase.from("period_transfers")
      .delete().eq("user_id", userId).eq("period_start", periodKey).eq("row_key", rowKey);
    setTransfers(prev => { const next = { ...prev }; delete next[rowKey]; return next; });
  }

  // Same as markMoveDone/unmarkMoveDone but for the NEXT period, so the user can
  // pre-fund the upcoming period's bills account before it starts. Sets the exact
  // amount (not additive) and reflects it in the nextTransfers map.
  async function markMoveDoneNext(rowKey, amount, nextPeriodKey) {
    if (!nextPeriodKey) return;
    await supabase.from("period_transfers").upsert({
      user_id: userId, period_start: nextPeriodKey, row_key: rowKey, amount,
    }, { onConflict: "user_id,period_start,row_key" });
    setNextTransfers(prev => ({ ...prev, [rowKey]: amount }));
  }

  async function unmarkMoveDoneNext(rowKey, nextPeriodKey) {
    if (!nextPeriodKey) return;
    await supabase.from("period_transfers")
      .delete().eq("user_id", userId).eq("period_start", nextPeriodKey).eq("row_key", rowKey);
    setNextTransfers(prev => { const next = { ...prev }; delete next[rowKey]; return next; });
  }

  async function updateAccountBalance(accountId, newBalance) {
    const { error } = await supabase
      .from("accounts")
      .update({ current_balance: parseFloat(newBalance) || 0 })
      .eq("id", accountId);

    if (error) {
      console.log("Error:", error.message);
      setIsSaving(false);
      return;
    }

    setAccounts(
      accounts.map((a) =>
        a.id === accountId
          ? { ...a, current_balance: parseFloat(newBalance) || 0 }
          : a,
      ),
    );

    setQuickEditAccountId(null);
    setQuickEditBalance("");
  }

  async function updateBillAmount(billId, newAmount) {
    const { error } = await supabase
      .from("bills")
      .update({ amount: parseFloat(newAmount) || 0 })
      .eq("id", billId);

    if (error) {
      console.log("Error:", error.message);
      setIsSaving(false);
      return;
    }

    setBills(
      bills.map((b) =>
        b.id === billId ? { ...b, amount: parseFloat(newAmount) || 0 } : b,
      ),
    );

    setQuickEditBillId(null);
    setQuickEditBillAmount("");
  }

  async function updateIncomeAmount(incomeId, newAmount) {
    const { error } = await supabase
      .from("income")
      .update({ fixed_amount: parseFloat(newAmount) || 0 })
      .eq("id", incomeId);

    if (error) {
      console.log("Error:", error.message);
      setIsSaving(false);
      return;
    }

    setIncome(
      income.map((i) =>
        i.id === incomeId
          ? { ...i, fixed_amount: parseFloat(newAmount) || 0 }
          : i,
      ),
    );

    setQuickEditIncomeId(null);
    setQuickEditIncomeAmount("");
  }

  async function addCategory() {
    if (!newCategory) return;
    const householdData = household;
    const { data: savedCategory, error } = await supabase
      .from("categories")
      .insert({ household_id: householdData.id, name: newCategory })
      .select()
      .single();
    if (error) {
      console.log("Error:", error.message);
      setIsSaving(false);
      return;
    }
    setCategories([...categories, savedCategory]);
    setNewCategory("");
  }

  async function deleteCategory(categoryId) {
    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", categoryId);
    if (error) {
      console.log("Error:", error.message);
      setIsSaving(false);
      return;
    }
    setCategories(categories.filter((c) => c.id !== categoryId));
  }

  // ---- Monthly budget ----------------------------------------------------

  // Monthly recurring cost of every bill in a category (one-time bills excluded
  // via billMult). This is what "pulls all the bills from the bills page" — the
  // user never re-enters a bill here; its category total shows up automatically.
  function billsMonthlyForCategory(cat) {
    const key = (cat || "").trim().toLowerCase();
    return bills
      .filter((b) => b.is_active !== false && (b.category || "").trim().toLowerCase() === key)
      .reduce((s, b) => s + (b.amount || 0) * billMult(b.frequency || "monthly"), 0);
  }

  // Create a starter budget: the common-expense template plus any category the
  // user's bills already use. Bill-backed lines start funded at their bill total.
  async function seedBudgetTemplate() {
    if (!household?.id || seedingBudget) return;
    setSeedingBudget(true);
    const existing = new Set(budgets.map((b) => b.category.trim().toLowerCase()));
    const billCats = [...new Set(bills.map((b) => (b.category || "").trim()).filter(Boolean))];
    const names = [...BUDGET_TEMPLATE];
    billCats.forEach((c) => {
      if (!names.some((n) => n.toLowerCase() === c.toLowerCase())) names.push(c);
    });
    const toInsert = names
      .filter((n) => !existing.has(n.trim().toLowerCase()))
      .map((n) => ({
        household_id: household.id,
        category: n,
        amount: Math.round(billsMonthlyForCategory(n) * 100) / 100,
      }));
    if (toInsert.length === 0) { setSeedingBudget(false); return; }
    const { data, error } = await supabase.from("budgets").insert(toInsert).select();
    if (error) { console.log("Error:", error.message); setSeedingBudget(false); return; }
    setBudgets([...budgets, ...(data || [])]);
    setSeedingBudget(false);
  }

  // Persist a budgeted amount (upsert by category) and reflect it locally.
  async function saveBudgetAmount(row, raw) {
    const amount = parseFloat(raw);
    const value = isNaN(amount) ? 0 : amount;
    if (row.id) {
      if ((row.amount || 0) === value) return;
      setBudgets((prev) => prev.map((b) => (b.id === row.id ? { ...b, amount: value } : b)));
      await supabase.from("budgets").update({ amount: value }).eq("id", row.id);
    } else {
      const { data } = await supabase
        .from("budgets")
        .insert({ household_id: household.id, category: row.category, amount: value })
        .select()
        .single();
      if (data) setBudgets((prev) => [...prev, data]);
    }
  }

  async function addBudgetLine() {
    const name = budgetDraftCat.trim();
    if (!name || !household?.id) return;
    if (budgets.some((b) => b.category.trim().toLowerCase() === name.toLowerCase())) {
      setBudgetDraftCat("");
      setBudgetDraftAmt("");
      return;
    }
    const amount = parseFloat(budgetDraftAmt);
    const { data, error } = await supabase
      .from("budgets")
      .insert({ household_id: household.id, category: name, amount: isNaN(amount) ? 0 : amount })
      .select()
      .single();
    if (error) { console.log("Error:", error.message); return; }
    setBudgets([...budgets, data]);
    setBudgetDraftCat("");
    setBudgetDraftAmt("");
  }

  async function deleteBudgetLine(id) {
    setBudgets((prev) => prev.filter((b) => b.id !== id));
    await supabase.from("budgets").delete().eq("id", id);
  }

  // Estimated payoff month from "months remaining" (today + N months).
  function payoffDateLabel(months, from = new Date()) {
    const m = parseInt(months);
    if (!m || m <= 0) return "—";
    const dt = new Date(from.getFullYear(), from.getMonth() + m, 1);
    return dt.toLocaleDateString("en-US", { month: "short", year: "numeric" });
  }

  async function addDebt() {
    if (isSaving) return;
    if (!debtName || !debtBalance || !debtMinPayment) {
      alert("Please fill in all required debt fields.");
      return;
    }

    setIsSaving(true);
    const householdData = household;

    const { data: savedDebt, error } = await supabase
      .from("debts")
      .insert({
        household_id: householdData.id,
        name: debtName,
        owner: debtOwner,
        category: debtCategory,
        balance: parseFloat(debtBalance),
        interest_rate: debtInterestRate
          ? parseFloat(debtInterestRate) / 100
          : null,
        minimum_payment: parseFloat(debtMinPayment),
        original_balance: debtOriginalBalance ? parseFloat(debtOriginalBalance) : null,
        term_months: debtTermMonths ? parseInt(debtTermMonths) : null,
        months_remaining: debtMonthsRemaining ? parseInt(debtMonthsRemaining) : null,
        payoff_order: debtPayoffOrder ? parseInt(debtPayoffOrder) : null,
        is_paid_off: false,
      })
      .select()
      .single();

    if (error) {
      console.log("Error:", error.message);
      setIsSaving(false);
      return;
    }

    setDebts([...debts, savedDebt]);
    setDebtName("");
    setDebtOwner("joint");
    setDebtCategory("Credit Card");
    setDebtBalance("");
    setDebtInterestRate("");
    setDebtMinPayment("");
    setDebtOriginalBalance("");
    setDebtTermMonths("");
    setDebtMonthsRemaining("");
    setDebtPayoffOrder("");
    setShowDebtForm(false);
    setIsSaving(false);
  }

  async function updateDebt() {
    if (isSaving) return;
    if (!debtName || !debtBalance || !debtMinPayment) {
      alert("Please fill in all required debt fields.");
      return;
    }

    const { error } = await supabase
      .from("debts")
      .update({
        name: debtName,
        owner: debtOwner,
        category: debtCategory,
        balance: parseFloat(debtBalance),
        interest_rate: debtInterestRate
          ? parseFloat(debtInterestRate) / 100
          : null,
        minimum_payment: parseFloat(debtMinPayment),
        original_balance: debtOriginalBalance ? parseFloat(debtOriginalBalance) : null,
        term_months: debtTermMonths ? parseInt(debtTermMonths) : null,
        months_remaining: debtMonthsRemaining ? parseInt(debtMonthsRemaining) : null,
        payoff_order: debtPayoffOrder ? parseInt(debtPayoffOrder) : null,
      })
      .eq("id", editingDebt.id);

    if (error) {
      console.log("Error:", error.message);
      setIsSaving(false);
      return;
    }

    setDebts(
      debts.map((d) =>
        d.id === editingDebt.id
          ? {
              ...d,
              name: debtName,
              owner: debtOwner,
              category: debtCategory,
              balance: parseFloat(debtBalance),
              interest_rate: debtInterestRate
                ? parseFloat(debtInterestRate) / 100
                : null,
              minimum_payment: parseFloat(debtMinPayment),
              original_balance: debtOriginalBalance ? parseFloat(debtOriginalBalance) : null,
        term_months: debtTermMonths ? parseInt(debtTermMonths) : null,
              months_remaining: debtMonthsRemaining ? parseInt(debtMonthsRemaining) : null,
              payoff_order: debtPayoffOrder ? parseInt(debtPayoffOrder) : null,
            }
          : d,
      ),
    );

    setEditingDebt(null);
    setDebtName("");
    setDebtOwner("joint");
    setDebtCategory("Credit Card");
    setDebtBalance("");
    setDebtInterestRate("");
    setDebtMinPayment("");
    setDebtOriginalBalance("");
    setDebtTermMonths("");
    setDebtMonthsRemaining("");
    setDebtPayoffOrder("");
    setIsSaving(false);
  }

  async function deleteDebt(debtId) {
    const { error } = await supabase.from("debts").delete().eq("id", debtId);
    if (error) {
      console.log("Error:", error.message);
      setIsSaving(false);
      return;
    }
    setDebts(debts.filter((d) => d.id !== debtId));
  }

  async function markDebtPaidOff(debt) {
    const today = localDateStr();

    const { error } = await supabase
      .from("debts")
      .update({
        is_paid_off: true,
        paid_off_date: today,
        payment_freed_up: debt.minimum_payment,
      })
      .eq("id", debt.id);

    if (error) {
      console.log("Error:", error.message);
      setIsSaving(false);
      return;
    }

    setDebts(
      debts.map((d) =>
        d.id === debt.id
          ? {
              ...d,
              is_paid_off: true,
              paid_off_date: today,
              payment_freed_up: debt.minimum_payment,
            }
          : d,
      ),
    );

    setConfirmPayoffDebtId(null);
  }

  async function autoSortDebts(strategy) {
    const activeDebts = debts.filter((d) => !d.is_paid_off);

    const sorted = [...activeDebts].sort((a, b) => {
      if (strategy === "snowball") {
        return (a.balance || 0) - (b.balance || 0);
      } else {
        return (b.interest_rate || 0) - (a.interest_rate || 0);
      }
    });

    for (let i = 0; i < sorted.length; i++) {
      await supabase
        .from("debts")
        .update({ payoff_order: i + 1 })
        .eq("id", sorted[i].id);
    }

    const updated = debts.map((d) => {
      const index = sorted.findIndex((s) => s.id === d.id);
      return index !== -1 ? { ...d, payoff_order: index + 1 } : d;
    });

    setDebts(updated);
  }

  async function updateHouseholdName() {
    if (!newHouseholdName) return;

    const { error } = await supabase
      .from("households")
      .update({ name: newHouseholdName })
      .eq("id", household.id);

    if (error) {
      console.log("Error:", error.message);
      setIsSaving(false);
      return;
    }

    setHousehold({ ...household, name: newHouseholdName });
    setEditingHouseholdName(false);
    setNewHouseholdName("");
  }

  async function addMember() {
    if (!newMemberName) return;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data: savedMember, error } = await supabase
      .from("household_members")
      .insert({
        household_id: household.id,
        user_id: user.id,
        name: newMemberName,
        role: "member",
      })
      .select()
      .single();

    if (error) {
      console.log("Error:", error.message);
      setIsSaving(false);
      return;
    }

    setMembers([...members, savedMember]);
    setNewMemberName("");
    setShowAddMember(false);
  }

  async function deleteMember(memberId) {
    const { error } = await supabase
      .from("household_members")
      .delete()
      .eq("id", memberId);

    if (error) {
      console.log("Error:", error.message);
      setIsSaving(false);
      return;
    }

    setMembers(members.filter((m) => m.id !== memberId));
    setConfirmDeleteMemberId(null);
  }

  async function regeneratePayPeriods(opts = {}) {
    // `silent` = the automatic on-load top-up. It must NEVER show an alert():
    // these run unprompted on every page load, so a popup (e.g. the household
    // not being in state yet, a transient 500ms race) would nag the user every
    // single time the site opens. Manual regenerates (from the button) still
    // surface errors normally.
    const silent = opts.silent === true;
    const tries = opts._tries || 0;

    // Guard against concurrent runs (e.g. the auto-trigger firing while a manual
    // regenerate is mid-flight) — interleaved delete/insert duplicates periods.
    if (regenLock.current) return;
    regenLock.current = true;
    setRegenerating(true);

    // try/finally so the lock ALWAYS releases — otherwise one failed run would
    // silently block every future regenerate until a full page reload.
    try {
      const householdData = household;
      if (!householdData?.id) {
        // Household isn't in state yet (the auto top-up can fire before load
        // finishes). Don't nag — for the silent path, quietly retry a few times
        // until it's ready; for a manual click, tell the user once.
        if (silent) {
          if (tries < 5) {
            setTimeout(
              () => regeneratePayPeriods({ silent: true, _tries: tries + 1 }),
              1500,
            );
          }
        } else {
          alert("Still loading your household — give it a second and try again.");
        }
        return;
      }

      // Read income FRESH from the DB, not component state. This runs from a
      // setTimeout whose closure can hold a stale (empty) `income`, which would
      // otherwise wipe every period and rebuild none. (This was the bug where
      // re-adding income stopped regenerating pay periods.)
      const { data: incomeRows, error: incErr } = await supabase
        .from("income")
        .select("*")
        .eq("household_id", householdData.id);
      if (incErr) {
        if (!silent)
          alert("Couldn't read your income to rebuild pay periods: " + incErr.message);
        return;
      }

      // Pay periods are built from biweekly/weekly income that has a next pay date.
      const paychecks = (incomeRows || []).filter(
        (i) => i.is_active !== false && i.frequency !== "monthly" && i.next_pay_date,
      );

      // Delete all existing pay periods
      const { error: delErr } = await supabase
        .from("pay_periods")
        .delete()
        .eq("household_id", householdData.id);
      if (delErr) {
        if (!silent) alert("Couldn't clear old pay periods: " + delErr.message);
        return;
      }

      if (paychecks.length === 0) {
        setPayPeriods([]);
        if (!silent)
          alert(
            "No pay periods were generated.\n\nPay periods are built from income that is paid weekly or every 2 weeks and has a \"next pay date\". Go to the Income page and make sure at least one income source has a Biweekly or Weekly frequency and a next pay date set, then regenerate.",
          );
        return;
      }

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const allDates = [];
      const lookbackDays = 60; // include ~2 months of past periods
      // Rolling 6-MONTH planning window (was a fixed 6 periods). We keep every
      // period whose start falls within 6 months of today, so the horizon is a
      // consistent half-year regardless of pay cadence (~13 biweekly / ~26
      // weekly). The dashboard shows the first 6 on the "Next 6" tab and all of
      // them on the "6-Month Outlook" tab.
      const WINDOW_MONTHS = 6;
      const windowEnd = new Date(today);
      windowEnd.setMonth(windowEnd.getMonth() + WINDOW_MONTHS);
      // Generate one extra period beyond the window so the last kept period is
      // bounded by a real next-start rather than the +13-day fallback.
      const horizon = new Date(windowEnd.getTime() + 14 * 86400000);

      paychecks.forEach((inc) => {
        const baseDate = new Date(inc.next_pay_date + "T12:00:00");
        const interval = inc.frequency === "weekly" ? 7 : 14;

        // Walk backwards from baseDate to find earliest date within lookback window
        const current = new Date(baseDate);
        while (current > today) {
          current.setDate(current.getDate() - interval);
        }
        while (current > new Date(today.getTime() - lookbackDays * 86400000)) {
          current.setDate(current.getDate() - interval);
        }
        current.setDate(current.getDate() + interval); // step forward once to be in range

        // Walk forward from there past the rolling horizon
        const cursor = new Date(current);
        while (cursor <= horizon) {
          allDates.push(new Date(cursor));
          cursor.setDate(cursor.getDate() + interval);
        }
      });

      allDates.sort((a, b) => a - b);

      const uniqueDates = allDates.filter(
        (date, index, self) =>
          index === 0 || date.toDateString() !== self[index - 1].toDateString(),
      );

      // Bound each period by the next start, then keep lookback past periods +
      // every current/future period that starts within the 6-month window.
      const built = [];
      for (let i = 0; i < uniqueDates.length; i++) {
        const startDate = new Date(uniqueDates[i]);
        let endDate;
        if (i < uniqueDates.length - 1) {
          endDate = new Date(uniqueDates[i + 1]);
          endDate.setDate(endDate.getDate() - 1);
        } else {
          endDate = new Date(startDate);
          endDate.setDate(startDate.getDate() + 13);
        }
        built.push({ startDate, endDate });
      }

      const kept = built.filter(({ startDate, endDate }) => {
        if (endDate < today) return true;      // keep past lookback periods
        return startDate <= windowEnd;          // keep future periods within 6 months
      });

      const periods = kept.map(({ startDate, endDate }, i) => ({
        household_id: householdData.id,
        name: `Pay Period ${i + 1}`,
        start_day: startDate.getDate(),
        end_day: endDate.getDate(),
        start_date: localDateStr(startDate),
        end_date: localDateStr(endDate),
      }));

      // One batched insert (was a loop) — fewer round-trips, and a single error
      // instead of a half-written set.
      const { error: insErr } = await supabase.from("pay_periods").insert(periods);
      if (insErr) {
        if (!silent) alert("Couldn't save the new pay periods: " + insErr.message);
        return;
      }

      // Refresh local state
      const { data: newPeriods } = await supabase
        .from("pay_periods")
        .select("*")
        .eq("household_id", householdData.id)
        .order("start_date");

      setPayPeriods(newPeriods || []);
    } catch (e) {
      if (!silent)
        alert("Pay period regeneration failed: " + (e?.message || String(e)));
    } finally {
      setRegenerating(false);
      setConfirmRegenerate(false);
      regenLock.current = false;
    }
  }

  const totalIncome = income.reduce((sum, i) => {
    const amount = i.fixed_amount || 0;
    if (i.frequency === "biweekly") return sum + amount * 2;
    if (i.frequency === "weekly") return sum + amount * 4;
    return sum + amount; // monthly
  }, 0);
  const totalBills = bills.reduce((sum, b) => sum + (b.amount || 0), 0);
  const remaining = totalIncome - totalBills;

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#0F1218",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "sans-serif",
          color: "#8B8FA8",
          fontSize: "12px",
          letterSpacing: "0.3em",
          textTransform: "uppercase",
        }}
      >
        <style>{css}</style>
        Loading Stryde...
      </div>
    );
  }

  const currentPeriod = getCurrentPayPeriod();

  function renderContent() {
    if (activeNav === "dashboard") {
      const primaryBalance = accounts
        .filter((a) => a.is_primary && !a.is_accumulating && a.account_type !== "savings")
        .reduce((sum, a) => sum + (a.current_balance || 0), 0);

      const breakdown = getPayPeriodBreakdown();
      const today = new Date();

      // Carry-over: unpaid bills from the previous pay period
      const sortedAllPeriods = [...payPeriods].sort((a, b) => new Date(a.start_date) - new Date(b.start_date));
      const todayStr = localDateStr();
      const currentPeriodIdx = sortedAllPeriods.findIndex(p => p.start_date <= todayStr && p.end_date >= todayStr);
      const prevPeriod = currentPeriodIdx > 0 ? sortedAllPeriods[currentPeriodIdx - 1] : null;
      let carryOverBills = [];
      if (prevPeriod) {
        const prevStart = new Date(prevPeriod.start_date + "T00:00:00");
        const prevEnd = new Date(prevPeriod.end_date + "T23:59:59");
        const prevKey = prevPeriod.start_date;
        const dueInPrev = (day) => {
          if (!day) return false;
          const d1 = new Date(prevStart.getFullYear(), prevStart.getMonth(), day, 23, 59, 59);
          const d2 = new Date(prevStart.getFullYear(), prevStart.getMonth() + 1, day, 23, 59, 59);
          return (d1 >= prevStart && d1 <= prevEnd) || (d2 >= prevStart && d2 <= prevEnd);
        };
        carryOverBills = bills.filter(bill => {
          const freq = bill.frequency || "monthly";
          // Not active until its start_date — skip if the prev period ends first.
          if (bill.start_date && prevEnd < new Date(bill.start_date + "T00:00:00")) return false;
          let due = false;
          if (freq === "one-time") {
            if (!bill.due_date) return false;
            const d = new Date(bill.due_date + "T12:00:00");
            due = d >= prevStart && d <= prevEnd;
          }
          else if (freq === "biweekly" || freq === "payday") due = true;
          else if (freq === "quarterly") {
            if (bill.due_month && bill.due_day) {
              const startMonth = bill.due_month - 1;
              due = [0, 3, 6, 9].some(offset => {
                const m = (startMonth + offset) % 12;
                const y = prevStart.getFullYear() + (startMonth + offset >= 12 ? 1 : 0);
                const d = new Date(y, m, bill.due_day, 23, 59, 59);
                return d >= prevStart && d <= prevEnd;
              });
            }
          } else if (freq === "annually") {
            if (bill.due_month && bill.due_day) {
              const thisYear = new Date(prevStart.getFullYear(), bill.due_month - 1, bill.due_day, 23, 59, 59);
              const nextYear = new Date(prevStart.getFullYear() + 1, bill.due_month - 1, bill.due_day, 23, 59, 59);
              due = (thisYear >= prevStart && thisYear <= prevEnd) || (nextYear >= prevStart && nextYear <= prevEnd);
            }
          } else if (freq === "semi-monthly") due = dueInPrev(bill.due_day) || dueInPrev(bill.due_day_2);
          else due = dueInPrev(bill.due_day);
          if (!due) return false;
          if (skippedBillPeriods.has(`${bill.id}-${prevKey}`)) return false;
          // Consider paid if there is a bill_payments record for the previous period
          if (isBillPaidInPeriod(bill.id, prevKey)) return false;
          return true;
        });
      }

      const savingsBalance = accounts
        .filter((a) => a.account_type === "savings")
        .reduce((sum, a) => sum + (a.current_balance || 0), 0);
      const hasSavings = accounts.some((a) => a.account_type === "savings");

      let runningBalance = primaryBalance;
      let runningSavings = savingsBalance;
      // The pay period right after the current one — used to let the user
      // pre-fund (mark "Move to cover this period's bills" transfers) before it
      // starts, same as they can on the current period.
      const curIdxBd = breakdown.findIndex((it) => it.isCurrentPeriod);
      const nextPeriodStart = curIdxBd >= 0 ? breakdown[curIdxBd + 1]?.period?.start_date : null;
      const rows = breakdown.map((item) => {
        const isCurrent = item.isCurrentPeriod;
        const isNext = !!nextPeriodStart && item.period.start_date === nextPeriodStart;
        const startBalance = runningBalance;
        const savingsStart = runningSavings;

        // Current period: primary balance already reflects any transfers made.
        // Only add income not yet deposited; don't subtract bills already handled.
        // Future periods: full income + all bills chain normally.
        const pendingIncome = isCurrent
          ? item.incomeItems
              .filter((inc) => {
                if (earlyPayments.has(`${inc.id}-${item.period.start_date}`)) return false;
                return inc.actualPayDate && new Date(inc.actualPayDate + "T12:00:00") > today;
              })
              .reduce((sum, inc) => sum + getIncomeAmount(inc, item.period.start_date), 0)
          : item.incomeItems
              // For future periods, exclude income already received early so it isn't
              // double-counted (it's already in the current balance).
              .filter(inc => !earlyPayments.has(`${inc.id}-${item.period.start_date}`))
              .reduce((sum, inc) => sum + getIncomeAmount(inc, item.period.start_date), 0);

        const pStart = new Date(item.period.start_date + "T00:00:00");
        const pEnd = new Date(item.period.end_date + "T23:59:59");
        const periodKey = item.period.start_date;

        // Bills tile ("Bills Remaining"): remaining unpaid amounts, excluding skipped.
        // This drops as you pay — correct. It is NOT what the End Balance subtracts:
        // on a future period the End Balance counts a bill whether paid or not (the
        // money leaves either way), so pre-paying reduces Bills Remaining but leaves
        // the End Balance flat.
        const skippedUnpaidTotal = item.bills
          .filter(b => skippedBillPeriods.has(`${b.id}-${periodKey}`))
          .reduce((sum, b) => sum + ((b.amount || 0) - getBillPaidAmount(b.id, periodKey)), 0);
        const billsDeducted = item.billsTotal - skippedUnpaidTotal;

        // End balance: only subtract bills that will be paid directly from the primary account.
        // Bills assigned to non-primary, non-accumulating accounts (e.g. Wiley Bills) are
        // funded by a WTMG transfer FROM primary — so the transfer itself is what reduces
        // the primary balance, not the individual bills.
        //
        // Current period: additionally check if the WTMG transfer is confirmed. If not yet
        // confirmed, include those bills so the projection stays conservative until the
        // transfer is recorded.
        //
        // This prevents double-subtracting when the user pre-funds their bills account
        // before the new period starts (the primary balance is already lower from the transfer).

        // CURRENT period: unpaid totals per non-primary "bills" account. Money
        // moved into those accounts (a transfer FROM primary) has already left
        // the live primary balance, so only the still-unfunded remainder is
        // subtracted again. A partial transfer covers part of the total; the
        // rest still has to come out of primary.
        // Net the bills-account funding on the current period AND a pre-funded
        // next period. On the next period this is what stops a double-count:
        // once you move money into the bills account (which lowers your live
        // primary balance → this period's START), the individual bills must NOT
        // be subtracted again — the transfer already took that money out.
        const netAcctPeriod = isCurrent || isNext;
        const periodTransfersMap = isCurrent ? transfers : (isNext ? nextTransfers : {});

        const unpaidTotalByAcct = {};
        if (netAcctPeriod) {
          item.bills.forEach(b => {
            if (skippedBillPeriods.has(`${b.id}-${periodKey}`)) return;
            // Current period: a paid bill already left the live balance, skip it.
            // Next period: "paid" doesn't mean the money left primary — only the
            // funding transfer does — so count the full bill and net it below.
            if (isCurrent && isBillPaidInPeriod(b.id, periodKey)) return;
            if (!b.account_id) return;
            const acct = accounts.find(a => a.id === b.account_id);
            if (!acct || acct.is_accumulating || acct.is_primary) return;
            unpaidTotalByAcct[b.account_id] = (unpaidTotalByAcct[b.account_id] || 0) + getBillPeriodCost(b, periodKey);
          });
        }

        // Direct outflow: primary / no-account bills, plus every bill on a FUTURE
        // period that ISN'T the (pre-funded) next one. Non-primary bills-account
        // bills on the current/next period are netted per-account below, and
        // bills already paid/moved out on the current/next period are dropped
        // (the money already left the live primary balance → this period's START).
        let billsForEndBalance = item.bills
          .filter(b => {
            if (skippedBillPeriods.has(`${b.id}-${periodKey}`)) return false;
            if (isCurrent && isBillPaidInPeriod(b.id, periodKey)) return false;
            if (b.account_id) {
              const acct = accounts.find(a => a.id === b.account_id);
              if (acct?.is_accumulating) return false;
              const isPrimary = acct?.is_primary && !acct?.is_accumulating;
              if (!isPrimary && netAcctPeriod) return false; // netted per-account below
            }
            return true;
          })
          .reduce((sum, b) => sum + getBillPeriodCost(b, periodKey), 0);

        // Add back only the un-transferred remainder of each bills account.
        if (netAcctPeriod) {
          Object.keys(unpaidTotalByAcct).forEach(acctId => {
            const transferred = periodTransfersMap[acctId] || 0;
            billsForEndBalance += Math.max(0, unpaidTotalByAcct[acctId] - transferred);
          });
        }

        // Variable spending (groceries, gas, etc.) — the day-to-day money that
        // isn't a scheduled bill. Subtracting it is what turns End Balance from a
        // bills-only ceiling into a realistic forecast. Current period is
        // pro-rated to the days still ahead (earlier spending is already in the
        // live balance); future periods count their full span.
        const variableSpending = periodVariableSpending(
          household?.variable_spending,
          pStart,
          pEnd,
          isCurrent ? today : null,
        );

        const endBalance = startBalance + pendingIncome - billsForEndBalance - variableSpending;
        runningBalance = endBalance;

        // Projected savings grows by this period's scheduled "pay yourself"
        // transfers (savingsAdded, from bills) PLUS any budget line tagged as
        // savings. The budget-savings amount already left End Balance above; here
        // it lands in savings, so net worth is unchanged.
        const savingsBudget = periodSavingsBudget(household?.variable_spending, pStart, pEnd, isCurrent ? today : null);
        const savingsEnd = savingsStart + (item.savingsAdded || 0) + savingsBudget;
        runningSavings = savingsEnd;

        // Itemized bills for THIS period, costed with the same helper the cards
        // use — so the AI advisor (and the export) can see exactly which bills
        // land in each period, their true per-period cost, where the money goes,
        // and whether each is already paid or skipped. Lets it answer things
        // like "on Feb 16 can I afford a $345 concert ticket?".
        const billItems = item.bills.map((b) => {
          const skipped = skippedBillPeriods.has(`${b.id}-${periodKey}`);
          const destAcct = b.transfer_to_account_id
            ? accounts.find((a) => a.id === b.transfer_to_account_id)
            : b.account_id
              ? accounts.find((a) => a.id === b.account_id)
              : null;
          return {
            name: b.name,
            amount: getBillPeriodCost(b, periodKey),
            dueDay: b.due_day || null,
            account: destAcct && !destAcct.is_primary ? destAcct.name : null,
            isTransfer: !!b.is_transfer,
            paid: isCurrent && isBillPaidInPeriod(b.id, periodKey),
            skipped,
          };
        });

        // Itemized weekly-budget lines for THIS period (Spending, Savings, …),
        // each costed with the same per-day helper so they present in the card
        // exactly like bills do.
        const budgetItems = (household?.variable_spending || [])
          .map((c) => ({
            id: c.id,
            name: c.name,
            weekly: Number(c.amount) || 0,
            kind: c.kind === "savings" ? "savings" : "spending",
            amount: periodVariableSpending([c], pStart, pEnd, isCurrent ? today : null),
          }))
          .filter((b) => b.amount > 0);

        // Per non-primary "bills" account: how much still needs to move IN to
        // cover this period's unpaid, non-skipped bills assigned to it. Mirrors the
        // current-period End Balance netting (unpaidTotalByAcct) exactly, so the
        // "Move to <account>" rows and the projection never disagree. Transfer
        // bills are excluded automatically — their source account_id is primary.
        const fundingByAcct = {};
        item.bills.forEach((b) => {
          if (skippedBillPeriods.has(`${b.id}-${periodKey}`)) return;
          if (isBillPaidInPeriod(b.id, periodKey)) return;
          if (!b.account_id) return;
          const acct = accounts.find((a) => a.id === b.account_id);
          if (!acct || acct.is_accumulating || acct.is_primary) return;
          fundingByAcct[b.account_id] = (fundingByAcct[b.account_id] || 0) + getBillPeriodCost(b, periodKey);
        });

        return { ...item, startBalance, pendingIncome, billsDeducted, billsForEndBalance, variableSpending, savingsBudgetAdded: savingsBudget, endBalance, savingsStart, savingsEnd, isCurrent, isNext, billItems, budgetItems, fundingByAcct };
      });

      // Monthly summary — based on current calendar month only
      const currentMonth = today.getMonth();
      const currentYear = today.getFullYear();

      // Income deposits falling in current calendar month, after today (not yet in balance)
      const monthIncome = breakdown
        .flatMap((item) => item.incomeItems.map(inc => ({ ...inc, _ps: item.period.start_date })))
        .filter((inc) => {
          if (!inc.actualPayDate) return false;
          const d = new Date(inc.actualPayDate + "T12:00:00");
          if (!(d.getMonth() === currentMonth && d.getFullYear() === currentYear && d > today)) return false;
          // Exclude income already marked received via "Got Paid"
          if (earlyPayments.has(`${inc.id}-${inc._ps}`)) return false;
          return true;
        })
        .reduce((sum, inc) => sum + getIncomeAmount(inc, inc._ps), 0);

      // Bills Remaining — the one simple rule: every unpaid (non-skipped) bill
      // whose DUE DATE is on or before the last day of this calendar month,
      // from the current pay period onward. Which pay period a bill sits in is
      // irrelevant — only its due date and whether it's paid. So a pay period
      // that starts this month but spills into next (e.g. Oct 22–Nov 4) counts
      // its THIS-month bills (Oct 22–31) and drops only its next-month ones;
      // fully past periods are carry-over, not "remaining this month".
      const monthEndDate = new Date(currentYear, currentMonth + 1, 0, 23, 59, 59);
      // The date a bill is due within a given period (null if it doesn't land there).
      const billDueInPeriod = (bill, pStart, pEnd) => {
        const freq = bill.frequency || "monthly";
        if (freq === "payday" || freq === "biweekly") return pStart; // due on the payday
        if (freq === "one-time") {
          const d = bill.due_date ? new Date(bill.due_date + "T12:00:00") : null;
          return d && d >= pStart && d <= pEnd ? d : null;
        }
        const days = freq === "semi-monthly" ? [bill.due_day, bill.due_day_2] : [bill.due_day];
        for (const day of days) {
          if (!day) continue;
          for (let mo = 0; mo <= 1; mo++) {
            const d = new Date(pStart.getFullYear(), pStart.getMonth() + mo, day, 12, 0, 0);
            if (d >= pStart && d <= pEnd) return d;
          }
        }
        return null;
      };
      let monthBills = 0;
      rows.forEach(item => {
        const pStart = new Date(item.period.start_date + "T00:00:00");
        const pEnd = new Date(item.period.end_date + "T23:59:59");
        if (!item.isCurrent && pEnd < today) return;     // fully past → carry-over, not this month
        const pk = item.period.start_date;
        item.bills.forEach(b => {
          if (skippedBillPeriods.has(`${b.id}-${pk}`)) return;
          const due = billDueInPeriod(b, pStart, pEnd);
          if (!due || due > monthEndDate) return;        // due in a later month → not this month
          monthBills += Math.max(0, (b.amount || 0) - getBillPaidAmount(b.id, pk));
        });
      });

      // Bills already funded via a confirmed WTMG transfer are paid from the bills
      // account, not primary — and primaryBalance already dropped when that money
      // moved. Subtracting them again in "Available This Month" would double-count
      // them and make the tile jump when one is marked paid. Add the funded amount
      // back so it stays stable. (0 for single-account users — no transfers.)
      const currentRowItem = rows.find(item => item.isCurrent);
      let fundedThisPeriod = 0;
      if (currentRowItem) {
        const pKey = currentRowItem.period.start_date;
        const cStart = new Date(currentRowItem.period.start_date + "T00:00:00");
        const cEnd = new Date(currentRowItem.period.end_date + "T23:59:59");
        const remainingOf = (b) => (b.amount || 0) - getBillPaidAmount(b.id, pKey);
        // Unpaid total per non-primary bills account, limited to bills due THIS
        // month so the credit never exceeds this month's bills.
        const unpaidByAcct = {};
        currentRowItem.bills.forEach(b => {
          if (skippedBillPeriods.has(`${b.id}-${pKey}`)) return;
          if (isBillPaidInPeriod(b.id, pKey)) return;
          const acct = accounts.find(a => a.id === b.account_id);
          if (!acct || acct.is_primary || acct.is_accumulating) return;
          const due = billDueInPeriod(b, cStart, cEnd);
          if (!due || due > monthEndDate) return;
          unpaidByAcct[b.account_id] = (unpaidByAcct[b.account_id] || 0) + remainingOf(b);
        });
        // Partial transfers count: money moved into a bills account funds that
        // much of its bills, capped at what's owed.
        Object.keys(unpaidByAcct).forEach(acctId => {
          fundedThisPeriod += Math.min(transfers[acctId] || 0, unpaidByAcct[acctId]);
        });
      }

      // Bills Remaining is what still has to come out of your spendable cash this
      // month: gross unpaid bills minus anything already funded (money moved into
      // a dedicated bills account — it's set aside, so those bills are covered).
      // Netting it here keeps the four tiles reconciling exactly:
      //   Available This Month = Available Now + Income − Bills Remaining.
      // (fundedThisPeriod is 0 for single-account users, so this is a no-op there.)
      const billsRemaining = Math.max(0, monthBills - fundedThisPeriod);

      // Available This Month: what's left after this month's *unfunded* bills.
      const availableThisMonth = primaryBalance + monthIncome - billsRemaining;

      // Projected savings at the end of the rolling window, if the scheduled
      // "pay yourself" transfers are followed.
      const projectedSavings = rows.length ? (rows[rows.length - 1].savingsEnd ?? savingsBalance) : savingsBalance;

      // Snapshot for the Export feature — same numbers as the tiles below.
      exportRef.current = {
        rows,
        snapshot: {
          availableNow: primaryBalance,
          incomeThisMonth: monthIncome,
          billsRemaining,
          availableThisMonth,
        },
      };

      return (
        <div className="content-area">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", flexWrap: "wrap", marginBottom: "20px" }}>
            <h2 style={{ fontFamily: "'Syne', sans-serif", fontSize: "24px", margin: 0 }}>Monthly Projection</h2>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", position: "relative" }}>
              <button
                onClick={() => setShowSpendingPlan(true)}
                title="Set your everyday spending (groceries, gas, savings, etc.)"
                style={{ display: "flex", alignItems: "center", gap: "6px", height: "34px", padding: "0 12px", borderRadius: "8px", background: "rgba(56,189,248,0.12)", border: "1px solid rgba(56,189,248,0.35)", color: "#38BDF8", cursor: "pointer", fontSize: "13px", fontFamily: "'Inter', sans-serif", fontWeight: 600, flexShrink: 0 }}
              >
                <Wallet size={14} /> Spending
              </button>
              <button
                onClick={() => setShowAdvisor(true)}
                title="Ask the AI advisor about your budget"
                style={{ display: "flex", alignItems: "center", gap: "6px", height: "34px", padding: "0 12px", borderRadius: "8px", background: "rgba(108,99,255,0.12)", border: "1px solid rgba(108,99,255,0.35)", color: "#A99DFF", cursor: "pointer", fontSize: "13px", fontFamily: "'Inter', sans-serif", fontWeight: 600, flexShrink: 0 }}
              >
                <Sparkles size={14} /> Ask AI
              </button>
              <button
                onClick={() => setShowExportMenu((v) => !v)}
                title="Export a summary for AI planning"
                style={{ display: "flex", alignItems: "center", gap: "6px", height: "34px", padding: "0 12px", borderRadius: "8px", background: "rgba(108,99,255,0.12)", border: "1px solid rgba(108,99,255,0.35)", color: "#A99DFF", cursor: "pointer", fontSize: "13px", fontFamily: "'Inter', sans-serif", fontWeight: 600, flexShrink: 0 }}
              >
                <Download size={14} /> Export
              </button>
              {showExportMenu && (
                <>
                  <div onClick={() => setShowExportMenu(false)} style={{ position: "fixed", inset: 0, zIndex: 40 }} />
                  <div style={{ position: "absolute", top: "40px", right: 0, zIndex: 41, background: "#211F36", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "10px", padding: "6px", minWidth: "240px", boxShadow: "0 12px 32px rgba(0,0,0,0.45)" }}>
                    <div style={{ fontSize: "11px", color: "#8B8FA8", padding: "8px 10px 6px", letterSpacing: "0.04em", textTransform: "uppercase" }}>Financial summary</div>
                    <button onClick={exportCopy} style={exportItemStyle}>
                      <Copy size={15} style={{ color: "#A99DFF" }} />
                      <div><div style={exportItemTitle}>Copy for AI</div><div style={exportItemSub}>Paste into Claude / ChatGPT</div></div>
                    </button>
                    <button onClick={exportMarkdown} style={exportItemStyle}>
                      <FileText size={15} style={{ color: "#A99DFF" }} />
                      <div><div style={exportItemTitle}>Download Markdown</div><div style={exportItemSub}>AI-ready .md briefing</div></div>
                    </button>
                    <button onClick={exportCsv} style={exportItemStyle}>
                      <Table size={15} style={{ color: "#A99DFF" }} />
                      <div><div style={exportItemTitle}>Download CSV</div><div style={exportItemSub}>Open in a spreadsheet</div></div>
                    </button>
                  </div>
                </>
              )}
              <button
                className="mobile-only"
                onClick={() => window.location.reload()}
                title="Reload"
                style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "34px", height: "34px", borderRadius: "8px", background: "none", border: "1px solid rgba(255,255,255,0.08)", color: "#8B8FA8", cursor: "pointer", flexShrink: 0 }}
              >
                <RefreshCw size={15} />
              </button>
            </div>
          </div>
          <Advisor open={showAdvisor} onClose={() => setShowAdvisor(false)} getSummary={buildSummary} />
          <SpendingPlan
            open={showSpendingPlan}
            categories={household?.variable_spending}
            onClose={() => setShowSpendingPlan(false)}
            onSave={saveVariableSpending}
          />
          {exportToast && (
            <div style={{ marginBottom: "16px", padding: "10px 14px", borderRadius: "8px", background: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.3)", color: "#4ADE80", fontSize: "13px", fontFamily: "'Inter', sans-serif" }}>
              {exportToast}
            </div>
          )}

          {/* Monthly summary */}
          <div className="stat-row-5">
            <div className="stat-card">
              <div className="stat-label">Available Now</div>
              <div className="stat-amount">${fmt(primaryBalance)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Income This Month</div>
              <div className="stat-amount">${fmt(monthIncome)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Bills Remaining</div>
              <div className="stat-amount negative">${fmt(billsRemaining)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Available This Month</div>
              <div className={`stat-amount ${availableThisMonth < 0 ? "negative" : "neutral"}`}>${fmt(availableThisMonth)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Savings</div>
              <div className="stat-amount" style={{ color: "#38BDF8" }}>${fmt(savingsBalance)}</div>
              {projectedSavings > savingsBalance && (
                <div style={{ fontSize: "11px", color: "#8B8FA8", marginTop: "4px", fontFamily: "'Inter', sans-serif" }}>
                  → ${fmt(projectedSavings)} in 6 mo
                </div>
              )}
            </div>
          </div>

          <div className="dashboard-grid">
            <div className="dashboard-left">
              {/* Pay-period view tabs: Next 6 (detailed) vs 6-Month Outlook (condensed, grouped by month) */}
              <div style={{ display: "flex", gap: "4px", background: "rgba(255,255,255,0.04)", borderRadius: "8px", padding: "4px", width: "fit-content" }}>
                {[["next6", "Next 6"], ["outlook", "6-Month Outlook"]].map(([key, label]) => (
                  <button key={key} type="button" onClick={() => setPeriodView(key)}
                    style={{ padding: "7px 14px", fontSize: "12px", fontWeight: "600", fontFamily: "'Inter', sans-serif", border: "none", borderRadius: "6px", cursor: "pointer", background: periodView === key ? "#6C63FF" : "transparent", color: periodView === key ? "#fff" : "#8B8FA8" }}>
                    {label}
                  </button>
                ))}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {rows.map((item, i) => {
                  if (periodView === "next6" && i >= 6) return null;
                  const isExpanded = expandedPeriods.has(i);
                  const outlook = periodView === "outlook";
                  const monthOf = (ds) => new Date(ds + "T12:00:00").toLocaleString("en-US", { month: "long", year: "numeric" });
                  const showMonthHeader = outlook && (i === 0 || monthOf(item.period.start_date) !== monthOf(rows[i - 1].period.start_date));
                  return (
                  <Fragment key={i}>
                  {showMonthHeader && (
                    <div style={{ fontSize: "11px", fontWeight: "700", color: "#6C63FF", letterSpacing: "0.12em", textTransform: "uppercase", marginTop: i === 0 ? "0" : "6px" }}>
                      {monthOf(item.period.start_date)}
                    </div>
                  )}
                  <div className="panel" style={{ borderLeft: item.isCurrent ? "3px solid #6C63FF" : "3px solid transparent" }}>
                    {/* Card header */}
                    <div
                      onClick={() => setExpandedPeriods(prev => { const n = new Set(prev); n.has(i) ? n.delete(i) : n.add(i); return n; })}
                      style={{ display: "flex", flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", cursor: "pointer", marginBottom: isExpanded ? "16px" : "0" }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: "14px", fontWeight: "600", color: "#F0F6FC", display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                          <span style={{ whiteSpace: "nowrap" }}>{fmtDate(item.period.start_date)} — {fmtDate(item.period.end_date)}</span>
                          {item.isCurrent && (
                            <span style={{ fontSize: "9px", background: "#6C63FF", color: "#fff", padding: "2px 8px", borderRadius: "4px", letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: "700" }}>Current</span>
                          )}
                        </div>
                        {item.incomeItems.length > 0 && (
                          <div style={{ fontSize: "11px", color: "#8B8FA8", marginTop: "3px" }}>
                            {item.incomeItems.map((inc, j) => (
                              <span key={j}>
                                {inc.name}{inc.actualPayDate ? ` (${fmtDate(inc.actualPayDate)})` : ""}
                                {j < item.incomeItems.length - 1 ? " · " : ""}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      {isMobile ? (
                        /* Narrow screens: stack End Balance over Savings on the
                           right so the number column is only one value wide,
                           leaving the date its own room. */
                        <div style={{ display: "flex", alignItems: "flex-start", gap: "8px", flexShrink: 0 }}>
                          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "8px" }}>
                            <div style={{ textAlign: "right" }}>
                              <div style={{ fontSize: "9px", color: "#8B8FA8", letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: "600", marginBottom: "2px" }}>End Balance</div>
                              <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "19px", fontWeight: "500", color: item.endBalance < 0 ? "#F87171" : "#4ADE80", whiteSpace: "nowrap" }}>
                                {item.endBalance < 0 ? "-" : ""}${fmt(Math.abs(item.endBalance))}
                              </div>
                            </div>
                            {hasSavings && (
                              <div style={{ textAlign: "right" }}>
                                <div style={{ fontSize: "9px", color: "#38BDF8", letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: "600", marginBottom: "2px" }}>Savings</div>
                                <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "15px", fontWeight: "500", color: "#38BDF8", whiteSpace: "nowrap" }}>
                                  ${fmt(item.savingsEnd ?? 0)}
                                  {item.savingsAdded > 0 && <span style={{ fontSize: "10px", color: "#8B8FA8" }}> +${fmt(item.savingsAdded)}</span>}
                                </div>
                              </div>
                            )}
                          </div>
                          <span style={{ fontSize: "12px", color: "#6E7681", marginTop: "2px" }}>{isExpanded ? "▲" : "▼"}</span>
                        </div>
                      ) : (
                      <div style={{ display: "flex", alignItems: "flex-start", gap: "14px" }}>
                        {outlook && !isExpanded && (
                          <div style={{ textAlign: "right", display: "flex", flexDirection: "column", gap: "2px" }}>
                            <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "12px", color: "#4ADE80" }}>+${fmt(item.pendingIncome)}</div>
                            <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "12px", color: "#F87171" }}>-${fmt(item.billsDeducted)}</div>
                          </div>
                        )}
                        {hasSavings && (
                          <div style={{ textAlign: "right" }}>
                            <div style={{ fontSize: "9px", color: "#38BDF8", letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: "600", marginBottom: "3px" }}>Savings</div>
                            <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "22px", fontWeight: "500", color: "#38BDF8", whiteSpace: "nowrap" }}>
                              ${fmt(item.savingsEnd ?? 0)}
                            </div>
                            {item.savingsAdded > 0 && (
                              <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "11px", color: "#8B8FA8", marginTop: "2px" }}>+${fmt(item.savingsAdded)}</div>
                            )}
                          </div>
                        )}
                        <div style={{ textAlign: "right" }}>
                          <div style={{ fontSize: "9px", color: "#8B8FA8", letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: "600", marginBottom: "3px" }}>End Balance</div>
                          <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "22px", fontWeight: "500", color: item.endBalance < 0 ? "#F87171" : "#4ADE80", whiteSpace: "nowrap" }}>
                            {item.endBalance < 0 ? "-" : ""}${fmt(Math.abs(item.endBalance))}
                          </div>
                        </div>
                        <span style={{ fontSize: "12px", color: "#6E7681" }}>{isExpanded ? "▲" : "▼"}</span>
                      </div>
                      )}
                    </div>

                    {isExpanded && (
                    <>
                    {/* Start | Income | Bills */}
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(104px, 1fr))", gap: "8px" }}>
                      <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: "8px", padding: "10px 12px" }}>
                        <div style={{ fontSize: "9px", color: "#8B8FA8", letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: "600", marginBottom: "4px" }}>Start</div>
                        <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "14px", color: "#8B8FA8" }}>${fmt(item.startBalance)}</div>
                      </div>
                      <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: "8px", padding: "10px 12px" }}>
                        <div style={{ fontSize: "9px", color: "#8B8FA8", letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: "600", marginBottom: "4px" }}>
                          {item.isCurrent ? "Pending Income" : "Income"}
                        </div>
                        <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "14px", color: "#4ADE80" }}>+${fmt(item.pendingIncome)}</div>
                      </div>
                      <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: "8px", padding: "10px 12px" }}>
                        <div style={{ fontSize: "9px", color: "#8B8FA8", letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: "600", marginBottom: "4px" }}>Bills Out</div>
                        <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "14px", color: item.billsDeducted > 0 ? "#F87171" : "#8B8FA8" }}>{item.billsDeducted > 0 ? `-$${fmt(item.billsDeducted)}` : "—"}</div>
                      </div>
                      {item.variableSpending > 0 && (
                        <div
                          onClick={(e) => { e.stopPropagation(); setShowSpendingPlan(true); }}
                          title="Edit everyday spending"
                          style={{ background: "rgba(56,189,248,0.06)", border: "1px solid rgba(56,189,248,0.18)", borderRadius: "8px", padding: "10px 12px", cursor: "pointer" }}
                        >
                          <div style={{ fontSize: "9px", color: "#38BDF8", letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: "600", marginBottom: "4px" }}>Spending</div>
                          <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "14px", color: "#38BDF8" }}>-${fmt(item.variableSpending)}</div>
                        </div>
                      )}
                    </div>

                    {/* The old "Move to" distribution panel was removed: transfers
                        are now interactive line items in the Transfers section below
                        (mark Transferred, edit the amount), and bills live in the
                        Bills section — so the aggregated funding panel was redundant. */}

                    {/* Income list */}
                    {item.incomeItems.length > 0 && (
                      <div style={{ marginTop: "12px", borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: "12px" }}>
                        <div style={{ fontSize: "9px", color: "#8B8FA8", letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: "600", marginBottom: "8px" }}>Income</div>
                        {item.incomeItems.map((inc, j) => {
                          const periodKey = item.period.start_date;
                          const epKey = `${inc.id}-${periodKey}`;
                          const isEarlyReceived = earlyPayments.has(epKey);
                          const isFuture = inc.actualPayDate && new Date(inc.actualPayDate + "T12:00:00") > new Date();
                          const isLast = j === item.incomeItems.length - 1;
                          const curAmount = getIncomeAmount(inc, periodKey);
                          const isAdjusted = incomeOverrides[epKey] != null;
                          const amtColor = isEarlyReceived ? "#4ADE80" : isAdjusted ? "#FBBF24" : "#8B8FA8";
                          return (
                            <div key={inc.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: isLast ? "none" : "1px solid rgba(255,255,255,0.04)" }}>
                              <div>
                                <div style={{ fontSize: "13px", color: isEarlyReceived ? "#4ADE80" : "#F0F6FC", fontWeight: "500" }}>
                                  {isEarlyReceived ? "✓ " : ""}{inc.name}
                                  {isAdjusted && <span style={{ fontSize: "9px", background: "rgba(251,191,36,0.15)", color: "#FBBF24", border: "1px solid rgba(251,191,36,0.3)", borderRadius: "4px", padding: "1px 6px", marginLeft: "7px", fontWeight: "600", letterSpacing: "0.06em", textTransform: "uppercase" }}>Adjusted</span>}
                                </div>
                                <div style={{ fontSize: "11px", color: "#8B8FA8", marginTop: "2px" }}>
                                  {inc.actualPayDate ? fmtDate(inc.actualPayDate) : ""}
                                  {isEarlyReceived ? " · Received early" : ""}
                                  {isAdjusted && (
                                    <>
                                      {" · "}Planned ${fmt(inc.fixed_amount || 0)}{" · "}
                                      <button onClick={() => clearIncomePeriodAmount(inc.id, periodKey)} style={{ background: "none", border: "none", color: "#8B8FA8", cursor: "pointer", fontSize: "11px", fontFamily: "'Inter', sans-serif", padding: 0, textDecoration: "underline" }}>revert</button>
                                    </>
                                  )}
                                </div>
                              </div>
                              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                {quickEditIncomeId === epKey ? (
                                  <input
                                    type="number"
                                    value={quickEditIncomeAmount}
                                    onChange={(e) => setQuickEditIncomeAmount(e.target.value)}
                                    onBlur={() => saveIncomePeriodAmount(inc.id, periodKey, quickEditIncomeAmount)}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") saveIncomePeriodAmount(inc.id, periodKey, quickEditIncomeAmount);
                                      if (e.key === "Escape") setQuickEditIncomeId(null);
                                    }}
                                    autoFocus
                                    onFocus={(e) => e.target.select()}
                                    style={{ background: "#2D2B45", border: "1px solid #6C63FF", color: "#F0F6FC", padding: "3px 6px", borderRadius: "5px", fontSize: "13px", fontFamily: "'DM Mono', monospace", width: "90px", textAlign: "right" }}
                                  />
                                ) : (
                                  <span
                                    onClick={() => { setQuickEditIncomeId(epKey); setQuickEditIncomeAmount(curAmount); }}
                                    title="Click to set this paycheck's amount for this pay period"
                                    style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: amtColor, cursor: "pointer" }}
                                  >
                                    +${fmt(curAmount)}
                                  </span>
                                )}
                                {isEarlyReceived ? (
                                  <button onClick={() => unmarkIncomeReceived(inc.id, periodKey)} style={{ background: "none", border: "none", color: "#8B8FA8", cursor: "pointer", fontSize: "10px", fontFamily: "'Inter', sans-serif", padding: 0, textDecoration: "underline" }}>Undo</button>
                                ) : isFuture ? (
                                  <button onClick={() => markIncomeReceived(inc.id, periodKey)} style={{ background: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.3)", color: "#4ADE80", padding: "3px 10px", borderRadius: "5px", cursor: "pointer", fontSize: "11px", fontFamily: "'Inter', sans-serif", fontWeight: "500" }}>Got Paid</button>
                                ) : null}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Transfers — money that stays yours (food, gas, savings
                        moved to your own accounts). Shown under Income, before bills. */}
                    {(() => {
                      const periodKey = item.period.start_date;
                      const transferItems = item.bills.filter((b) => b.is_transfer);
                      // "Move to <account>" funding — how much to move into each
                      // dedicated bills account to cover this period's bills. Same
                      // figure the End Balance nets, so they never disagree.
                      const fundingGroups = Object.entries(item.fundingByAcct || {})
                        .map(([acctId, needed]) => {
                          const acct = accounts.find((a) => a.id === acctId);
                          return { acctId, name: acct?.name || "Bills account", needed };
                        })
                        .filter((g) => g.needed > 0.009)
                        .sort((a, b) => b.needed - a.needed);
                      if (transferItems.length === 0 && fundingGroups.length === 0) return null;
                      // Transfers behave exactly like bills — same payment record,
                      // same editable amount, same skip — just worded "Transferred".
                      const skippedT = transferItems.filter((b) => skippedBillPeriods.has(`${b.id}-${periodKey}`));
                      const activeT = transferItems.filter((b) => !skippedBillPeriods.has(`${b.id}-${periodKey}`));
                      const isDone = (b) => {
                        const rec = getBillPaymentRecord(b.id, periodKey);
                        return !!rec && (rec.is_paid || (rec.paid_amount || 0) >= (b.amount || 0));
                      };
                      const pending = activeT.filter((b) => !isDone(b));
                      const done = activeT.filter((b) => isDone(b));
                      const transferTotal = activeT.reduce((s, b) => s + getBillPeriodCost(b, periodKey), 0);
                      const fundingTotal = fundingGroups.reduce((s, g) => s + g.needed, 0);
                      const hasTransferRows = pending.length > 0 || done.length > 0 || skippedT.length > 0;
                      return (
                        <div style={{ marginTop: "12px", borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: "12px" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                            <span style={{ fontSize: "9px", color: "#38BDF8", letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: "600" }}>Transfers</span>
                            <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "11px", color: "#5C6080" }}>${fmt(transferTotal + fundingTotal)}</span>
                          </div>
                          {pending.map((b, j) => {
                            const dest = b.transfer_to_account_id ? accounts.find((a) => a.id === b.transfer_to_account_id) : null;
                            const moved = getBillPaidAmount(b.id, periodKey);
                            const planned = b.amount || 0;
                            const remaining = planned - moved;
                            const isPartial = moved > 0;
                            const isLast = j === pending.length - 1 && done.length === 0;
                            return (
                              <div key={b.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: isLast ? "none" : "1px solid rgba(255,255,255,0.04)" }}>
                                <div>
                                  <div style={{ fontSize: "13px", color: "#F0F6FC", fontWeight: "500" }}>
                                    {b.name}
                                    {isPartial && <span style={{ fontSize: "9px", background: "rgba(251,191,36,0.15)", color: "#FBBF24", border: "1px solid rgba(251,191,36,0.3)", borderRadius: "4px", padding: "1px 6px", marginLeft: "7px", fontWeight: "600", letterSpacing: "0.06em", textTransform: "uppercase" }}>Partial</span>}
                                  </div>
                                  <div style={{ fontSize: "11px", color: "#8B8FA8", marginTop: "2px" }}>
                                    {isPartial ? `$${fmt(moved)} moved · $${fmt(remaining)} left` : (dest ? `→ ${dest.name}` : "Stays with you")}
                                  </div>
                                </div>
                                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                                  {quickEditBillAmountId === b.id ? (
                                    <input
                                      type="number"
                                      value={quickEditBillAmountVal}
                                      onChange={(e) => setQuickEditBillAmountVal(e.target.value)}
                                      onBlur={() => saveBillAmount(b.id, quickEditBillAmountVal)}
                                      onKeyDown={(e) => { if (e.key === "Enter") saveBillAmount(b.id, quickEditBillAmountVal); if (e.key === "Escape") setQuickEditBillAmountId(null); }}
                                      autoFocus
                                      onFocus={(e) => e.target.select()}
                                      style={{ background: "#2D2B45", border: "1px solid #38BDF8", color: "#F0F6FC", padding: "3px 6px", borderRadius: "5px", fontSize: "13px", fontFamily: "'DM Mono', monospace", width: "80px", textAlign: "right" }}
                                    />
                                  ) : (
                                    <span
                                      onClick={() => { setQuickEditBillAmountId(b.id); setQuickEditBillAmountVal(b.amount); }}
                                      title="Click to edit the planned amount"
                                      style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: isPartial ? "#FBBF24" : "#38BDF8", cursor: "pointer" }}
                                    >
                                      ${fmt(isPartial ? remaining : planned)}
                                    </span>
                                  )}
                                  {pendingPaidBill?._key === `${b.id}-${periodKey}` ? (
                                    <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                                      <input type="text" inputMode="decimal" value={pendingPaidAmount} onChange={(e) => setPendingPaidAmount(e.target.value)} autoFocus placeholder="Amt moved" style={{ width: "90px", background: "#13111F", border: "1px solid rgba(56,189,248,0.4)", borderRadius: "5px", color: "#F0F6FC", padding: "3px 6px", fontSize: "11px", fontFamily: "'DM Mono', monospace", outline: "none" }} />
                                      <button onClick={() => { markBillPaid(pendingPaidBill, pendingPaidAmount, periodKey); setPendingPaidBill(null); }} style={{ background: "rgba(56,189,248,0.15)", border: "1px solid rgba(56,189,248,0.4)", color: "#38BDF8", padding: "3px 8px", borderRadius: "5px", cursor: "pointer", fontSize: "11px", fontFamily: "'Inter', sans-serif", fontWeight: "600" }}>✓</button>
                                      <button onClick={() => setPendingPaidBill(null)} style={{ background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.3)", color: "#F87171", padding: "3px 8px", borderRadius: "5px", cursor: "pointer", fontSize: "11px", fontFamily: "'Inter', sans-serif" }}>✕</button>
                                    </div>
                                  ) : (
                                    <div style={{ display: "flex", gap: "4px" }}>
                                      <button onClick={() => markBillPaid(b, b.amount, periodKey)} style={{ background: "rgba(56,189,248,0.1)", border: "1px solid rgba(56,189,248,0.3)", color: "#38BDF8", padding: "3px 10px", borderRadius: "5px", cursor: "pointer", fontSize: "11px", fontFamily: "'Inter', sans-serif", fontWeight: "500" }}>Transferred</button>
                                      <button onClick={() => { setPendingPaidBill({ ...b, _key: `${b.id}-${periodKey}` }); setPendingPaidAmount(""); }} style={{ background: "rgba(251,191,36,0.08)", border: "1px solid rgba(251,191,36,0.3)", color: "#FBBF24", padding: "3px 10px", borderRadius: "5px", cursor: "pointer", fontSize: "11px", fontFamily: "'Inter', sans-serif" }}>{isPartial ? "More" : "Partial"}</button>
                                      <button onClick={() => skipBill(b.id, periodKey)} title="Skip this transfer this period — leave the money in your spending account" style={{ background: "rgba(248,113,113,0.06)", border: "1px solid rgba(248,113,113,0.25)", color: "#F87171", padding: "3px 7px", borderRadius: "5px", cursor: "pointer", fontSize: "11px", fontFamily: "'Inter', sans-serif", lineHeight: 1 }}>✕</button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                          {done.map((b, j) => {
                            const dest = b.transfer_to_account_id ? accounts.find((a) => a.id === b.transfer_to_account_id) : null;
                            return (
                              <div key={b.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: j < done.length - 1 ? "1px solid rgba(255,255,255,0.03)" : "none", opacity: 0.5 }}>
                                <div>
                                  <div style={{ fontSize: "13px", color: "#8B8FA8", fontWeight: "500", textDecoration: "line-through" }}>{b.name}</div>
                                  <div style={{ fontSize: "11px", color: "#5C6080", marginTop: "2px" }}>Transferred{dest ? ` → ${dest.name}` : ""}</div>
                                </div>
                                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                  <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: "#5C6080", textDecoration: "line-through" }}>${fmt(getBillPaidAmount(b.id, periodKey) || getBillPeriodCost(b, periodKey))}</span>
                                  <button onClick={() => markBillUnpaid(b, periodKey)} style={{ background: "none", border: "1px solid rgba(248,113,113,0.3)", color: "#F87171", padding: "2px 8px", borderRadius: "5px", cursor: "pointer", fontSize: "10px", fontFamily: "'Inter', sans-serif" }}>Undo</button>
                                </div>
                              </div>
                            );
                          })}
                          {skippedT.map((b, j) => {
                            const dest = b.transfer_to_account_id ? accounts.find((a) => a.id === b.transfer_to_account_id) : null;
                            return (
                              <div key={b.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: j < skippedT.length - 1 ? "1px solid rgba(255,255,255,0.03)" : "none", opacity: 0.45 }}>
                                <div>
                                  <div style={{ fontSize: "13px", color: "#8B8FA8", fontWeight: "500" }}>{b.name}</div>
                                  <div style={{ fontSize: "11px", color: "#5C6080", marginTop: "2px" }}>Skipped{dest ? ` → ${dest.name}` : ""} · stayed in spending</div>
                                </div>
                                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                  <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: "#5C6080" }}>${fmt(b.amount || 0)}</span>
                                  <button onClick={() => restoreBill(b.id, periodKey)} style={{ background: "none", border: "1px solid rgba(108,99,255,0.35)", color: "#6C63FF", padding: "2px 8px", borderRadius: "5px", cursor: "pointer", fontSize: "10px", fontFamily: "'Inter', sans-serif" }}>Restore</button>
                                </div>
                              </div>
                            );
                          })}
                          {fundingGroups.length > 0 && (
                            <div style={{ marginTop: hasTransferRows ? "6px" : "0", paddingTop: hasTransferRows ? "8px" : "0", borderTop: hasTransferRows ? "1px dashed rgba(255,255,255,0.07)" : "none" }}>
                              <div style={{ fontSize: "10px", color: "#8B8FA8", marginBottom: "2px" }}>Move to cover this period's bills</div>
                              {fundingGroups.map((g, j) => {
                                // Interactive on the current period AND the next one
                                // (so you can pre-fund before it starts). Each reads
                                // and writes its own period's transfers map.
                                const active = item.isCurrent || item.isNext;
                                const movedMap = item.isCurrent ? transfers : (item.isNext ? nextTransfers : {});
                                const moved = active ? Math.min(movedMap[g.acctId] || 0, g.needed) : 0;
                                const remaining = Math.max(0, g.needed - moved);
                                const isPartial = moved > 0;
                                const done = active && remaining < 0.01;
                                const isLast = j === fundingGroups.length - 1;
                                // The same account funds both the current and next
                                // period cards, so scope the inline-edit key by period.
                                const fpKey = `${periodKey}-${g.acctId}`;
                                const doMark = (amt) => item.isCurrent ? markMoveDone(g.acctId, amt, periodKey) : markMoveDoneNext(g.acctId, amt, periodKey);
                                const doUnmark = () => item.isCurrent ? unmarkMoveDone(g.acctId, periodKey) : unmarkMoveDoneNext(g.acctId, periodKey);
                                if (done) {
                                  return (
                                    <div key={g.acctId} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: isLast ? "none" : "1px solid rgba(255,255,255,0.03)", opacity: 0.5 }}>
                                      <div>
                                        <div style={{ fontSize: "13px", color: "#8B8FA8", fontWeight: "500", textDecoration: "line-through" }}>{g.name}</div>
                                        <div style={{ fontSize: "11px", color: "#5C6080", marginTop: "2px" }}>Transferred → {g.name}</div>
                                      </div>
                                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                        <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: "#5C6080", textDecoration: "line-through" }}>${fmt(moved)}</span>
                                        <button onClick={doUnmark} style={{ background: "none", border: "1px solid rgba(248,113,113,0.3)", color: "#F87171", padding: "2px 8px", borderRadius: "5px", cursor: "pointer", fontSize: "10px", fontFamily: "'Inter', sans-serif" }}>Undo</button>
                                      </div>
                                    </div>
                                  );
                                }
                                return (
                                  <div key={g.acctId} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: isLast ? "none" : "1px solid rgba(255,255,255,0.04)" }}>
                                    <div>
                                      <div style={{ fontSize: "13px", color: "#F0F6FC", fontWeight: "500" }}>
                                        {g.name}
                                        {isPartial && <span style={{ fontSize: "9px", background: "rgba(251,191,36,0.15)", color: "#FBBF24", border: "1px solid rgba(251,191,36,0.3)", borderRadius: "4px", padding: "1px 6px", marginLeft: "7px", fontWeight: "600", letterSpacing: "0.06em", textTransform: "uppercase" }}>Partial</span>}
                                      </div>
                                      <div style={{ fontSize: "11px", color: "#8B8FA8", marginTop: "2px" }}>
                                        {isPartial ? `$${fmt(moved)} moved · $${fmt(remaining)} left` : `→ ${g.name}`}
                                      </div>
                                    </div>
                                    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                                      {fundingPartial === fpKey ? (
                                        <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                                          <input type="text" inputMode="decimal" value={fundingPartialVal} onChange={(e) => setFundingPartialVal(e.target.value)} autoFocus placeholder="Amt moved" onKeyDown={(e) => { if (e.key === "Enter") { const add = parseFloat(fundingPartialVal) || 0; if (add > 0) doMark(Math.min(g.needed, moved + add)); setFundingPartial(null); setFundingPartialVal(""); } if (e.key === "Escape") { setFundingPartial(null); setFundingPartialVal(""); } }} style={{ width: "90px", background: "#13111F", border: "1px solid rgba(56,189,248,0.4)", borderRadius: "5px", color: "#F0F6FC", padding: "3px 6px", fontSize: "11px", fontFamily: "'DM Mono', monospace", outline: "none" }} />
                                          <button onClick={() => { const add = parseFloat(fundingPartialVal) || 0; if (add > 0) doMark(Math.min(g.needed, moved + add)); setFundingPartial(null); setFundingPartialVal(""); }} style={{ background: "rgba(56,189,248,0.15)", border: "1px solid rgba(56,189,248,0.4)", color: "#38BDF8", padding: "3px 8px", borderRadius: "5px", cursor: "pointer", fontSize: "11px", fontFamily: "'Inter', sans-serif", fontWeight: "600" }}>✓</button>
                                          <button onClick={() => { setFundingPartial(null); setFundingPartialVal(""); }} style={{ background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.3)", color: "#F87171", padding: "3px 8px", borderRadius: "5px", cursor: "pointer", fontSize: "11px", fontFamily: "'Inter', sans-serif" }}>✕</button>
                                        </div>
                                      ) : (
                                        <>
                                          <span onClick={() => { if (active) { setFundingPartial(fpKey); setFundingPartialVal(""); } }} title={active ? "Click to enter the amount you moved" : undefined} style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: isPartial ? "#FBBF24" : "#38BDF8", cursor: active ? "pointer" : "default" }}>${fmt(active ? remaining : g.needed)}</span>
                                          {active && (
                                            <div style={{ display: "flex", gap: "4px" }}>
                                              <button onClick={() => doMark(g.needed)} style={{ background: "rgba(56,189,248,0.1)", border: "1px solid rgba(56,189,248,0.3)", color: "#38BDF8", padding: "3px 10px", borderRadius: "5px", cursor: "pointer", fontSize: "11px", fontFamily: "'Inter', sans-serif", fontWeight: "500" }}>Transferred</button>
                                              <button onClick={() => { setFundingPartial(fpKey); setFundingPartialVal(""); }} style={{ background: "rgba(251,191,36,0.08)", border: "1px solid rgba(251,191,36,0.3)", color: "#FBBF24", padding: "3px 10px", borderRadius: "5px", cursor: "pointer", fontSize: "11px", fontFamily: "'Inter', sans-serif" }}>{isPartial ? "More" : "Partial"}</button>
                                            </div>
                                          )}
                                        </>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Carry-over bills from previous period */}
                    {item.isCurrent && carryOverBills.length > 0 && (
                      <div style={{ marginTop: "12px", borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: "12px" }}>
                        <div style={{ fontSize: "9px", color: "#FBBF24", letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: "600", marginBottom: "8px" }}>
                          ⚠ Carried Over
                        </div>
                        {carryOverBills.map((bill, j) => (
                          <div key={bill.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: j < carryOverBills.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none" }}>
                            <div>
                              <div style={{ fontSize: "13px", color: "#FBBF24", fontWeight: "500" }}>{bill.name}</div>
                              <div style={{ fontSize: "11px", color: "#8B8FA8", marginTop: "2px" }}>Not cleared from last period</div>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                              <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: "#FBBF24" }}>${fmt(bill.amount)}</span>
                              <button
                                onClick={() => markBillPaid(bill, bill.amount, prevPeriod.start_date)}
                                style={{ background: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.3)", color: "#4ADE80", padding: "3px 10px", borderRadius: "5px", cursor: "pointer", fontSize: "11px", fontFamily: "'Inter', sans-serif", fontWeight: "500" }}
                              >
                                Paid
                              </button>
                              <button
                                onClick={() => skipBill(bill.id, prevPeriod.start_date)}
                                style={{ background: "rgba(248,113,113,0.06)", border: "1px solid rgba(248,113,113,0.25)", color: "#F87171", padding: "3px 7px", borderRadius: "5px", cursor: "pointer", fontSize: "11px", fontFamily: "'Inter', sans-serif", lineHeight: 1 }}
                              >
                                ✕
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Bill list */}
                    {item.bills.length > 0 && (() => {
                      const pStart = new Date(item.period.start_date + "T00:00:00");
                      const pEnd = new Date(item.period.end_date + "T23:59:59");
                      const periodKey = item.period.start_date;

                      // Transfers (money that stays yours) render in their own
                      // section above; keep them out of the Bills list.
                      const nonTransferBills = item.bills.filter(b => !b.is_transfer);
                      const skippedBills = nonTransferBills.filter(b => skippedBillPeriods.has(`${b.id}-${periodKey}`));
                      const activeBills = nonTransferBills.filter(b => !skippedBillPeriods.has(`${b.id}-${periodKey}`));
                      // A bill only belongs in the struck-through "Paid" section when it's
                      // FULLY paid. A partial payment still owes its remainder (which counts
                      // in the BILLS total), so it stays in the unpaid list where it renders
                      // as "Partial · $X paid · $Y remaining" — otherwise its leftover is
                      // invisible but still inflates BILLS.
                      const isFullyPaid = (b) => {
                        const rec = getBillPaymentRecord(b.id, periodKey);
                        return !!rec && (rec.is_paid || (rec.paid_amount || 0) >= (b.amount || 0));
                      };
                      const unpaidBills = activeBills.filter(b => !isFullyPaid(b));
                      const paidBills = activeBills.filter(b => isFullyPaid(b));

                      if (activeBills.length === 0 && skippedBills.length === 0) return null;
                      const billsTotal = activeBills.reduce((s, b) => s + getBillPeriodCost(b, periodKey), 0);
                      return (
                      <div style={{ marginTop: "12px", borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: "12px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                          <span style={{ fontSize: "9px", color: "#F87171", letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: "600" }}>Bills</span>
                          <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "11px", color: "#5C6080" }}>${fmt(billsTotal)}</span>
                        </div>
                        {unpaidBills.map((bill, j) => {
                          const paidThisPeriod = isBillPaidInPeriod(bill.id, periodKey);
                          const effectivePaidAmount = getBillPaidAmount(bill.id, periodKey);
                          const remaining = (bill.amount || 0) - effectivePaidAmount;
                          const isPartial = effectivePaidAmount > 0;
                          const isLast = j === unpaidBills.length - 1 && paidBills.length === 0 && skippedBills.length === 0;
                          return (
                          <div key={bill.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: isLast ? "none" : "1px solid rgba(255,255,255,0.04)" }}>
                            <div>
                              <div style={{ fontSize: "13px", color: "#F0F6FC", fontWeight: "500" }}>
                                {bill.name}
                                {isPartial && <span style={{ fontSize: "9px", background: "rgba(251,191,36,0.15)", color: "#FBBF24", border: "1px solid rgba(251,191,36,0.3)", borderRadius: "4px", padding: "1px 6px", marginLeft: "7px", fontWeight: "600", letterSpacing: "0.06em", textTransform: "uppercase" }}>Partial</span>}
                              </div>
                              <div style={{ fontSize: "11px", color: "#8B8FA8", marginTop: "2px" }}>
                                {isPartial ? `$${fmt(effectivePaidAmount)} paid · $${fmt(remaining)} remaining` : (bill.frequency || "monthly") === "payday" ? "Each pay period" : (bill.frequency || "monthly") === "biweekly" ? "Biweekly" : `Due the ${bill.due_day}${getSuffix(bill.due_day)}`}
                              </div>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                              {quickEditBillAmountId === bill.id ? (
                                <input
                                  type="number"
                                  value={quickEditBillAmountVal}
                                  onChange={(e) => setQuickEditBillAmountVal(e.target.value)}
                                  onBlur={() => saveBillAmount(bill.id, quickEditBillAmountVal)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") saveBillAmount(bill.id, quickEditBillAmountVal);
                                    if (e.key === "Escape") setQuickEditBillAmountId(null);
                                  }}
                                  autoFocus
                                  onFocus={(e) => e.target.select()}
                                  style={{ background: "#2D2B45", border: "1px solid #6C63FF", color: "#F0F6FC", padding: "3px 6px", borderRadius: "5px", fontSize: "13px", fontFamily: "'DM Mono', monospace", width: "80px", textAlign: "right" }}
                                />
                              ) : (
                                <span
                                  onClick={() => { setQuickEditBillAmountId(bill.id); setQuickEditBillAmountVal(bill.amount); }}
                                  title="Click to edit amount"
                                  style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: isPartial ? "#FBBF24" : "#8B8FA8", cursor: "pointer" }}
                                >
                                  ${fmt(isPartial ? remaining : bill.amount)}
                                </span>
                              )}
                              {pendingPaidBill?._key === `${bill.id}-${periodKey}` ? (
                                <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                                  <input type="text" inputMode="decimal" value={pendingPaidAmount} onChange={(e) => setPendingPaidAmount(e.target.value)} autoFocus placeholder="Amt paid" style={{ width: "90px", background: "#13111F", border: "1px solid rgba(108,99,255,0.4)", borderRadius: "5px", color: "#F0F6FC", padding: "3px 6px", fontSize: "11px", fontFamily: "'DM Mono', monospace", outline: "none" }} />
                                  <button onClick={() => { markBillPaid(pendingPaidBill, pendingPaidAmount, periodKey); setPendingPaidBill(null); }} style={{ background: "rgba(74,222,128,0.15)", border: "1px solid rgba(74,222,128,0.4)", color: "#4ADE80", padding: "3px 8px", borderRadius: "5px", cursor: "pointer", fontSize: "11px", fontFamily: "'Inter', sans-serif", fontWeight: "600" }}>✓</button>
                                  <button onClick={() => setPendingPaidBill(null)} style={{ background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.3)", color: "#F87171", padding: "3px 8px", borderRadius: "5px", cursor: "pointer", fontSize: "11px", fontFamily: "'Inter', sans-serif" }}>✕</button>
                                </div>
                              ) : (
                                <div style={{ display: "flex", gap: "4px" }}>
                                  <button onClick={() => markBillPaid(bill, bill.amount, periodKey)} style={{ background: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.3)", color: "#4ADE80", padding: "3px 10px", borderRadius: "5px", cursor: "pointer", fontSize: "11px", fontFamily: "'Inter', sans-serif", fontWeight: "500" }}>Paid</button>
                                  <button onClick={() => { setPendingPaidBill({ ...bill, _key: `${bill.id}-${periodKey}` }); setPendingPaidAmount(""); }} style={{ background: "rgba(251,191,36,0.08)", border: "1px solid rgba(251,191,36,0.3)", color: "#FBBF24", padding: "3px 10px", borderRadius: "5px", cursor: "pointer", fontSize: "11px", fontFamily: "'Inter', sans-serif" }}>{isPartial ? "More" : "Partial"}</button>
                                  <button onClick={() => skipBill(bill.id, periodKey)} style={{ background: "rgba(248,113,113,0.06)", border: "1px solid rgba(248,113,113,0.25)", color: "#F87171", padding: "3px 7px", borderRadius: "5px", cursor: "pointer", fontSize: "11px", fontFamily: "'Inter', sans-serif", lineHeight: 1 }}>✕</button>
                                </div>
                              )}
                            </div>
                          </div>
                          );
                        })}
                        {paidBills.map((bill, j) => (
                          <div key={bill.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: j < paidBills.length - 1 || skippedBills.length > 0 ? "1px solid rgba(255,255,255,0.03)" : "none", opacity: 0.45 }}>
                            <div>
                              <div style={{ fontSize: "13px", color: "#8B8FA8", fontWeight: "500", textDecoration: "line-through" }}>{bill.name}</div>
                              <div style={{ fontSize: "11px", color: "#5C6080", marginTop: "2px" }}>Paid</div>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                              <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: "#5C6080", textDecoration: "line-through" }}>${fmt(getBillPeriodCost(bill, periodKey))}</span>
                              <button onClick={() => markBillUnpaid(bill, periodKey)} style={{ background: "none", border: "1px solid rgba(248,113,113,0.3)", color: "#F87171", padding: "2px 8px", borderRadius: "5px", cursor: "pointer", fontSize: "10px", fontFamily: "'Inter', sans-serif" }}>Undo</button>
                            </div>
                          </div>
                        ))}
                        {skippedBills.map((bill, j) => (
                          <div key={bill.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: j < skippedBills.length - 1 ? "1px solid rgba(255,255,255,0.03)" : "none", opacity: 0.4 }}>
                            <div>
                              <div style={{ fontSize: "13px", color: "#8B8FA8", fontWeight: "500" }}>{bill.name}</div>
                              <div style={{ fontSize: "11px", color: "#5C6080", marginTop: "2px" }}>Skipped</div>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                              <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: "#5C6080" }}>${fmt(bill.amount)}</span>
                              <button onClick={() => restoreBill(bill.id, periodKey)} style={{ background: "none", border: "1px solid rgba(108,99,255,0.35)", color: "#6C63FF", padding: "2px 8px", borderRadius: "5px", cursor: "pointer", fontSize: "10px", fontFamily: "'Inter', sans-serif" }}>Restore</button>
                            </div>
                          </div>
                        ))}
                      </div>
                      );
                    })()}

                    {/* Weekly budget — Spending, Savings, etc. Presented as line
                        items in the period just like bills. */}
                    {item.budgetItems && item.budgetItems.length > 0 && (
                      <div style={{ marginTop: "12px", borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: "12px" }}>
                        <div
                          onClick={() => setShowSpendingPlan(true)}
                          title="Edit your everyday spending"
                          style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px", cursor: "pointer" }}
                        >
                          <span style={{ fontSize: "9px", color: "#38BDF8", letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: "600" }}>Everyday Spending</span>
                          <span style={{ fontSize: "10px", color: "#5C6080" }}>Edit</span>
                        </div>
                        {item.budgetItems.map((b, j) => {
                          const isSav = b.kind === "savings";
                          return (
                          <div key={b.id || j} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: j < item.budgetItems.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none" }}>
                            <div>
                              <div style={{ fontSize: "13px", color: "#F0F6FC", fontWeight: "500", display: "flex", alignItems: "center", gap: "6px" }}>
                                {b.name}
                                {isSav && <span style={{ fontSize: "9px", color: "#34D399", background: "rgba(52,211,153,0.14)", border: "1px solid rgba(52,211,153,0.3)", borderRadius: "5px", padding: "1px 5px", letterSpacing: "0.04em", textTransform: "uppercase", fontWeight: "600" }}>→ savings</span>}
                              </div>
                              <div style={{ fontSize: "11px", color: "#8B8FA8", marginTop: "2px" }}>${fmt(b.weekly)}/week</div>
                            </div>
                            <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: isSav ? "#34D399" : "#38BDF8" }}>-${fmt(b.amount)}</span>
                          </div>
                          );
                        })}
                      </div>
                    )}
                    </>
                    )}
                  </div>
                  </Fragment>
                  );
                })}
              </div>
            </div>
            {renderSidePanel()}
          </div>
        </div>
      );
    }

    if (activeNav === "monthly") {
      // ── Helpers ──────────────────────────────────────────────────────────────
      const billMultiplier = billMult;
      const incMultiplier  = incMult;

      // ── Real (baseline) totals ───────────────────────────────────────────────
      const realMonthlyIncome = income.reduce((s, i) => s + (i.fixed_amount || 0) * incMultiplier(i.frequency), 0);
      // One-time payments aren't monthly-recurring, so they must NOT be counted
      // in a "Monthly Bills" figure (or its ×12 annual). They live in the pay
      // period they fall in, on the dashboard — not this recurring monthly view.
      const recurringBills = bills.filter((b) => (b.frequency || "monthly") !== "one-time");
      const realMonthlyBills  = recurringBills.reduce((s, b) => s + (b.amount || 0) * billMultiplier(b.frequency || "monthly"), 0);

      // ── What-if effective values ─────────────────────────────────────────────
      // Fall back to the real amount when the override has no amount set. An
      // override object can exist with ONLY { enabled } (from toggling the
      // checkbox) — reading ov.amount there gave 0, so re-checking a bill
      // brought it back at $0 instead of its real amount.
      const wiAmt = (b) => {
        const raw = whatIfBills[b.id]?.amount ?? b.amount ?? 0;
        return parseFloat(raw) || 0;
      };
      const wiEnabled = (b) => whatIfBills[b.id]?.enabled ?? true;
      // "removed" = deleted from this scenario entirely (the red ✕), vs the
      // checkbox which just toggles a bill on/off but keeps it visible.
      const wiRemoved = (b) => !!whatIfBills[b.id]?.removed;
      // What-If bills are edited by their MONTHLY amount (not per-check). An
      // override stores the monthly figure directly; hypothetical amounts are
      // monthly too. Default (unedited) is the real amount × its cadence.
      const billMonthly = (b) => {
        if (b._extra) return parseFloat(b.amount) || 0;
        const ov = whatIfBills[b.id]?.amount;
        if (ov !== undefined && ov !== null && String(ov).trim() !== "") return parseFloat(ov) || 0;
        return (b.amount || 0) * billMultiplier(b.frequency || "monthly");
      };
      // The real (baseline) monthly for a bill, for the "changed" highlight.
      const billRealMonthly = (b) => (b.amount || 0) * billMultiplier(b.frequency || "monthly");
      // Same idea for income — edited by its MONTHLY amount.
      const incRealMonthly = (i) => (i.fixed_amount || 0) * incMultiplier(i.frequency);
      const incMonthly = (i) => {
        if (i._extra) return parseFloat(i.amount) || 0;
        const ov = whatIfIncome[i.id]?.amount;
        if (ov !== undefined && ov !== null && String(ov).trim() !== "") return parseFloat(ov) || 0;
        return incRealMonthly(i);
      };
      const wiIncAmt  = (i) => {
        const raw = whatIfIncome[i.id]?.amount ?? i.fixed_amount ?? 0;
        return parseFloat(raw) || 0;
      };
      const wiIncEnabled = (i) => whatIfIncome[i.id]?.enabled ?? true;

      const wiMonthlyIncome = whatIfMode
        ? income.reduce((s, i) => wiIncEnabled(i) ? s + incMonthly(i) : s, 0)
          + whatIfExtraIncome.filter(i => i.enabled !== false).reduce((s, i) => s + (parseFloat(i.amount) || 0), 0)
        : realMonthlyIncome;

      const wiMonthlyBills = whatIfMode
        ? recurringBills.reduce((s, b) => (wiEnabled(b) && !wiRemoved(b)) ? s + billMonthly(b) : s, 0)
          + whatIfExtraBills.filter(b => b.enabled !== false).reduce((s, b) => s + (parseFloat(b.amount) || 0), 0)
        : realMonthlyBills;

      const wiRemaining = wiMonthlyIncome - wiMonthlyBills;
      const wiAnnual    = wiRemaining * 12;

      const realRemaining = realMonthlyIncome - realMonthlyBills;
      const deltaRemaining = wiRemaining - realRemaining;

      // ── Bill groups (uses what-if amounts when active) ───────────────────────
      const allBillsForView = [
        ...bills.filter(b => !(whatIfMode && whatIfBills[b.id]?.removed)).map(b => ({ ...b, _extra: false })),
        ...(whatIfMode ? whatIfExtraBills.map(b => ({ ...b, _extra: true })) : []),
      ];
      const everyPaycheck = allBillsForView.filter(b => (b.frequency || "monthly") === "payday");
      const firstHalf     = allBillsForView.filter(b => (b.frequency || "monthly") === "monthly" && b.due_day >= 1  && b.due_day <= 15);
      const secondHalf    = allBillsForView.filter(b => (b.frequency || "monthly") === "monthly" && b.due_day >= 16 && b.due_day <= 31);
      const noDueDay      = allBillsForView.filter(b => (b.frequency || "monthly") === "monthly" && !b.due_day);

      // ── UI helpers ───────────────────────────────────────────────────────────
      const panelBorder = "1px solid rgba(255,255,255,0.06)";
      const rowBorder   = "1px solid rgba(255,255,255,0.04)";

      // deltaInfo: { amount, goodUp, unit }. The arrow always reflects the real
      // direction of the change (up = ▲); color reflects good/bad (for bills an
      // increase is bad → red ▲, so it never looks like bills "went down").
      const statTile = (label, value, negative, deltaInfo = null) => (
        <div style={{ background: "#1A1826", border: whatIfMode ? "1px solid rgba(251,191,36,0.25)" : panelBorder, borderRadius: "12px", padding: isMobile ? "16px 14px" : "20px 22px", position: "relative", overflow: "hidden", minWidth: 0 }}>
          <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "1px", background: whatIfMode ? "linear-gradient(90deg, rgba(251,191,36,0.8), transparent)" : "linear-gradient(90deg, rgba(0,212,170,0.8), transparent)" }} />
          <div style={{ fontSize: "10px", color: "#8B8FA8", letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: "600", marginBottom: "10px" }}>{label}</div>
          <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "clamp(17px, 4.2vw, 26px)", fontWeight: "500", color: negative ? "#F87171" : "#00D4AA", lineHeight: 1.1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {value < 0 ? "-" : ""}${fmt(Math.abs(value))}
          </div>
          {whatIfMode && deltaInfo && deltaInfo.amount !== 0 && (
            <div style={{ fontSize: "11px", color: (deltaInfo.amount > 0) === deltaInfo.goodUp ? "#4ADE80" : "#F87171", marginTop: "6px", fontFamily: "'DM Mono', monospace" }}>
              {deltaInfo.amount > 0 ? "▲" : "▼"} ${fmt(Math.abs(deltaInfo.amount))}{deltaInfo.unit || "/mo"} vs real
            </div>
          )}
        </div>
      );

      const setBillOverride = (id, field, val) =>
        setWhatIfBills(prev => ({ ...prev, [id]: { ...(prev[id] || {}), [field]: val } }));
      const setIncOverride = (id, field, val) =>
        setWhatIfIncome(prev => ({ ...prev, [id]: { ...(prev[id] || {}), [field]: val } }));

      // Columns (What-If edits by MONTHLY amount, so there's no Per-Check column).
      const billCols = isMobile
        ? (whatIfMode ? "18px 1fr 108px 20px" : "1fr 110px")
        : (whatIfMode ? "24px 1fr 150px 120px 24px" : "1fr 150px 120px");

      const billRow = (b) => {
        const isExtra   = b._extra;
        const enabled   = isExtra ? b.enabled !== false : wiEnabled(b);
        const monthly   = enabled ? billMonthly(b) : 0;
        const changed   = whatIfMode && !isExtra && whatIfBills[b.id]?.amount !== undefined && String(whatIfBills[b.id]?.amount).trim() !== "" && parseFloat(whatIfBills[b.id]?.amount) !== billRealMonthly(b);
        // Default (unedited) input value = the computed monthly, trimmed of trailing zeros.
        const monthlyInputValue = isExtra ? b.amount : (whatIfBills[b.id]?.amount ?? String(+billRealMonthly(b).toFixed(2)));

        return (
          <div key={b.id} style={{ display: "grid", gridTemplateColumns: billCols, gap: "8px", padding: "10px 0", borderBottom: rowBorder, alignItems: "center", opacity: (!whatIfMode || enabled) ? 1 : 0.35, transition: "opacity 0.2s" }}>
            {whatIfMode && (
              <button onClick={() => {
                if (isExtra) {
                  setWhatIfExtraBills(prev => prev.map(x => x.id === b.id ? { ...x, enabled: !x.enabled } : x));
                } else {
                  setBillOverride(b.id, "enabled", !enabled);
                }
              }} style={{ width: "20px", height: "20px", borderRadius: "4px", border: `1px solid ${enabled ? "#6C63FF" : "rgba(255,255,255,0.15)"}`, background: enabled ? "rgba(108,99,255,0.2)" : "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }}>
                {enabled && <span style={{ fontSize: "10px", color: "#6C63FF" }}>✓</span>}
              </button>
            )}
            <div>
              {whatIfMode && editingBillNameId === b.id ? (
                <input
                  type="text"
                  autoFocus
                  value={isExtra ? b.name : (whatIfBills[b.id]?.name ?? b.name)}
                  placeholder="Bill name"
                  onChange={e => { if (isExtra) setWhatIfExtraBills(prev => prev.map(x => x.id === b.id ? { ...x, name: e.target.value } : x)); else setBillOverride(b.id, "name", e.target.value); }}
                  onBlur={() => setEditingBillNameId(null)}
                  onKeyDown={e => { if (e.key === "Enter" || e.key === "Escape") setEditingBillNameId(null); }}
                  style={{ width: "100%", boxSizing: "border-box", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(108,99,255,0.5)", borderRadius: "6px", color: "#F0F6FC", fontFamily: "'Inter', sans-serif", fontSize: "13px", fontWeight: "500", padding: "4px 8px" }}
                />
              ) : (
                <div
                  onClick={() => { if (whatIfMode) setEditingBillNameId(b.id); }}
                  title={whatIfMode ? "Click to rename for this scenario" : undefined}
                  style={{ fontSize: "13px", color: enabled ? "#F0F6FC" : "#8B8FA8", fontWeight: "500", textDecoration: (!whatIfMode || enabled) ? "none" : "line-through", cursor: whatIfMode ? "text" : "default" }}
                >
                  {isExtra ? b.name : (whatIfBills[b.id]?.name ?? b.name)}
                </div>
              )}
              {(b.frequency || "monthly") === "payday"
                ? <div style={{ fontSize: "11px", color: "#8B8FA8", marginTop: "1px" }}>Each pay period</div>
                : b.due_day > 0 && <div style={{ fontSize: "11px", color: "#8B8FA8", marginTop: "1px" }}>Due the {b.due_day}{["st","nd","rd"][((b.due_day % 10) - 1)] || "th"}</div>
              }
            </div>
            {/* Monthly — the single editable amount in What-If */}
            <div style={{ textAlign: "right" }}>
              {whatIfMode ? (
                <input
                  type="number"
                  value={monthlyInputValue}
                  onChange={e => { if (isExtra) setWhatIfExtraBills(prev => prev.map(x => x.id === b.id ? { ...x, amount: e.target.value } : x)); else setBillOverride(b.id, "amount", e.target.value); }}
                  onFocus={e => { setFrozenBillOrder(billOrderRef.current); e.target.style.borderColor = "rgba(251,191,36,0.55)"; e.target.style.background = "rgba(251,191,36,0.1)"; }}
                  onBlur={e => { setFrozenBillOrder(null); e.target.style.borderColor = "transparent"; e.target.style.background = changed ? "rgba(251,191,36,0.08)" : "transparent"; }}
                  onKeyDown={e => { if (e.key === "Enter") e.target.blur(); }}
                  style={{ width: "100%", boxSizing: "border-box", background: changed ? "rgba(251,191,36,0.08)" : "transparent", border: "1px solid transparent", borderRadius: "6px", color: enabled ? "#F0F6FC" : "#4A4F5C", fontFamily: "'DM Mono', monospace", fontSize: isMobile ? "12px" : "13px", padding: "5px 8px", textAlign: "right", transition: "border-color 0.15s, background 0.15s" }}
                />
              ) : (
                <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: enabled ? "#F87171" : "#4A4F5C" }}>{enabled ? `$${fmt(monthly)}` : "—"}</span>
              )}
            </div>
            {!isMobile && <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: "#8B8FA8", textAlign: "right" }}>{enabled ? `$${fmt(monthly * 12)}` : "—"}</div>}
            {whatIfMode && (
              <button
                onClick={() => { if (isExtra) setWhatIfExtraBills(prev => prev.filter(x => x.id !== b.id)); else setBillOverride(b.id, "removed", true); }}
                title="Delete this line from the scenario"
                style={{ background: "none", border: "none", color: "#F87171", cursor: "pointer", fontSize: "13px", padding: 0, lineHeight: 1, justifySelf: "center" }}
              >✕</button>
            )}
          </div>
        );
      };

      const groupPanel = (title, group, multiplier) => {
        const visibleGroup = group.filter(b => !whatIfMode || b._extra || wiEnabled(b));
        const groupMonthly = group.reduce((s, b) => {
          const en = b._extra ? b.enabled !== false : wiEnabled(b);
          if (!en) return s;
          return s + (b._extra ? parseFloat(b.amount) || 0 : wiAmt(b)) * multiplier;
        }, 0);
        if (group.length === 0 && (!whatIfMode || !whatIfExtraBills.some(b => group.includes(b)))) return null;
        if (group.length === 0) return null;
        const cols = isMobile
          ? (whatIfMode ? "18px 1fr 82px 66px 18px" : "1fr 72px 80px")
          : (whatIfMode ? "24px 1fr 110px 110px 110px 24px" : "1fr 100px 110px 110px");
        return (
          <div style={{ background: "#1A1826", border: panelBorder, borderRadius: "12px", padding: isMobile ? "14px" : "20px", marginBottom: "12px" }}>
            <div style={{ display: "grid", gridTemplateColumns: cols, gap: "8px", marginBottom: "8px" }}>
              {whatIfMode && <div />}
              <div style={{ fontSize: "11px", color: "#8B8FA8", letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: "600" }}>{title}</div>
              <div style={{ fontSize: "10px", color: "#8B8FA8", textAlign: "right", letterSpacing: "0.08em", textTransform: "uppercase" }}>Per Check</div>
              <div style={{ fontSize: "10px", color: "#8B8FA8", textAlign: "right", letterSpacing: "0.08em", textTransform: "uppercase" }}>Monthly</div>
              {!isMobile && <div style={{ fontSize: "10px", color: "#8B8FA8", textAlign: "right", letterSpacing: "0.08em", textTransform: "uppercase" }}>Annual</div>}
              {whatIfMode && <div />}
            </div>
            {group.map(b => billRow(b, multiplier))}
            <div style={{ display: "grid", gridTemplateColumns: cols, gap: "8px", paddingTop: "12px", marginTop: "4px", borderTop: "1px solid rgba(255,255,255,0.08)" }}>
              {whatIfMode && <div />}
              <div style={{ fontSize: "12px", color: "#8B8FA8", fontWeight: "600" }}>Subtotal</div>
              <div />
              <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: "#F87171", textAlign: "right", fontWeight: "600" }}>${fmt(groupMonthly)}</div>
              {!isMobile && <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: "#8B8FA8", textAlign: "right" }}>${fmt(groupMonthly * 12)}</div>}
              {whatIfMode && <div />}
            </div>
          </div>
        );
      };

      // Commit the draft entry to the list above, then clear the form so the
      // next bill/income can be entered right away.
      const saveDraftBill = () => {
        const d = whatIfBillDraft;
        if (!d.name.trim() || !d.amount) return;
        const id = `extra-bill-${whatIfNextId}`;
        setWhatIfNextId(n => n + 1);
        setWhatIfExtraBills(prev => [...prev, { id, name: d.name.trim(), amount: d.amount, frequency: d.frequency || "monthly", due_day: d.due_day || "", enabled: true }]);
        setWhatIfBillDraft({ name: "", amount: "", frequency: "monthly", due_day: "" });
      };
      const saveDraftIncome = () => {
        const d = whatIfIncomeDraft;
        if (!d.name.trim() || !d.amount) return;
        const id = `extra-inc-${whatIfNextId}`;
        setWhatIfNextId(n => n + 1);
        setWhatIfExtraIncome(prev => [...prev, { id, name: d.name.trim(), amount: d.amount, frequency: d.frequency || "biweekly", enabled: true }]);
        setWhatIfIncomeDraft({ name: "", amount: "", frequency: "monthly" });
      };

      const inputStyle = { background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "6px", color: "#F0F6FC", fontFamily: "'Inter', sans-serif", fontSize: "12px", padding: "5px 8px" };

      return (
        <div className="content-area">
          {/* Header */}
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "20px", gap: "12px" }}>
            <div>
              <h1 className="page-title" style={{ margin: 0 }}>Monthly Overview</h1>
              <div style={{ fontSize: "12px", color: "#8B8FA8", marginTop: "4px", maxWidth: "620px", lineHeight: 1.5 }}>
                A full, typical month — every recurring bill and income source, before anything's marked paid. Use it to plan and run What-If scenarios. For what's still left to pay this month, see the <span onClick={() => setActiveNav("dashboard")} style={{ color: "#6C63FF", cursor: "pointer" }}>Dashboard</span>.
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              {whatIfMode && (
                <button onClick={() => { setWhatIfBills({}); setWhatIfIncome({}); setWhatIfExtraBills([]); setWhatIfExtraIncome([]); setWhatIfBillDraft({ name: "", amount: "", frequency: "monthly", due_day: "" }); setWhatIfIncomeDraft({ name: "", amount: "", frequency: "monthly" }); setActiveScenarioId(null); setScenarioName(""); }} style={{ fontSize: "12px", color: "#8B8FA8", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "7px", padding: "7px 14px", cursor: "pointer", fontFamily: "'Inter', sans-serif" }}>
                  Reset
                </button>
              )}
              <button onClick={() => { setWhatIfMode(m => !m); if (whatIfMode) { setWhatIfBills({}); setWhatIfIncome({}); setWhatIfExtraBills([]); setWhatIfExtraIncome([]); setWhatIfBillDraft({ name: "", amount: "", frequency: "monthly", due_day: "" }); setWhatIfIncomeDraft({ name: "", amount: "", frequency: "monthly" }); setActiveScenarioId(null); setScenarioName(""); } }} style={{ fontSize: "12px", fontWeight: "600", color: whatIfMode ? "#13111F" : "#FBBF24", background: whatIfMode ? "#FBBF24" : "rgba(251,191,36,0.1)", border: "1px solid rgba(251,191,36,0.4)", borderRadius: "7px", padding: "7px 16px", cursor: "pointer", fontFamily: "'Inter', sans-serif" }}>
                {whatIfMode ? "✕  Exit What-If Tool" : "⚡ What-If Tool"}
              </button>
            </div>
          </div>

          {/* What-if banner */}
          {whatIfMode && (
            <div style={{ background: "rgba(251,191,36,0.07)", border: "1px solid rgba(251,191,36,0.25)", borderRadius: "10px", padding: "10px 16px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "10px" }}>
              <span style={{ fontSize: "16px" }}>⚡</span>
              <div>
                <div style={{ fontSize: "13px", fontWeight: "600", color: "#FBBF24" }}>What-If Tool — nothing is saved</div>
                <div style={{ fontSize: "11px", color: "#8B8FA8", marginTop: "1px" }}>Toggle bills on/off, edit amounts, add hypotheticals. Your real data is untouched.</div>
              </div>
            </div>
          )}

          {/* Stat tiles */}
          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "repeat(2,1fr)" : "repeat(auto-fit, minmax(230px, 1fr))", gap: isMobile ? "8px" : "12px", marginBottom: "28px" }}>
            {statTile("Monthly Income",    wiMonthlyIncome, false, whatIfMode ? { amount: wiMonthlyIncome - realMonthlyIncome, goodUp: true, unit: "/mo" } : null)}
            {statTile("Monthly Bills",     wiMonthlyBills,  true,  whatIfMode ? { amount: wiMonthlyBills - realMonthlyBills, goodUp: false, unit: "/mo" } : null)}
            {statTile("Monthly Remaining", wiRemaining,     wiRemaining < 0, whatIfMode ? { amount: deltaRemaining, goodUp: true, unit: "/mo" } : null)}
            {statTile("Annual Remaining",  wiAnnual,        wiAnnual < 0,    whatIfMode ? { amount: deltaRemaining * 12, goodUp: true, unit: "/yr" } : null)}
          </div>

          {/* Saved scenarios — up top so it's easy to find, not buried below */}
          {whatIfMode && (
            <div style={{ background: "#1A1826", border: "1px solid rgba(251,191,36,0.25)", borderRadius: "12px", padding: isMobile ? "12px 14px" : "12px 16px", marginBottom: "12px", display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              <span style={{ fontSize: "11px", color: "#8B8FA8", letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: 600, whiteSpace: "nowrap" }}>Saved Scenarios</span>
              {scenarios.length > 0 && (
                <select value={activeScenarioId || ""} onChange={(e) => { if (e.target.value) loadScenario(e.target.value); }} style={{ flex: isMobile ? "1 1 100%" : "1 1 180px", minWidth: 0, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "8px", color: "#F0F6FC", fontSize: "13px", fontFamily: "'Inter', sans-serif", padding: "8px 10px", cursor: "pointer" }}>
                  <option value="">Load a saved scenario…</option>
                  {scenarios.map((sc) => <option key={sc.id} value={sc.id}>{sc.name}</option>)}
                </select>
              )}
              {activeScenarioId && (
                <>
                  <button onClick={saveScenario} style={{ background: "#FBBF24", border: "none", color: "#13111F", borderRadius: "8px", padding: "8px 12px", cursor: "pointer", fontSize: "12px", fontWeight: 700, fontFamily: "'Inter', sans-serif", whiteSpace: "nowrap" }}>Save changes</button>
                  <button onClick={() => duplicateScenario(activeScenarioId)} title="Save a copy" style={{ display: "flex", alignItems: "center", gap: "5px", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.14)", color: "#C9C6E0", borderRadius: "8px", padding: "8px 12px", cursor: "pointer", fontSize: "12px", fontWeight: 600, fontFamily: "'Inter', sans-serif", whiteSpace: "nowrap" }}><Copy size={13} />Duplicate</button>
                  <button onClick={() => deleteScenario(activeScenarioId)} style={{ background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.3)", color: "#F87171", borderRadius: "8px", padding: "8px 12px", cursor: "pointer", fontSize: "12px", fontFamily: "'Inter', sans-serif" }}>Delete</button>
                </>
              )}
              <div style={{ flex: isMobile ? "1 1 100%" : "1 1 200px", display: "flex", gap: "8px", minWidth: 0 }}>
                <input placeholder="New scenario name…" value={scenarioName} onChange={(e) => setScenarioName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") saveScenarioAsNew(); }} style={{ flex: 1, minWidth: 0, boxSizing: "border-box", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "8px", color: "#F0F6FC", fontSize: "13px", fontFamily: "'Inter', sans-serif", padding: "8px 10px" }} />
                <button onClick={saveScenarioAsNew} disabled={!scenarioName.trim()} style={{ background: scenarioName.trim() ? "#FBBF24" : "rgba(251,191,36,0.35)", border: "none", color: "#13111F", borderRadius: "8px", padding: "8px 16px", cursor: scenarioName.trim() ? "pointer" : "not-allowed", fontSize: "12px", fontWeight: 700, fontFamily: "'Inter', sans-serif", whiteSpace: "nowrap" }}>Save</button>
              </div>
              {scenarioSaved && <span style={{ fontSize: "12px", color: "#4ADE80", fontWeight: 600, whiteSpace: "nowrap" }}>✓ {scenarioSaved}</span>}
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: isNarrow ? "1fr" : "1.45fr 1fr", gap: "12px", alignItems: "start" }}>

            {/* Left: bills — one flat monthly list, not broken into groups */}
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: "11px", color: "#8B8FA8", letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: "600", marginBottom: "12px" }}>Bills</div>
              {(() => {
                let flatBills = allBillsForView.filter(b => (b.frequency || "monthly") !== "one-time");
                if (frozenBillOrder) {
                  // Editing an amount — keep the order stable so the row doesn't jump.
                  const pos = Object.fromEntries(frozenBillOrder.map((id, i) => [id, i]));
                  flatBills.sort((a, b) => (pos[a.id] ?? 1e9) - (pos[b.id] ?? 1e9));
                } else {
                  flatBills.sort((a, b) => billMonthly(b) - billMonthly(a));
                }
                billOrderRef.current = flatBills.map(b => b.id);
                const hdr = { fontSize: "10px", color: "#8B8FA8", textAlign: "right", letterSpacing: "0.08em", textTransform: "uppercase" };
                return (
                  <div style={{ background: "#1A1826", border: panelBorder, borderRadius: "12px", padding: isMobile ? "14px" : "20px", marginBottom: "12px" }}>
                    <div style={{ display: "grid", gridTemplateColumns: billCols, gap: "8px", marginBottom: "8px" }}>
                      {whatIfMode && <div />}
                      <div style={{ fontSize: "10px", color: "#8B8FA8", letterSpacing: "0.08em", textTransform: "uppercase" }}>Bill</div>
                      <div style={hdr}>Monthly</div>
                      {!isMobile && <div style={hdr}>Annual</div>}
                      {whatIfMode && <div />}
                    </div>
                    {flatBills.length === 0
                      ? <div style={{ fontSize: "13px", color: "#8B8FA8", padding: "8px 0" }}>No bills.</div>
                      : flatBills.map(b => billRow(b))}
                  </div>
                );
              })()}

              {/* Add hypothetical bill */}
              {whatIfMode && (
                <div style={{ marginBottom: "12px" }}>
                  <div style={{ background: "rgba(251,191,36,0.05)", border: "1px dashed rgba(251,191,36,0.35)", borderRadius: "10px", padding: "12px 14px" }}>
                    <div style={{ fontSize: "10px", color: "#8B8FA8", letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: 600, marginBottom: "8px" }}>Add a bill</div>
                    <input placeholder="Bill name" value={whatIfBillDraft.name} onChange={e => setWhatIfBillDraft(d => ({ ...d, name: e.target.value }))} onKeyDown={e => { if (e.key === "Enter") saveDraftBill(); }} style={{ ...inputStyle, width: "100%", boxSizing: "border-box", marginBottom: "8px" }} />
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "8px" }}>
                      <input placeholder="Monthly amount" type="number" value={whatIfBillDraft.amount} onChange={e => setWhatIfBillDraft(d => ({ ...d, amount: e.target.value }))} onKeyDown={e => { if (e.key === "Enter") saveDraftBill(); }} style={{ ...inputStyle, flex: "1 1 140px", minWidth: 0, boxSizing: "border-box" }} />
                      <input placeholder="Due day (optional)" type="number" min="1" max="31" value={whatIfBillDraft.due_day} onChange={e => setWhatIfBillDraft(d => ({ ...d, due_day: parseInt(e.target.value) || "" }))} onKeyDown={e => { if (e.key === "Enter") saveDraftBill(); }} style={{ ...inputStyle, flex: "1 1 120px", minWidth: 0, boxSizing: "border-box" }} />
                    </div>
                    <button onClick={saveDraftBill} disabled={!whatIfBillDraft.name.trim() || !whatIfBillDraft.amount} style={{ width: "100%", fontSize: "13px", fontWeight: 700, color: "#13111F", background: (!whatIfBillDraft.name.trim() || !whatIfBillDraft.amount) ? "rgba(251,191,36,0.4)" : "#FBBF24", border: "none", borderRadius: "7px", padding: "9px", cursor: (!whatIfBillDraft.name.trim() || !whatIfBillDraft.amount) ? "not-allowed" : "pointer", fontFamily: "'Inter', sans-serif" }}>Add bill</button>
                  </div>
                </div>
              )}

              {/* Grand total */}
              <div style={{ background: "#1A1826", border: whatIfMode ? "1px solid rgba(251,191,36,0.25)" : panelBorder, borderRadius: "12px", padding: "16px 20px" }}>
                <div style={{ display: "grid", gridTemplateColumns: billCols, gap: "8px", alignItems: "center" }}>
                  {whatIfMode && <div />}
                  <div style={{ fontSize: "13px", color: "#F0F6FC", fontWeight: "700" }}>Total Bills</div>
                  <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "15px", color: "#F87171", textAlign: "right", fontWeight: "600" }}>${fmt(wiMonthlyBills)}</div>
                  {!isMobile && <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "15px", color: "#8B8FA8", textAlign: "right" }}>${fmt(wiMonthlyBills * 12)}</div>}
                  {whatIfMode && <div />}
                </div>
                {whatIfMode && wiMonthlyBills !== realMonthlyBills && (
                  <div style={{ marginTop: "8px", paddingTop: "8px", borderTop: rowBorder, display: "flex", justifyContent: "flex-end", gap: "8px", alignItems: "center" }}>
                    <span style={{ fontSize: "11px", color: "#8B8FA8" }}>vs real ${fmt(realMonthlyBills)}/mo</span>
                    <span style={{ fontSize: "12px", color: wiMonthlyBills < realMonthlyBills ? "#4ADE80" : "#F87171", fontFamily: "'DM Mono', monospace", fontWeight: "600" }}>
                      {wiMonthlyBills < realMonthlyBills ? "▼" : "▲"} ${fmt(Math.abs(wiMonthlyBills - realMonthlyBills))}/mo
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Right: income + summary */}
            <div style={{ display: "flex", flexDirection: "column", gap: "12px", minWidth: 0 }}>
              {/* Column header mirrors "Bills Breakdown" so the Income card lines
                  up with the Every Paycheck card (the 12px flex gap matches the
                  left header's 12px margin). */}
              <div style={{ fontSize: "11px", color: "#8B8FA8", letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: "600" }}>Income &amp; Summary</div>

              {/* Income panel */}
              <div style={{ background: "#1A1826", border: panelBorder, borderRadius: "12px", padding: "20px" }}>
                <div style={{ display: "grid", gridTemplateColumns: whatIfMode ? "24px 1fr 120px 86px" : "1fr 120px 86px", gap: "8px", marginBottom: "8px" }}>
                  {whatIfMode && <div />}
                  <div style={{ fontSize: "11px", color: "#8B8FA8", letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: "600" }}>Income</div>
                  <div style={{ fontSize: "10px", color: "#8B8FA8", textAlign: "right", letterSpacing: "0.08em", textTransform: "uppercase" }}>Monthly</div>
                  <div style={{ fontSize: "10px", color: "#8B8FA8", textAlign: "right", letterSpacing: "0.08em", textTransform: "uppercase" }}>Annual</div>
                </div>
                {[
                  ...income.map(i => ({ ...i, _extra: false })),
                  ...(whatIfMode ? whatIfExtraIncome.map(i => ({ ...i, _extra: true })) : []),
                ].map(i => {
                  const isExtra  = i._extra;
                  const enabled  = isExtra ? i.enabled !== false : wiIncEnabled(i);
                  const freq     = i.frequency || (isExtra ? "biweekly" : "monthly");
                  const monthly  = enabled ? incMonthly(i) : 0;
                  const changed  = whatIfMode && !isExtra && whatIfIncome[i.id]?.amount !== undefined && String(whatIfIncome[i.id]?.amount).trim() !== "" && parseFloat(whatIfIncome[i.id]?.amount) !== incRealMonthly(i);
                  const monthlyInputValue = isExtra ? i.amount : (whatIfIncome[i.id]?.amount ?? String(+incRealMonthly(i).toFixed(2)));
                  return (
                    <div key={i.id} style={{ display: "grid", gridTemplateColumns: whatIfMode ? "24px 1fr 120px 86px" : "1fr 120px 86px", gap: "8px", padding: "10px 0", borderBottom: rowBorder, alignItems: "center", opacity: (!whatIfMode || enabled) ? 1 : 0.35, transition: "opacity 0.2s" }}>
                      {whatIfMode && (
                        <button onClick={() => {
                          if (isExtra) setWhatIfExtraIncome(prev => prev.map(x => x.id === i.id ? { ...x, enabled: !x.enabled } : x));
                          else setIncOverride(i.id, "enabled", !enabled);
                        }} style={{ width: "20px", height: "20px", borderRadius: "4px", border: `1px solid ${enabled ? "#6C63FF" : "rgba(255,255,255,0.15)"}`, background: enabled ? "rgba(108,99,255,0.2)" : "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }}>
                          {enabled && <span style={{ fontSize: "10px", color: "#6C63FF" }}>✓</span>}
                        </button>
                      )}
                      <div>
                        {/* Name — click to edit (real + hypothetical render identically) */}
                        {whatIfMode && editingIncomeNameId === i.id ? (
                          <input
                            type="text"
                            autoFocus
                            value={isExtra ? i.name : (whatIfIncome[i.id]?.name ?? i.name)}
                            placeholder="Income name"
                            onChange={e => { if (isExtra) setWhatIfExtraIncome(prev => prev.map(x => x.id === i.id ? { ...x, name: e.target.value } : x)); else setIncOverride(i.id, "name", e.target.value); }}
                            onBlur={() => setEditingIncomeNameId(null)}
                            onKeyDown={e => { if (e.key === "Enter" || e.key === "Escape") setEditingIncomeNameId(null); }}
                            style={{ width: "100%", boxSizing: "border-box", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(108,99,255,0.5)", borderRadius: "6px", color: "#F0F6FC", fontFamily: "'Inter', sans-serif", fontSize: "13px", fontWeight: "500", padding: "4px 8px" }}
                          />
                        ) : (
                          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                            <div onClick={() => { if (whatIfMode) setEditingIncomeNameId(i.id); }} title={whatIfMode ? "Click to rename for this scenario" : undefined} style={{ fontSize: "13px", color: enabled ? "#F0F6FC" : "#8B8FA8", fontWeight: "500", cursor: whatIfMode ? "text" : "default" }}>
                              {isExtra ? i.name : (whatIfIncome[i.id]?.name ?? i.name)}
                            </div>
                            {whatIfMode && isExtra && <button onClick={() => setWhatIfExtraIncome(prev => prev.filter(x => x.id !== i.id))} title="Delete this income" style={{ background: "none", border: "none", color: "#F87171", cursor: "pointer", fontSize: "12px", padding: 0, lineHeight: 1 }}>✕</button>}
                          </div>
                        )}
                        <div style={{ fontSize: "11px", color: "#8B8FA8", marginTop: "1px", textTransform: "capitalize" }}>{freq}</div>
                      </div>
                      {/* Monthly — the single editable amount in What-If */}
                      <div style={{ textAlign: "right" }}>
                        {whatIfMode ? (
                          <input
                            type="number"
                            value={monthlyInputValue}
                            onChange={e => { if (isExtra) setWhatIfExtraIncome(prev => prev.map(x => x.id === i.id ? { ...x, amount: e.target.value } : x)); else setIncOverride(i.id, "amount", e.target.value); }}
                            onFocus={e => { e.target.style.borderColor = "rgba(251,191,36,0.55)"; e.target.style.background = "rgba(251,191,36,0.1)"; }}
                            onBlur={e => { e.target.style.borderColor = "transparent"; e.target.style.background = changed ? "rgba(251,191,36,0.08)" : "transparent"; }}
                            onKeyDown={e => { if (e.key === "Enter") e.target.blur(); }}
                            style={{ width: "100%", boxSizing: "border-box", background: changed ? "rgba(251,191,36,0.08)" : "transparent", border: "1px solid transparent", borderRadius: "6px", color: enabled ? "#00D4AA" : "#4A4F5C", fontFamily: "'DM Mono', monospace", fontSize: "13px", padding: "5px 8px", textAlign: "right", transition: "border-color 0.15s, background 0.15s" }}
                          />
                        ) : (
                          <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: enabled ? "#00D4AA" : "#4A4F5C" }}>{enabled ? `$${fmt(monthly)}` : "—"}</span>
                        )}
                      </div>
                      <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: enabled ? "#8B8FA8" : "#4A4F5C", textAlign: "right" }}>{enabled ? `$${fmt(monthly * 12)}` : "—"}</div>
                    </div>
                  );
                })}
                <div style={{ display: "grid", gridTemplateColumns: whatIfMode ? "24px 1fr 120px 86px" : "1fr 120px 86px", gap: "8px", paddingTop: "12px", borderTop: "1px solid rgba(255,255,255,0.08)", marginTop: "4px" }}>
                  {whatIfMode && <div />}
                  <div style={{ fontSize: "12px", color: "#8B8FA8", fontWeight: "600" }}>Total</div>
                  <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: "#00D4AA", textAlign: "right", fontWeight: "600" }}>${fmt(wiMonthlyIncome)}</div>
                  <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: "#8B8FA8", textAlign: "right" }}>${fmt(wiMonthlyIncome * 12)}</div>
                </div>
                {whatIfMode && (showAddIncome ? (
                  <div style={{ background: "rgba(251,191,36,0.05)", border: "1px dashed rgba(251,191,36,0.35)", borderRadius: "10px", padding: "12px 14px", marginTop: "12px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                      <div style={{ fontSize: "10px", color: "#8B8FA8", letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: 600 }}>Add income</div>
                      <button onClick={() => { setShowAddIncome(false); setWhatIfIncomeDraft({ name: "", amount: "", frequency: "monthly" }); }} title="Cancel" style={{ background: "none", border: "none", color: "#8B8FA8", cursor: "pointer", fontSize: "13px", padding: 0, lineHeight: 1 }}>✕</button>
                    </div>
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "8px" }}>
                      <input autoFocus placeholder="Income name" value={whatIfIncomeDraft.name} onChange={e => setWhatIfIncomeDraft(d => ({ ...d, name: e.target.value }))} onKeyDown={e => { if (e.key === "Enter" && whatIfIncomeDraft.name.trim() && whatIfIncomeDraft.amount) { saveDraftIncome(); setShowAddIncome(false); } }} style={{ ...inputStyle, flex: "2 1 140px", minWidth: 0, boxSizing: "border-box" }} />
                      <input placeholder="Monthly amount" type="number" value={whatIfIncomeDraft.amount} onChange={e => setWhatIfIncomeDraft(d => ({ ...d, amount: e.target.value }))} onKeyDown={e => { if (e.key === "Enter" && whatIfIncomeDraft.name.trim() && whatIfIncomeDraft.amount) { saveDraftIncome(); setShowAddIncome(false); } }} style={{ ...inputStyle, flex: "1 1 120px", minWidth: 0, boxSizing: "border-box" }} />
                    </div>
                    <button onClick={() => { saveDraftIncome(); setShowAddIncome(false); }} disabled={!whatIfIncomeDraft.name.trim() || !whatIfIncomeDraft.amount} style={{ width: "100%", fontSize: "13px", fontWeight: 700, color: "#13111F", background: (!whatIfIncomeDraft.name.trim() || !whatIfIncomeDraft.amount) ? "rgba(251,191,36,0.4)" : "#FBBF24", border: "none", borderRadius: "7px", padding: "9px", cursor: (!whatIfIncomeDraft.name.trim() || !whatIfIncomeDraft.amount) ? "not-allowed" : "pointer", fontFamily: "'Inter', sans-serif" }}>Add income</button>
                  </div>
                ) : (
                  <button onClick={() => setShowAddIncome(true)} style={{ marginTop: "12px", fontSize: "12px", fontWeight: 600, color: "#FBBF24", background: "rgba(251,191,36,0.08)", border: "1px dashed rgba(251,191,36,0.35)", borderRadius: "8px", padding: "8px 14px", cursor: "pointer", fontFamily: "'Inter', sans-serif" }}>+ Add income</button>
                ))}
              </div>

              {/* Net summary panel */}
              <div style={{ background: "#1A1826", border: whatIfMode ? "1px solid rgba(251,191,36,0.25)" : panelBorder, borderRadius: "12px", padding: "20px" }}>
                <div style={{ fontSize: "11px", color: "#8B8FA8", letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: "600", marginBottom: "16px" }}>Net Summary</div>
                {[
                  { label: "Monthly Income",   val: wiMonthlyIncome,  color: "#00D4AA" },
                  { label: "Monthly Bills",    val: -wiMonthlyBills,  color: "#F87171" },
                  { label: "Monthly Remaining",val: wiRemaining,      color: wiRemaining >= 0 ? "#4ADE80" : "#F87171" },
                ].map((row, idx) => (
                  <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: idx < 2 ? rowBorder : "none" }}>
                    <div style={{ fontSize: "13px", color: "#8B8FA8" }}>{row.label}</div>
                    <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "14px", color: row.color, fontWeight: "500" }}>
                      {row.val < 0 ? "-" : ""}${fmt(Math.abs(row.val))}
                    </div>
                  </div>
                ))}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 0 0" }}>
                  <div style={{ fontSize: "13px", color: "#8B8FA8" }}>Annual Remaining</div>
                  <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "18px", color: wiAnnual >= 0 ? "#4ADE80" : "#F87171", fontWeight: "600" }}>
                    {wiAnnual < 0 ? "-" : ""}${fmt(Math.abs(wiAnnual))}
                  </div>
                </div>
                {whatIfMode && deltaRemaining !== 0 && (
                  <div style={{ marginTop: "12px", paddingTop: "12px", borderTop: rowBorder, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ fontSize: "12px", color: "#8B8FA8" }}>Annual impact vs real</div>
                    <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "14px", color: deltaRemaining > 0 ? "#4ADE80" : "#F87171", fontWeight: "600" }}>
                      {deltaRemaining > 0 ? "+" : "-"}${fmt(Math.abs(deltaRemaining * 12))}/yr
                    </div>
                  </div>
                )}
              </div>

            </div>
          </div>
        </div>
      );
    }

    if (activeNav === "debts") {
      const activeDebts = debts
        .filter((d) => !d.is_paid_off)
        .sort((a, b) => (a.payoff_order || 99) - (b.payoff_order || 99));
      const paidOffDebts = debts.filter((d) => d.is_paid_off);
      const totalBalance = activeDebts.reduce(
        (sum, d) => sum + (d.balance || 0),
        0,
      );
      const totalMinPayment = activeDebts.reduce(
        (sum, d) => sum + (d.minimum_payment || 0),
        0,
      );

      return (
        <div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "24px",
            }}
          >
            <h2 style={{ fontFamily: "'Syne', sans-serif", fontSize: "24px" }}>
              Debts
            </h2>
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                onClick={() => autoSortDebts("snowball")}
                style={{
                  background: "none",
                  border: "1px solid rgba(255,255,255,0.1)",
                  color: "#8892A4",
                  padding: "8px 16px",
                  borderRadius: "8px",
                  cursor: "pointer",
                  fontSize: "13px",
                  fontFamily: "'DM Sans', sans-serif",
                }}
              >
                Snowball
              </button>
              <button
                onClick={() => autoSortDebts("avalanche")}
                style={{
                  background: "none",
                  border: "1px solid rgba(255,255,255,0.1)",
                  color: "#8892A4",
                  padding: "8px 16px",
                  borderRadius: "8px",
                  cursor: "pointer",
                  fontSize: "13px",
                  fontFamily: "'DM Sans', sans-serif",
                }}
              >
                Avalanche
              </button>
              <button
                onClick={() => {
                  setShowDebtForm(true);
                  setEditingDebt(null);
                  setDebtName("");
                  setDebtOwner("joint");
                  setDebtCategory("Credit Card");
                  setDebtBalance("");
                  setDebtInterestRate("");
                  setDebtMinPayment("");
                  setDebtPayoffOrder("");
                }}
                style={{
                  background: "#6C63FF",
                  border: "none",
                  color: "#0F1218",
                  padding: "8px 16px",
                  borderRadius: "8px",
                  cursor: "pointer",
                  fontSize: "13px",
                  fontWeight: "600",
                  fontFamily: "'DM Sans', sans-serif",
                }}
              >
                + Add Debt
              </button>
            </div>
          </div>

          {/* Summary Cards */}
          <div className="stat-row" style={{ marginBottom: "16px" }}>
            <div className="stat-card">
              <div className="stat-label">Total Debt</div>
              <div className="stat-amount negative">${fmt(totalBalance)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Min Monthly Payment</div>
              <div className="stat-amount neutral">${fmt(totalMinPayment)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Debts Remaining</div>
              <div className="stat-amount neutral">{activeDebts.length}</div>
            </div>
          </div>

          {/* Add Debt Form */}
          {showDebtForm && (
            <div className="panel" style={{ marginBottom: "16px" }}>
              <div className="panel-header">
                <div className="panel-title">New Debt</div>
              </div>
              <div className="form-grid">
                <input placeholder="Debt name" value={debtName} onChange={(e) => setDebtName(e.target.value)} style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#F2F0EB", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }} />
                <select value={debtCategory} onChange={(e) => setDebtCategory(e.target.value)} style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#F2F0EB", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }}>
                  <option value="Credit Card">Credit Card</option>
                  <option value="Auto Loan">Auto Loan</option>
                  <option value="Student Loan">Student Loan</option>
                  <option value="Personal Loan">Personal Loan</option>
                  <option value="Medical">Medical</option>
                  <option value="Mortgage">Mortgage</option>
                  <option value="Other">Other</option>
                </select>
                <select value={debtOwner} onChange={(e) => setDebtOwner(e.target.value)} style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#F2F0EB", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }}>
                  <option value="joint">Joint</option>
                  {members.map((m, i) => <option key={i} value={m.name}>{m.name}</option>)}
                </select>
                <input type="number" placeholder="Current balance" value={debtBalance} onChange={(e) => setDebtBalance(e.target.value)} style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#F2F0EB", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }} />
                <input type="number" placeholder="Original balance (optional)" value={debtOriginalBalance} onChange={(e) => setDebtOriginalBalance(e.target.value)} style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#F2F0EB", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }} />
                <input type="number" placeholder="Minimum payment" value={debtMinPayment} onChange={(e) => setDebtMinPayment(e.target.value)} style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#F2F0EB", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }} />
                <input type="number" placeholder="Interest rate (e.g. 24.99)" value={debtInterestRate} onChange={(e) => setDebtInterestRate(e.target.value)} style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#F2F0EB", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }} />
                {debtCategory !== "Credit Card" && (
                  <>
                    <input type="number" placeholder="Loan term (months)" value={debtTermMonths} onChange={(e) => setDebtTermMonths(e.target.value)} style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#F2F0EB", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }} />
                    <input type="number" placeholder="Months remaining" value={debtMonthsRemaining} onChange={(e) => setDebtMonthsRemaining(e.target.value)} style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#F2F0EB", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }} />
                  </>
                )}
              </div>
              {debtCategory !== "Credit Card" && debtMonthsRemaining > 0 && (
                <div style={{ fontSize: "12px", color: "#8B8FA8", marginTop: "8px" }}>
                  Estimated payoff: <span style={{ color: "#A99DFF", fontWeight: 600 }}>{payoffDateLabel(debtMonthsRemaining)}</span>
                </div>
              )}
              <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
                <button onClick={addDebt} disabled={isSaving} style={{ background: isSaving ? "#4a4470" : "#6C63FF", border: "none", color: "#F0F6FC", padding: "8px 16px", borderRadius: "6px", cursor: isSaving ? "not-allowed" : "pointer", fontSize: "13px", fontWeight: "600", fontFamily: "'Inter', sans-serif" }}>{isSaving ? "Saving..." : "Add Debt"}</button>
                <button onClick={() => setShowDebtForm(false)} style={{ background: "none", border: "1px solid rgba(255,255,255,0.1)", color: "#8B8FA8", padding: "8px 16px", borderRadius: "6px", cursor: "pointer", fontSize: "13px", fontFamily: "'Inter', sans-serif" }}>Cancel</button>
              </div>
            </div>
          )}

          {/* Active Debts */}
          <div className="panel" style={{ marginBottom: "16px" }}>
            <div className="panel-header">
              <div className="panel-title">Active Debts</div>
              <div className="panel-count">{activeDebts.length} total</div>
            </div>
            {activeDebts.length === 0 ? (
              <div className="empty-state">No active debts — great work!</div>
            ) : (
              activeDebts.map((debt, i) => (
                <div key={i}>
                  <div className="row-item">
                    <div>
                      <div className="row-name">
                        {debt.payoff_order && (
                          <span
                            style={{
                              fontSize: "10px",
                              background: "#6C63FF",
                              color: "#F0F6FC",
                              padding: "1px 6px",
                              borderRadius: "4px",
                              marginRight: "8px",
                              fontWeight: "700",
                            }}
                          >
                            #{debt.payoff_order}
                          </span>
                        )}
                        {debt.name}
                      </div>
                      <div className="row-sub">
                        {debt.category} · {debt.owner}
                        {debt.interest_rate &&
                          ` · ${(debt.interest_rate * 100).toFixed(2)}% APR`}
                        {debt.months_remaining > 0 &&
                          ` · ${debt.months_remaining} mo left${debt.term_months ? ` of ${debt.term_months}` : ""} · payoff ${payoffDateLabel(debt.months_remaining)}`}
                      </div>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      <div style={{ textAlign: "right" }}>
                        <div
                          className="row-amount"
                          style={{ color: "#F87171" }}
                        >
                          ${fmt(debt.balance)}
                        </div>
                        <div style={{ fontSize: "10px", color: "#8B8FA8" }}>
                          min ${fmt(debt.minimum_payment)}/mo
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          if (editingDebt?.id === debt.id) {
                            setEditingDebt(null);
                          } else {
                            setEditingDebt(debt);
                            setShowDebtForm(false);
                            setDebtName(debt.name);
                            setDebtOwner(debt.owner);
                            setDebtCategory(debt.category);
                            setDebtBalance(debt.balance);
                            setDebtInterestRate(
                              debt.interest_rate
                                ? (debt.interest_rate * 100).toFixed(2)
                                : "",
                            );
                            setDebtMinPayment(debt.minimum_payment);
                            setDebtOriginalBalance(debt.original_balance || "");
                            setDebtTermMonths(debt.term_months || "");
                            setDebtMonthsRemaining(debt.months_remaining || "");
                            setDebtPayoffOrder(debt.payoff_order || "");
                          }
                        }}
                        style={{
                          background: "none",
                          border: "1px solid rgba(255,255,255,0.1)",
                          color: "#8B8FA8",
                          padding: "4px 10px",
                          borderRadius: "6px",
                          cursor: "pointer",
                          fontSize: "11px",
                          fontFamily: "'Inter', sans-serif",
                        }}
                      >
                        {editingDebt?.id === debt.id ? "Cancel" : "Edit"}
                      </button>
                      {confirmPayoffDebtId === debt.id ? (
                        <>
                          <button
                            onClick={() => markDebtPaidOff(debt)}
                            style={{
                              background: "none",
                              border: "1px solid #4ADE80",
                              color: "#4ADE80",
                              padding: "4px 10px",
                              borderRadius: "6px",
                              cursor: "pointer",
                              fontSize: "11px",
                              fontFamily: "'Inter', sans-serif",
                            }}
                          >
                            Confirm
                          </button>
                          <button
                            onClick={() => setConfirmPayoffDebtId(null)}
                            style={{
                              background: "none",
                              border: "1px solid rgba(255,255,255,0.1)",
                              color: "#8B8FA8",
                              padding: "4px 10px",
                              borderRadius: "6px",
                              cursor: "pointer",
                              fontSize: "11px",
                              fontFamily: "'Inter', sans-serif",
                            }}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => setConfirmPayoffDebtId(debt.id)}
                            style={{
                              background: "none",
                              border: "1px solid #4ADE80",
                              color: "#4ADE80",
                              padding: "4px 10px",
                              borderRadius: "6px",
                              cursor: "pointer",
                              fontSize: "11px",
                              fontFamily: "'Inter', sans-serif",
                            }}
                          >
                            Paid Off
                          </button>
                          {confirmDeleteDebtId === debt.id ? (
                            <>
                              <button
                                onClick={() => {
                                  deleteDebt(debt.id);
                                  setConfirmDeleteDebtId(null);
                                }}
                                style={{
                                  background: "none",
                                  border: "1px solid #F87171",
                                  color: "#F87171",
                                  padding: "4px 10px",
                                  borderRadius: "6px",
                                  cursor: "pointer",
                                  fontSize: "11px",
                                  fontFamily: "'Inter', sans-serif",
                                }}
                              >
                                Confirm
                              </button>
                              <button
                                onClick={() => setConfirmDeleteDebtId(null)}
                                style={{
                                  background: "none",
                                  border: "1px solid rgba(255,255,255,0.1)",
                                  color: "#8B8FA8",
                                  padding: "4px 10px",
                                  borderRadius: "6px",
                                  cursor: "pointer",
                                  fontSize: "11px",
                                  fontFamily: "'Inter', sans-serif",
                                }}
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => setConfirmDeleteDebtId(debt.id)}
                              style={{
                                background: "none",
                                border: "1px solid rgba(255,255,255,0.1)",
                                color: "#F87171",
                                padding: "4px 10px",
                                borderRadius: "6px",
                                cursor: "pointer",
                                fontSize: "11px",
                                fontFamily: "'Inter', sans-serif",
                              }}
                            >
                              Delete
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  {editingDebt?.id === debt.id && (
                    <div
                      style={{
                        background: "#13111F",
                        border: "1px solid rgba(108,99,255,0.3)",
                        borderRadius: "8px",
                        padding: "16px",
                        margin: "8px 0 4px",
                      }}
                    >
                      <div className="form-grid">
                        <input
                          placeholder="Debt name"
                          value={debtName}
                          onChange={(e) => setDebtName(e.target.value)}
                          style={{
                            background: "#2D2B45",
                            border: "1px solid rgba(255,255,255,0.1)",
                            color: "#F0F6FC",
                            padding: "8px 12px",
                            borderRadius: "6px",
                            fontSize: "13px",
                            fontFamily: "'Inter', sans-serif",
                          }}
                        />
                        <select
                          value={debtCategory}
                          onChange={(e) => setDebtCategory(e.target.value)}
                          style={{
                            background: "#2D2B45",
                            border: "1px solid rgba(255,255,255,0.1)",
                            color: "#F0F6FC",
                            padding: "8px 12px",
                            borderRadius: "6px",
                            fontSize: "13px",
                            fontFamily: "'Inter', sans-serif",
                          }}
                        >
                          <option value="Credit Card">Credit Card</option>
                          <option value="Auto Loan">Auto Loan</option>
                          <option value="Student Loan">Student Loan</option>
                          <option value="Personal Loan">Personal Loan</option>
                          <option value="Medical">Medical</option>
                          <option value="Mortgage">Mortgage</option>
                          <option value="Other">Other</option>
                        </select>
                        <select
                          value={debtOwner}
                          onChange={(e) => setDebtOwner(e.target.value)}
                          style={{
                            background: "#2D2B45",
                            border: "1px solid rgba(255,255,255,0.1)",
                            color: "#F0F6FC",
                            padding: "8px 12px",
                            borderRadius: "6px",
                            fontSize: "13px",
                            fontFamily: "'Inter', sans-serif",
                          }}
                        >
                          <option value="joint">Joint</option>
                          {members.map((m, i) => (
                            <option key={i} value={m.name}>
                              {m.name}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          placeholder="Current balance"
                          value={debtBalance}
                          onChange={(e) => setDebtBalance(e.target.value)}
                          style={{
                            background: "#2D2B45",
                            border: "1px solid rgba(255,255,255,0.1)",
                            color: "#F0F6FC",
                            padding: "8px 12px",
                            borderRadius: "6px",
                            fontSize: "13px",
                            fontFamily: "'Inter', sans-serif",
                          }}
                        />
                        <input
                          type="number"
                          placeholder="Original balance (optional)"
                          value={debtOriginalBalance}
                          onChange={(e) => setDebtOriginalBalance(e.target.value)}
                          style={{
                            background: "#2D2B45",
                            border: "1px solid rgba(255,255,255,0.1)",
                            color: "#F0F6FC",
                            padding: "8px 12px",
                            borderRadius: "6px",
                            fontSize: "13px",
                            fontFamily: "'Inter', sans-serif",
                          }}
                        />
                        <input
                          type="number"
                          placeholder="Minimum payment"
                          value={debtMinPayment}
                          onChange={(e) => setDebtMinPayment(e.target.value)}
                          style={{
                            background: "#2D2B45",
                            border: "1px solid rgba(255,255,255,0.1)",
                            color: "#F0F6FC",
                            padding: "8px 12px",
                            borderRadius: "6px",
                            fontSize: "13px",
                            fontFamily: "'Inter', sans-serif",
                          }}
                        />
                        <input
                          type="number"
                          placeholder="Interest rate (e.g. 24.99)"
                          value={debtInterestRate}
                          onChange={(e) => setDebtInterestRate(e.target.value)}
                          style={{
                            background: "#2D2B45",
                            border: "1px solid rgba(255,255,255,0.1)",
                            color: "#F0F6FC",
                            padding: "8px 12px",
                            borderRadius: "6px",
                            fontSize: "13px",
                            fontFamily: "'Inter', sans-serif",
                          }}
                        />
                        {debtCategory !== "Credit Card" && (
                          <>
                            <input
                              type="number"
                              placeholder="Loan term (months)"
                              value={debtTermMonths}
                              onChange={(e) => setDebtTermMonths(e.target.value)}
                              style={{ background: "#2D2B45", border: "1px solid rgba(255,255,255,0.1)", color: "#F0F6FC", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }}
                            />
                            <input
                              type="number"
                              placeholder="Months remaining"
                              value={debtMonthsRemaining}
                              onChange={(e) => setDebtMonthsRemaining(e.target.value)}
                              style={{ background: "#2D2B45", border: "1px solid rgba(255,255,255,0.1)", color: "#F0F6FC", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }}
                            />
                          </>
                        )}
                      </div>
                      {debtCategory !== "Credit Card" && debtMonthsRemaining > 0 && (
                        <div style={{ fontSize: "12px", color: "#8B8FA8", marginTop: "8px" }}>
                          Estimated payoff: <span style={{ color: "#A99DFF", fontWeight: 600 }}>{payoffDateLabel(debtMonthsRemaining)}</span>
                        </div>
                      )}
                      <div
                        style={{
                          display: "flex",
                          gap: "8px",
                          marginTop: "12px",
                        }}
                      >
                        <button
                          onClick={updateDebt}
                          disabled={isSaving}
                          style={{
                            background: isSaving ? "#4a4470" : "#6C63FF",
                            border: "none",
                            color: "#F0F6FC",
                            padding: "8px 16px",
                            borderRadius: "6px",
                            cursor: isSaving ? "not-allowed" : "pointer",
                            fontSize: "13px",
                            fontWeight: "600",
                            fontFamily: "'Inter', sans-serif",
                          }}
                        >
                          {isSaving ? "Saving..." : "Save Changes"}
                        </button>
                        <button
                          onClick={() => setEditingDebt(null)}
                          style={{
                            background: "none",
                            border: "1px solid rgba(255,255,255,0.1)",
                            color: "#8B8FA8",
                            padding: "8px 16px",
                            borderRadius: "6px",
                            cursor: "pointer",
                            fontSize: "13px",
                            fontFamily: "'Inter', sans-serif",
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Paid Off Debts */}
          {paidOffDebts.length > 0 && (
            <div className="panel">
              <div className="panel-header">
                <div className="panel-title">Paid Off</div>
                <div className="panel-count">{paidOffDebts.length} total</div>
              </div>
              {paidOffDebts.map((debt, i) => (
                <div className="row-item" key={i}>
                  <div>
                    <div
                      className="row-name"
                      style={{
                        color: "#8B8FA8",
                        textDecoration: "line-through",
                      }}
                    >
                      {debt.name}
                    </div>
                    <div className="row-sub">
                      {debt.category} · Paid off {fmtDate(debt.paid_off_date)}
                      {debt.payment_freed_up &&
                        ` · $${fmt(debt.payment_freed_up)}/mo freed up`}
                    </div>
                  </div>
                  <button
                    onClick={() => setConfirmDeleteDebtId(debt.id)}
                    style={{
                      background: "none",
                      border: "1px solid rgba(255,255,255,0.1)",
                      color: "#FC8181",
                      padding: "4px 10px",
                      borderRadius: "6px",
                      cursor: "pointer",
                      fontSize: "11px",
                      fontFamily: "'DM Sans', sans-serif",
                    }}
                  >
                    {confirmDeleteDebtId === debt.id ? (
                      <span
                        onClick={() => {
                          deleteDebt(debt.id);
                          setConfirmDeleteDebtId(null);
                        }}
                      >
                        Confirm
                      </span>
                    ) : (
                      "Delete"
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (activeNav === "payperiods") {
      return (
        <div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "24px",
            }}
          >
            <h2 style={{ fontFamily: "'Syne', sans-serif", fontSize: "24px" }}>
              Pay Periods
            </h2>
            {confirmRegenerate ? (
              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  onClick={regeneratePayPeriods}
                  disabled={regenerating}
                  style={{
                    background: "none",
                    border: "1px solid #FC8181",
                    color: "#FC8181",
                    padding: "8px 16px",
                    borderRadius: "8px",
                    cursor: "pointer",
                    fontSize: "13px",
                    fontFamily: "'DM Sans', sans-serif",
                  }}
                >
                  {regenerating ? "Regenerating..." : "Confirm Regenerate"}
                </button>
                <button
                  onClick={() => setConfirmRegenerate(false)}
                  style={{
                    background: "none",
                    border: "1px solid rgba(255,255,255,0.1)",
                    color: "#8892A4",
                    padding: "8px 16px",
                    borderRadius: "8px",
                    cursor: "pointer",
                    fontSize: "13px",
                    fontFamily: "'DM Sans', sans-serif",
                  }}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmRegenerate(true)}
                style={{
                  background: "#6C63FF",
                  border: "none",
                  color: "#0F1218",
                  padding: "8px 16px",
                  borderRadius: "8px",
                  cursor: "pointer",
                  fontSize: "13px",
                  fontWeight: "600",
                  fontFamily: "'DM Sans', sans-serif",
                }}
              >
                Regenerate Pay Periods
              </button>
            )}
          </div>

          <div
            className="panel"
            style={{
              marginBottom: "16px",
              background: "#2D2B45",
              border: "1px solid rgba(255,255,255,0.1)",
            }}
          >
            <div
              style={{ fontSize: "12px", color: "#8892A4", lineHeight: "1.6" }}
            >
              Pay periods are calculated automatically from your income deposit
              dates. If your pay schedule changes, update your income's next
              deposit date on the{" "}
              <span
                style={{ color: "#6C63FF", cursor: "pointer" }}
                onClick={() => navigate("income")}
              >
                Income page
              </span>
              , then come back here and regenerate.
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <div className="panel-title">All Pay Periods</div>
              <div className="panel-count">{payPeriods.length} total</div>
            </div>
            {payPeriods.length === 0 ? (
              <div className="empty-state">
                No pay periods found — try regenerating
              </div>
            ) : (
              [...payPeriods]
                .sort((a, b) => new Date(a.start_date) - new Date(b.start_date))
                .map((period, i) => {
                  const today = new Date().toLocaleDateString("en-CA");
                  const isCurrent =
                    today >= period.start_date && today <= period.end_date;
                  const isPast = today > period.end_date;
                  return (
                    <div className="row-item" key={i}>
                      <div>
                        <div
                          className="row-name"
                          style={{ color: isPast ? "#8B8FA8" : "#CBD5E0" }}
                        >
                          {fmtDate(period.start_date)} —{" "}
                          {fmtDate(period.end_date)}
                          {isCurrent && (
                            <span
                              style={{
                                marginLeft: "10px",
                                fontSize: "9px",
                                background: "#6C63FF",
                                color: "#0F1218",
                                padding: "2px 8px",
                                borderRadius: "4px",
                                letterSpacing: "0.1em",
                                textTransform: "uppercase",
                                fontWeight: "700",
                              }}
                            >
                              Current
                            </span>
                          )}
                        </div>
                        <div className="row-sub">{period.name}</div>
                      </div>
                      <div
                        style={{
                          fontSize: "11px",
                          color: isPast
                            ? "#8B8FA8"
                            : isCurrent
                              ? "#6C63FF"
                              : "#8892A4",
                          fontFamily: "'DM Mono', monospace",
                        }}
                      >
                        {isPast ? "Past" : isCurrent ? "Active" : "Upcoming"}
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        </div>
      );
    }

    if (activeNav === "settings") {
      return (
        <div>
          <div style={{ marginBottom: "24px" }}>
            <h2 style={{ fontFamily: "'Syne', sans-serif", fontSize: "24px" }}>
              Settings
            </h2>
            <div style={{ display: "flex", gap: "14px", alignItems: "center", flexWrap: "wrap", marginTop: "2px" }}>
              <a href="https://desertirontech.com" target="_blank" rel="noopener noreferrer" style={{ fontSize: "12px", color: "#6C63FF", textDecoration: "none" }}>A Desert Iron Technologies product ↗</a>
              <span style={{ fontSize: "12px", color: "#30363D" }}>·</span>
              <a href="/privacy" target="_blank" rel="noopener noreferrer" style={{ fontSize: "12px", color: "#8B8FA8", textDecoration: "none" }}>Privacy Policy</a>
              <a href="/terms" target="_blank" rel="noopener noreferrer" style={{ fontSize: "12px", color: "#8B8FA8", textDecoration: "none" }}>Terms of Service</a>
            </div>
          </div>

          {/* Household */}
          <div className="panel" style={{ marginBottom: "16px" }}>
            <div
              style={{
                fontSize: "11px",
                color: "#6C63FF",
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                fontWeight: "500",
                marginBottom: "16px",
              }}
            >
              Household
            </div>
            <div className="row-item">
              <div className="row-name">Household Name</div>
              {editingHouseholdName ? (
                <div
                  style={{ display: "flex", gap: "8px", alignItems: "center" }}
                >
                  <input
                    value={newHouseholdName}
                    onChange={(e) => setNewHouseholdName(e.target.value)}
                    autoFocus
                                  onFocus={(e) => e.target.select()}
                    style={{
                      background: "#2D2B45",
                      border: "1px solid #6C63FF",
                      color: "#E8E6E1",
                      padding: "4px 8px",
                      borderRadius: "6px",
                      fontSize: "13px",
                      fontFamily: "'DM Sans', sans-serif",
                    }}
                  />
                  <button
                    onClick={updateHouseholdName}
                    style={{
                      background: "#6C63FF",
                      border: "none",
                      color: "#0F1218",
                      padding: "4px 12px",
                      borderRadius: "6px",
                      cursor: "pointer",
                      fontSize: "12px",
                      fontWeight: "600",
                      fontFamily: "'DM Sans', sans-serif",
                    }}
                  >
                    Save
                  </button>
                  <button
                    onClick={() => {
                      setEditingHouseholdName(false);
                      setNewHouseholdName("");
                    }}
                    style={{
                      background: "none",
                      border: "1px solid rgba(255,255,255,0.1)",
                      color: "#8892A4",
                      padding: "4px 12px",
                      borderRadius: "6px",
                      cursor: "pointer",
                      fontSize: "12px",
                      fontFamily: "'DM Sans', sans-serif",
                    }}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div
                  style={{ display: "flex", alignItems: "center", gap: "12px" }}
                >
                  <span style={{ color: "#8892A4", fontSize: "13px" }}>
                    {household?.name}
                  </span>
                  <button
                    onClick={() => {
                      setEditingHouseholdName(true);
                      setNewHouseholdName(household?.name || "");
                    }}
                    style={{
                      background: "none",
                      border: "1px solid rgba(255,255,255,0.1)",
                      color: "#8892A4",
                      padding: "4px 10px",
                      borderRadius: "6px",
                      cursor: "pointer",
                      fontSize: "11px",
                      fontFamily: "'DM Sans', sans-serif",
                    }}
                  >
                    Edit
                  </button>
                </div>
              )}
            </div>

            <div className="row-item" id="invite-section">
              <div>
                <div className="row-name">Invite Code</div>
                <div className="row-sub">
                  Share this with your household member to join
                </div>
              </div>
              <div
                style={{ display: "flex", alignItems: "center", gap: "12px" }}
              >
                <span
                  style={{
                    fontFamily: "'DM Mono', monospace",
                    fontSize: "14px",
                    color: "#6C63FF",
                    letterSpacing: "0.1em",
                  }}
                >
                  {household?.invite_code}
                </span>
                <button
                  onClick={() =>
                    navigator.clipboard.writeText(household?.invite_code)
                  }
                  style={{
                    background: "none",
                    border: "1px solid rgba(255,255,255,0.1)",
                    color: "#8892A4",
                    padding: "4px 10px",
                    borderRadius: "6px",
                    cursor: "pointer",
                    fontSize: "11px",
                    fontFamily: "'DM Sans', sans-serif",
                  }}
                >
                  Copy
                </button>
              </div>
            </div>
            <div className="row-item">
              <div className="row-name">QR Code</div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "10px" }}>
                <div style={{ background: "#ffffff", padding: "8px", borderRadius: "8px" }}>
                  <QRCode
                    value={`${import.meta.env.VITE_APP_URL || window.location.origin}/join?code=${household?.invite_code}`}
                    size={180}
                  />
                </div>
                <button
                  onClick={() => navigator.clipboard.writeText(`${import.meta.env.VITE_APP_URL || window.location.origin}/join?code=${household?.invite_code}`)}
                  style={{ fontSize: "12px", fontWeight: "600", color: "#6C63FF", background: "rgba(108,99,255,0.1)", border: "1px solid rgba(108,99,255,0.25)", borderRadius: "6px", padding: "6px 14px", cursor: "pointer", fontFamily: "'Inter', sans-serif" }}
                >
                  Copy Invite Link
                </button>
              </div>
            </div>
          </div>

          {/* Members */}
          <div className="panel" style={{ marginBottom: "16px" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "16px",
              }}
            >
              <div
                style={{
                  fontSize: "11px",
                  color: "#6C63FF",
                  letterSpacing: "0.18em",
                  textTransform: "uppercase",
                  fontWeight: "500",
                }}
              >
                Members
              </div>
              <button
                onClick={() => setShowAddMember(!showAddMember)}
                style={{
                  background: "none",
                  border: "1px solid rgba(255,255,255,0.1)",
                  color: "#8892A4",
                  padding: "4px 10px",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "11px",
                  fontFamily: "'DM Sans', sans-serif",
                }}
              >
                + Add
              </button>
            </div>
            {showAddMember && (
              <div
                style={{ display: "flex", gap: "8px", marginBottom: "16px" }}
              >
                <input
                  placeholder="Member name"
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value)}
                  autoFocus
                                  onFocus={(e) => e.target.select()}
                  style={{
                    flex: 1,
                    background: "#2D2B45",
                    border: "1px solid rgba(255,255,255,0.1)",
                    color: "#E8E6E1",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    fontSize: "13px",
                    fontFamily: "'DM Sans', sans-serif",
                  }}
                />
                <button
                  onClick={addMember}
                  style={{
                    background: "#6C63FF",
                    border: "none",
                    color: "#0F1218",
                    padding: "8px 16px",
                    borderRadius: "6px",
                    cursor: "pointer",
                    fontSize: "13px",
                    fontWeight: "600",
                    fontFamily: "'DM Sans', sans-serif",
                  }}
                >
                  Save
                </button>
                <button
                  onClick={() => {
                    setShowAddMember(false);
                    setNewMemberName("");
                  }}
                  style={{
                    background: "none",
                    border: "1px solid rgba(255,255,255,0.1)",
                    color: "#8892A4",
                    padding: "8px 16px",
                    borderRadius: "6px",
                    cursor: "pointer",
                    fontSize: "13px",
                    fontFamily: "'DM Sans', sans-serif",
                  }}
                >
                  Cancel
                </button>
              </div>
            )}
            {members.length === 0 ? (
              <div className="empty-state">No members yet</div>
            ) : (
              members.map((m, i) => (
                <div className="row-item" key={i}>
                  <div>
                    <div className="row-name">{m.name}</div>
                    <div className="row-sub">{m.role}</div>
                  </div>
                  {confirmDeleteMemberId === m.id ? (
                    <div style={{ display: "flex", gap: "8px" }}>
                      <button
                        onClick={() => deleteMember(m.id)}
                        style={{
                          background: "none",
                          border: "1px solid #FC8181",
                          color: "#FC8181",
                          padding: "4px 10px",
                          borderRadius: "6px",
                          cursor: "pointer",
                          fontSize: "11px",
                          fontFamily: "'DM Sans', sans-serif",
                        }}
                      >
                        Confirm
                      </button>
                      <button
                        onClick={() => setConfirmDeleteMemberId(null)}
                        style={{
                          background: "none",
                          border: "1px solid rgba(255,255,255,0.1)",
                          color: "#8892A4",
                          padding: "4px 10px",
                          borderRadius: "6px",
                          cursor: "pointer",
                          fontSize: "11px",
                          fontFamily: "'DM Sans', sans-serif",
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmDeleteMemberId(m.id)}
                      style={{
                        background: "none",
                        border: "1px solid rgba(255,255,255,0.1)",
                        color: "#FC8181",
                        padding: "4px 10px",
                        borderRadius: "6px",
                        cursor: "pointer",
                        fontSize: "11px",
                        fontFamily: "'DM Sans', sans-serif",
                      }}
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Account */}
          <div className="panel" style={{ marginBottom: "16px" }}>
            <div
              style={{
                fontSize: "11px",
                color: "#6C63FF",
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                fontWeight: "500",
                marginBottom: "16px",
              }}
            >
              Account
            </div>
            <div className="row-item">
              <div className="row-name">Email</div>
              <div style={{ fontSize: "13px", color: "#8892A4" }}>
                {userEmail}
              </div>
            </div>
            <div className="row-item">
              <div className="row-name">Sign Out</div>
              <button
                onClick={() => supabase.auth.signOut()}
                style={{
                  background: "none",
                  border: "1px solid rgba(255,255,255,0.1)",
                  color: "#8892A4",
                  padding: "4px 10px",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "11px",
                  fontFamily: "'DM Sans', sans-serif",
                }}
              >
                Sign Out
              </button>
            </div>
          </div>

          {/* Danger Zone */}
          <div className="panel" style={{ border: "1px solid #4A1C1C" }}>
            <div
              style={{
                fontSize: "11px",
                color: "#FC8181",
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                fontWeight: "500",
                marginBottom: "16px",
              }}
            >
              Danger Zone
            </div>
            <div className="row-item">
              <div>
                <div className="row-name" style={{ color: "#FC8181" }}>
                  Delete Household
                </div>
                <div className="row-sub">
                  Permanently deletes all your data. This cannot be undone.
                </div>
              </div>
              <button
                onClick={() => alert("This feature is coming soon.")}
                style={{
                  background: "none",
                  border: "1px solid #FC8181",
                  color: "#FC8181",
                  padding: "4px 10px",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "11px",
                  fontFamily: "'DM Sans', sans-serif",
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (activeNav === "budget") {
      const panelBorder = "1px solid rgba(255,255,255,0.06)";
      const rowBorder = "1px solid rgba(255,255,255,0.04)";

      const monthlyIncome = income
        .filter((i) => i.is_active !== false)
        .reduce((s, i) => s + (i.fixed_amount || 0) * incMult(i.frequency), 0);

      // Union of saved budget lines and any category the user's bills use, so
      // every bill on the Bills page is represented even before it's budgeted.
      const rowMap = new Map();
      budgets.forEach((b) => rowMap.set(b.category.trim().toLowerCase(), { ...b }));
      [...new Set(bills.filter((b) => b.is_active !== false).map((b) => (b.category || "").trim()).filter(Boolean))]
        .forEach((c) => {
          const k = c.toLowerCase();
          if (!rowMap.has(k)) rowMap.set(k, { id: null, category: c, amount: 0 });
        });
      const rows = [...rowMap.values()].sort((a, b) => a.category.localeCompare(b.category));

      const totalBudgeted = budgets.reduce((s, b) => s + (b.amount || 0), 0);
      const totalBills = bills
        .filter((b) => b.is_active !== false)
        .reduce((s, b) => s + (b.amount || 0) * billMult(b.frequency || "monthly"), 0);
      const leftToBudget = monthlyIncome - totalBudgeted;

      const tile = (label, value, accent, sign) => (
        <div style={{ background: "#1A1826", border: panelBorder, borderRadius: "12px", padding: isMobile ? "16px 14px" : "20px 22px", position: "relative", overflow: "hidden", minWidth: 0 }}>
          <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "1px", background: `linear-gradient(90deg, ${accent}, transparent)` }} />
          <div style={{ fontSize: "10px", color: "#8B8FA8", letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: "600", marginBottom: "10px" }}>{label}</div>
          <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "clamp(17px, 4.2vw, 26px)", fontWeight: "500", color: accent, lineHeight: 1.1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {sign && value < 0 ? "-" : ""}${fmt(Math.abs(value))}
          </div>
        </div>
      );

      const cols = isMobile ? "1fr 96px 24px" : "minmax(0,1fr) 120px 150px 28px";

      return (
        <div style={{ maxWidth: "920px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", marginBottom: "24px", flexWrap: "wrap" }}>
            <div>
              <h2 style={{ fontFamily: "'Syne', sans-serif", fontSize: "24px", margin: 0 }}>Monthly Budget</h2>
              <div style={{ fontSize: "12px", color: "#8B8FA8", marginTop: "4px", maxWidth: "620px", lineHeight: 1.5 }}>
                Plan every dollar for a typical month. Your bills flow in automatically by category — no need to re-enter them. Set a target for everyday spending like groceries and dining, and budget down to $0 left.
              </div>
            </div>
            {budgets.length > 0 && (
              <button
                onClick={() => setShowBudgetForm((v) => !v)}
                style={{ background: "#6C63FF", border: "none", color: "#0F1218", padding: "8px 16px", borderRadius: "8px", cursor: "pointer", fontSize: "13px", fontWeight: "600", fontFamily: "'DM Sans', sans-serif", whiteSpace: "nowrap" }}
              >
                + Add Category
              </button>
            )}
          </div>

          {budgets.length === 0 ? (
            <div style={{ background: "#1A1826", border: panelBorder, borderRadius: "12px", padding: isMobile ? "32px 20px" : "48px 40px", textAlign: "center" }}>
              <PieChart size={40} color="#6C63FF" style={{ marginBottom: "16px" }} />
              <div style={{ fontFamily: "'Syne', sans-serif", fontSize: "20px", color: "#F0F6FC", marginBottom: "8px" }}>Start your budget</div>
              <div style={{ fontSize: "13px", color: "#8B8FA8", maxWidth: "440px", margin: "0 auto 22px", lineHeight: 1.6 }}>
                We'll set up the most common expense categories for you and pull in your bills automatically — {bills.filter((b) => b.is_active !== false).length} bill{bills.filter((b) => b.is_active !== false).length === 1 ? "" : "s"} totaling <span style={{ color: "#F0F6FC", fontFamily: "'DM Mono', monospace" }}>${fmt(totalBills)}/mo</span>. Adjust the numbers to fit your life.
              </div>
              <button
                onClick={seedBudgetTemplate}
                disabled={seedingBudget}
                style={{ background: "#6C63FF", border: "none", color: "#0F1218", padding: "12px 24px", borderRadius: "8px", cursor: seedingBudget ? "default" : "pointer", fontSize: "14px", fontWeight: "600", fontFamily: "'DM Sans', sans-serif", opacity: seedingBudget ? 0.6 : 1 }}
              >
                {seedingBudget ? "Setting up…" : "Create my budget"}
              </button>
            </div>
          ) : (
            <>
              <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(auto-fit, minmax(230px, 1fr))", gap: "12px", marginBottom: "16px" }}>
                {tile("Monthly Income", monthlyIncome, "#00D4AA")}
                {tile("Budgeted", totalBudgeted, "#6C63FF")}
                {tile("In Bills", totalBills, "#F59E0B")}
                {tile("Left to Budget", leftToBudget, leftToBudget < 0 ? "#F87171" : "#4ADE80", true)}
              </div>

              {leftToBudget !== 0 && (
                <div style={{ fontSize: "12px", color: leftToBudget < 0 ? "#F87171" : "#8B8FA8", marginBottom: "16px" }}>
                  {leftToBudget < 0
                    ? `You've budgeted $${fmt(Math.abs(leftToBudget))} more than you bring in this month.`
                    : `You have $${fmt(leftToBudget)} left to assign. A finished budget gives every dollar a job — aim for $0 left.`}
                </div>
              )}

              {showBudgetForm && (
                <div style={{ background: "#1A1826", border: panelBorder, borderRadius: "12px", padding: "16px", marginBottom: "16px", display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <input
                    placeholder="Category name"
                    value={budgetDraftCat}
                    onChange={(e) => setBudgetDraftCat(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") addBudgetLine(); }}
                    style={{ flex: "1 1 160px", background: "#2D2B45", border: "1px solid rgba(255,255,255,0.1)", color: "#E8E6E1", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'DM Sans', sans-serif" }}
                  />
                  <input
                    type="number"
                    placeholder="Monthly amount"
                    value={budgetDraftAmt}
                    onChange={(e) => setBudgetDraftAmt(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") addBudgetLine(); }}
                    style={{ width: "140px", background: "#2D2B45", border: "1px solid rgba(255,255,255,0.1)", color: "#E8E6E1", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'DM Mono', monospace" }}
                  />
                  <button onClick={addBudgetLine} style={{ background: "#6C63FF", border: "none", color: "#0F1218", padding: "8px 16px", borderRadius: "6px", cursor: "pointer", fontSize: "13px", fontWeight: "600", fontFamily: "'DM Sans', sans-serif" }}>Add</button>
                  <button onClick={() => { setShowBudgetForm(false); setBudgetDraftCat(""); setBudgetDraftAmt(""); }} style={{ background: "none", border: "1px solid rgba(255,255,255,0.1)", color: "#8892A4", padding: "8px 16px", borderRadius: "6px", cursor: "pointer", fontSize: "13px", fontFamily: "'DM Sans', sans-serif" }}>Cancel</button>
                </div>
              )}

              <div style={{ background: "#1A1826", border: panelBorder, borderRadius: "12px", padding: isMobile ? "14px" : "20px" }}>
                <div style={{ display: "grid", gridTemplateColumns: cols, gap: "8px", paddingBottom: "10px", borderBottom: rowBorder }}>
                  <div style={{ fontSize: "10px", color: "#8B8FA8", letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: "600" }}>Category</div>
                  {!isMobile && <div style={{ fontSize: "10px", color: "#8B8FA8", letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: "600", textAlign: "right" }}>In Bills</div>}
                  <div style={{ fontSize: "10px", color: "#8B8FA8", letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: "600", textAlign: "right" }}>Budgeted</div>
                  <div />
                </div>

                {rows.map((row) => {
                  const billAmt = billsMonthlyForCategory(row.category);
                  const under = row.id && billAmt > (row.amount || 0) + 0.005;
                  return (
                    <div key={row.id || `cat:${row.category}`} style={{ display: "grid", gridTemplateColumns: cols, gap: "8px", padding: "10px 0", borderBottom: rowBorder, alignItems: "center" }}>
                      <div>
                        <div style={{ fontSize: "13px", color: "#F0F6FC", fontWeight: "500" }}>{row.category}</div>
                        {billAmt > 0 && (
                          <div style={{ fontSize: "11px", color: under ? "#F87171" : "#8B8FA8", marginTop: "2px" }}>
                            {isMobile ? `$${fmt(billAmt)} in bills` : "from bills"}{under ? ` · under by $${fmt(billAmt - (row.amount || 0))}` : ""}
                          </div>
                        )}
                      </div>
                      {!isMobile && (
                        <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: billAmt > 0 ? "#8B8FA8" : "#4A4F5C", textAlign: "right" }}>
                          {billAmt > 0 ? `$${fmt(billAmt)}` : "—"}
                        </div>
                      )}
                      <div style={{ textAlign: "right" }}>
                        <input
                          key={`amt:${row.id || row.category}`}
                          type="number"
                          defaultValue={row.amount ? +(+row.amount).toFixed(2) : ""}
                          placeholder="0"
                          onBlur={(e) => saveBudgetAmount(row, e.target.value)}
                          onKeyDown={(e) => { if (e.key === "Enter") e.target.blur(); }}
                          style={{ width: "100%", boxSizing: "border-box", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "6px", color: "#F0F6FC", fontFamily: "'DM Mono', monospace", fontSize: isMobile ? "12px" : "13px", padding: "6px 8px", textAlign: "right" }}
                        />
                      </div>
                      <div style={{ textAlign: "center" }}>
                        {row.id && (
                          <button onClick={() => deleteBudgetLine(row.id)} title="Remove from budget" style={{ background: "none", border: "none", color: "#F87171", cursor: "pointer", fontSize: "13px", padding: 0, lineHeight: 1 }}>✕</button>
                        )}
                      </div>
                    </div>
                  );
                })}

                <div style={{ display: "grid", gridTemplateColumns: cols, gap: "8px", paddingTop: "12px", alignItems: "center" }}>
                  <div style={{ fontSize: "13px", color: "#F0F6FC", fontWeight: "600" }}>Total budgeted</div>
                  {!isMobile && <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: "#8B8FA8", textAlign: "right" }}>${fmt(totalBills)}</div>}
                  <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "14px", color: "#6C63FF", fontWeight: "600", textAlign: "right" }}>${fmt(totalBudgeted)}</div>
                  <div />
                </div>
              </div>
            </>
          )}
        </div>
      );
    }

    if (activeNav === "categories") {
      return (
        <div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "24px",
            }}
          >
            <h2 style={{ fontFamily: "'Syne', sans-serif", fontSize: "24px" }}>
              Categories
            </h2>
            <button
              onClick={() => setShowCategoryForm(!showCategoryForm)}
              style={{
                background: "#6C63FF",
                border: "none",
                color: "#0F1218",
                padding: "8px 16px",
                borderRadius: "8px",
                cursor: "pointer",
                fontSize: "13px",
                fontWeight: "600",
                fontFamily: "'DM Sans', sans-serif",
              }}
            >
              + Add Category
            </button>
          </div>

          {showCategoryForm && (
            <div className="panel" style={{ marginBottom: "16px" }}>
              <div className="panel-header">
                <div className="panel-title">New Category</div>
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                <input
                  placeholder="Category name"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  style={{
                    flex: 1,
                    background: "#2D2B45",
                    border: "1px solid rgba(255,255,255,0.1)",
                    color: "#E8E6E1",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    fontSize: "13px",
                    fontFamily: "'DM Sans', sans-serif",
                  }}
                />
                <button
                  onClick={addCategory}
                  style={{
                    background: "#6C63FF",
                    border: "none",
                    color: "#0F1218",
                    padding: "8px 16px",
                    borderRadius: "6px",
                    cursor: "pointer",
                    fontSize: "13px",
                    fontWeight: "600",
                    fontFamily: "'DM Sans', sans-serif",
                  }}
                >
                  Save
                </button>
                <button
                  onClick={() => {
                    setShowCategoryForm(false);
                    setNewCategory("");
                  }}
                  style={{
                    background: "none",
                    border: "1px solid rgba(255,255,255,0.1)",
                    color: "#8892A4",
                    padding: "8px 16px",
                    borderRadius: "6px",
                    cursor: "pointer",
                    fontSize: "13px",
                    fontFamily: "'DM Sans', sans-serif",
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="panel">
            <div className="panel-header">
              <div className="panel-title">Your Categories</div>
              <div className="panel-count">{categories.length} total</div>
            </div>
            {categories.length === 0 ? (
              <div className="empty-state">
                No categories yet — add one above
              </div>
            ) : (
              categories.map((cat, i) => (
                <div className="row-item" key={i}>
                  <div className="row-name">{cat.name}</div>
                  <button
                    onClick={() => deleteCategory(cat.id)}
                    style={{
                      background: "none",
                      border: "1px solid rgba(255,255,255,0.1)",
                      color: "#FC8181",
                      padding: "4px 10px",
                      borderRadius: "6px",
                      cursor: "pointer",
                      fontSize: "11px",
                      fontFamily: "'DM Sans', sans-serif",
                    }}
                  >
                    Delete
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      );
    }

    if (activeNav === "accounts") {
      return (
        <div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "24px",
            }}
          >
            <h2
              style={{
                fontFamily: "'Inter', sans-serif",
                fontSize: "24px",
                fontWeight: "700",
                color: "#F2F0EB",
              }}
            >
              Accounts
            </h2>
            <button
              onClick={() => {
                setEditingAccount(null);
                setAccountName("");
                setBankName("");
                setLastFour("");
                setAccountType("checking");
                setCurrentBalance("");
                setIsPrimary(false);
                setIsAccumulating(false);
                setAccumulationTarget("");
                setAccumulationCurrent("");
                setAccDueDay("");
                setResetType("manual");
                setResetDay("");
                setShowAccountForm(true);
              }}
              style={{
                background: "#6C63FF",
                border: "none",
                color: "#0C0E14",
                padding: "8px 16px",
                borderRadius: "8px",
                cursor: "pointer",
                fontSize: "13px",
                fontWeight: "600",
                fontFamily: "'Inter', sans-serif",
              }}
            >
              + Add Account
            </button>
          </div>

          {showAccountForm && (
            <div className="panel" style={{ marginBottom: "16px" }}>
              <div className="panel-header">
                <div className="panel-title">New Account</div>
              </div>
              <div className="form-grid">
                <input
                  placeholder="Account name"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  style={{
                    background: "rgba(255,255,255,0.06)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    color: "#F2F0EB",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    fontSize: "13px",
                    fontFamily: "'Inter', sans-serif",
                  }}
                />
                <input
                  placeholder="Bank name"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  style={{
                    background: "rgba(255,255,255,0.06)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    color: "#F2F0EB",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    fontSize: "13px",
                    fontFamily: "'Inter', sans-serif",
                  }}
                />
                <input
                  placeholder="Last 4 digits"
                  value={lastFour}
                  onChange={(e) => setLastFour(e.target.value)}
                  style={{
                    background: "rgba(255,255,255,0.06)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    color: "#F2F0EB",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    fontSize: "13px",
                    fontFamily: "'Inter', sans-serif",
                  }}
                />
                <select
                  value={accountType}
                  onChange={(e) => { setAccountType(e.target.value); if (e.target.value === "savings") setIsPrimary(false); }}
                  style={{
                    background: "rgba(255,255,255,0.06)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    color: "#F2F0EB",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    fontSize: "13px",
                    fontFamily: "'Inter', sans-serif",
                  }}
                >
                  <option value="checking">Checking</option>
                  <option value="savings">Savings</option>
                </select>
                {plaidConnected ? (
                  <div style={{ fontSize: "12px", color: "#6C63FF", padding: "8px 0", fontFamily: "'Inter', sans-serif" }}>
                    Balance will be set automatically by Plaid on next sync.
                  </div>
                ) : (
                  <input
                    type="number"
                    placeholder="Current balance"
                    value={currentBalance}
                    onChange={(e) => setCurrentBalance(e.target.value)}
                    style={{
                      background: "rgba(255,255,255,0.06)",
                      border: "1px solid rgba(255,255,255,0.1)",
                      color: "#F2F0EB",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      fontSize: "13px",
                      fontFamily: "'Inter', sans-serif",
                    }}
                  />
                )}
                <div
                  style={{ display: "flex", alignItems: "center", gap: "8px" }}
                >
                  {accountType !== "savings" && (<>
                  <label
                    style={{
                      color: "rgba(255,255,255,0.6)",
                      fontSize: "13px",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={isPrimary}
                      onChange={(e) => setIsPrimary(e.target.checked)}
                    />
                    Primary checking
                  </label>
                  <div style={{ fontSize: "11px", color: "#8B8FA8", marginTop: "2px", gridColumn: "1 / -1" }}>
                    Your one main spending account — the balance "Available Now" reflects. Marking this clears Primary on your other accounts. (Savings accounts add up automatically in the Savings total.)
                  </div>
                  </>)}
                  <label
                    style={{
                      color: "rgba(255,255,255,0.6)",
                      fontSize: "13px",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={isAccumulating}
                      onChange={(e) => setIsAccumulating(e.target.checked)}
                    />
                    Accumulating
                  </label>
                </div>
                {isAccumulating && (
                  <>
                    <input
                      type="number"
                      placeholder="Savings target (e.g. 2500)"
                      value={accumulationTarget}
                      onChange={(e) => setAccumulationTarget(e.target.value)}
                      style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#F2F0EB", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }}
                    />
                    <input
                      type="number"
                      placeholder="Due day of month (e.g. 1 for the 1st)"
                      value={accDueDay}
                      onChange={(e) => setAccDueDay(e.target.value)}
                      min="1" max="31"
                      style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#F2F0EB", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }}
                    />
                  </>
                )}
              </div>
              <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
                <button
                  onClick={async () => {
                    if (!accountName || !bankName || !lastFour) {
                      alert("Please fill in all required fields.");
                      return;
                    }
                    if (isAccumulating && (!accumulationTarget || !accDueDay)) {
                      alert("Saving accounts require a savings target and due day of month.");
                      return;
                    }
                    const { data: savedAccount, error } = await supabase
                      .from("accounts")
                      .insert({
                        household_id: household.id,
                        name: accountName,
                        bank_name: bankName,
                        last_four: lastFour,
                        account_type: accountType,
                        current_balance: parseFloat(currentBalance) || 0,
                        is_primary: isPrimary,
                        is_accumulating: isAccumulating,
                        accumulation_target: accumulationTarget ? parseFloat(accumulationTarget) : null,
                        accumulation_current: 0,
                        due_day: isAccumulating && accDueDay ? parseInt(accDueDay) : null,
                        reset_type: resetType,
                        reset_day: resetDay ? parseInt(resetDay) : null,
                      })
                      .select()
                      .single();
                    if (error) {
                      console.log("Error:", error.message);
                      return;
                    }
                    // Only one account can be primary — clear it on the others.
                    if (isPrimary) {
                      await supabase
                        .from("accounts")
                        .update({ is_primary: false })
                        .eq("household_id", household.id)
                        .neq("id", savedAccount.id);
                    }
                    setAccounts([
                      ...accounts.map((a) => (isPrimary ? { ...a, is_primary: false } : a)),
                      savedAccount,
                    ]);
                    setAccountName("");
                    setBankName("");
                    setLastFour("");
                    setAccountType("checking");
                    setCurrentBalance("");
                    setIsPrimary(false);
                    setIsAccumulating(false);
                    setAccumulationTarget("");
                    setAccumulationCurrent("");
                    setAccDueDay("");
                    setShowAccountForm(false);
                  }}
                  style={{
                    background: "#6C63FF",
                    border: "none",
                    color: "#0C0E14",
                    padding: "8px 16px",
                    borderRadius: "6px",
                    cursor: "pointer",
                    fontSize: "13px",
                    fontWeight: "600",
                    fontFamily: "'Inter', sans-serif",
                  }}
                >
                  Save Account
                </button>
                <button
                  onClick={() => setShowAccountForm(false)}
                  style={{
                    background: "none",
                    border: "1px solid rgba(255,255,255,0.1)",
                    color: "rgba(255,255,255,0.5)",
                    padding: "8px 16px",
                    borderRadius: "6px",
                    cursor: "pointer",
                    fontSize: "13px",
                    fontFamily: "'Inter', sans-serif",
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="panel">
            <div className="panel-header">
              <div className="panel-title">Your Accounts</div>
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                {plaidConnected && (
                  <button
                    onClick={() => syncPlaidBalances(household?.id)}
                    disabled={plaidSyncing}
                    style={{ background: "none", border: "none", color: plaidSyncing ? "#5C6080" : "#6C63FF", cursor: plaidSyncing ? "default" : "pointer", fontSize: "12px", fontWeight: "600", fontFamily: "'Inter', sans-serif", padding: 0 }}
                  >
                    {plaidSyncing ? "Syncing..." : plaidLastSynced ? `Synced ${plaidLastSynced.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Sync Balances"}
                  </button>
                )}
                {/* Always available so a user can link another bank even after the first is connected */}
                <PlaidConnectButton userId={userId} label={plaidConnected ? "+ Add Bank" : "+ Connect Bank"} onSuccess={() => { setPlaidConnected(true); if (household?.id) syncPlaidBalances(household.id); }} />
                <div className="panel-count">{accounts.length} total</div>
              </div>
            </div>
            {accounts.length === 0 ? (
              <div className="empty-state">No accounts added yet</div>
            ) : (
              [...accounts].sort((a, b) => a.name.localeCompare(b.name)).map((acct, i) => (
                <div key={i}>
                  <div className="row-item">
                    <div>
                      <div className="row-name">
                        {acct.name}
                        {acct.is_primary && (
                          <span className="tag">Primary</span>
                        )}
                        {acct.is_accumulating && (
                          <span className="tag">Accumulating</span>
                        )}
                      </div>
                      <div className="row-sub">
                        {acct.bank_name} ···{acct.last_four} ·{" "}
                        {acct.account_type}
                      </div>
                      {acct.is_accumulating && acct.accumulation_target > 0 && (
                        <>
                          <div className="accumulating-bar">
                            <div
                              className="accumulating-fill"
                              style={{
                                width: `${Math.min(100, ((acct.accumulation_current || 0) / acct.accumulation_target) * 100)}%`,
                              }}
                            />
                          </div>
                          <div
                            style={{
                              fontSize: "10px",
                              color: "#8B8FA8",
                              marginTop: "4px",
                            }}
                          >
                            ${fmt(acct.accumulation_current || 0)} of $
                            {fmt(acct.accumulation_target)}
                          </div>
                        </>
                      )}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      {!plaidConnected && quickEditAccountId === acct.id ? (
                        <input
                          type="number"
                          value={quickEditBalance}
                          onChange={(e) => setQuickEditBalance(e.target.value)}
                          onBlur={() =>
                            updateAccountBalance(acct.id, quickEditBalance)
                          }
                          autoFocus
                                  onFocus={(e) => e.target.select()}
                          style={{
                            background: "#2D2B45",
                            border: "1px solid #6C63FF",
                            color: "#F0F6FC",
                            padding: "4px 8px",
                            borderRadius: "6px",
                            fontSize: "14px",
                            fontFamily: "'DM Mono', monospace",
                            width: "100px",
                            textAlign: "right",
                          }}
                        />
                      ) : (
                        <div style={{ textAlign: "right" }}>
                          <div
                            className="row-amount"
                            onClick={() => {
                              if (plaidConnected) return;
                              setQuickEditAccountId(acct.id);
                              setQuickEditBalance(acct.current_balance ?? "");
                            }}
                            style={{ cursor: plaidConnected ? "default" : "pointer" }}
                            title={plaidConnected ? "" : "Click to edit"}
                          >
                            ${fmt(acct.current_balance)}
                          </div>
                          {plaidConnected && (
                            <div style={{ fontSize: "10px", color: "#6C63FF", marginTop: "2px" }}>via Plaid</div>
                          )}
                        </div>
                      )}
                      <button
                        onClick={() => {
                          if (editingAccount?.id === acct.id) {
                            setEditingAccount(null);
                          } else {
                            setEditingAccount(acct);
                            setAccountName(acct.name);
                            setBankName(acct.bank_name);
                            setLastFour(acct.last_four);
                            setAccountType(acct.account_type);
                            setCurrentBalance(acct.current_balance ?? "");
                            setIsPrimary(acct.is_primary);
                            setIsAccumulating(acct.is_accumulating);
                            setAccumulationTarget(acct.accumulation_target || "");
                            setAccumulationCurrent(acct.accumulation_current || "");
                            setAccDueDay(acct.due_day || "");
                            setResetType(acct.reset_type || "manual");
                            setResetDay(acct.reset_day || "");
                            setMinimumBuffer(acct.minimum_buffer || "");
                          }
                        }}
                        style={{
                          background: "none",
                          border: "1px solid rgba(255,255,255,0.1)",
                          color: "#8B8FA8",
                          padding: "4px 10px",
                          borderRadius: "6px",
                          cursor: "pointer",
                          fontSize: "11px",
                          fontFamily: "'Inter', sans-serif",
                        }}
                      >
                        {editingAccount?.id === acct.id ? "Cancel" : "Edit"}
                      </button>
                      {confirmDeleteAccountId === acct.id ? (
                        <>
                          <button
                            onClick={() => {
                              deleteAccount(acct.id);
                              setConfirmDeleteAccountId(null);
                            }}
                            style={{
                              background: "none",
                              border: "1px solid #F87171",
                              color: "#F87171",
                              padding: "4px 10px",
                              borderRadius: "6px",
                              cursor: "pointer",
                              fontSize: "11px",
                              fontFamily: "'Inter', sans-serif",
                            }}
                          >
                            Confirm
                          </button>
                          <button
                            onClick={() => setConfirmDeleteAccountId(null)}
                            style={{
                              background: "none",
                              border: "1px solid rgba(255,255,255,0.1)",
                              color: "#8B8FA8",
                              padding: "4px 10px",
                              borderRadius: "6px",
                              cursor: "pointer",
                              fontSize: "11px",
                              fontFamily: "'Inter', sans-serif",
                            }}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={() => setConfirmDeleteAccountId(acct.id)}
                          style={{
                            background: "none",
                            border: "1px solid rgba(255,255,255,0.1)",
                            color: "#F87171",
                            padding: "4px 10px",
                            borderRadius: "6px",
                            cursor: "pointer",
                            fontSize: "11px",
                            fontFamily: "'Inter', sans-serif",
                          }}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>

                  {editingAccount?.id === acct.id && (
                    <div
                      style={{
                        background: "#13111F",
                        border: "1px solid rgba(108,99,255,0.3)",
                        borderRadius: "8px",
                        padding: "16px",
                        margin: "8px 0 4px",
                      }}
                    >
                      <div className="form-grid">
                        <input
                          placeholder="Account name"
                          value={accountName}
                          onChange={(e) => setAccountName(e.target.value)}
                          style={{
                            background: "#2D2B45",
                            border: "1px solid rgba(255,255,255,0.1)",
                            color: "#F0F6FC",
                            padding: "8px 12px",
                            borderRadius: "6px",
                            fontSize: "13px",
                            fontFamily: "'Inter', sans-serif",
                          }}
                        />
                        <input
                          placeholder="Bank name"
                          value={bankName}
                          onChange={(e) => setBankName(e.target.value)}
                          style={{
                            background: "#2D2B45",
                            border: "1px solid rgba(255,255,255,0.1)",
                            color: "#F0F6FC",
                            padding: "8px 12px",
                            borderRadius: "6px",
                            fontSize: "13px",
                            fontFamily: "'Inter', sans-serif",
                          }}
                        />
                        <input
                          placeholder="Last 4 digits"
                          value={lastFour}
                          onChange={(e) => setLastFour(e.target.value)}
                          style={{
                            background: "#2D2B45",
                            border: "1px solid rgba(255,255,255,0.1)",
                            color: "#F0F6FC",
                            padding: "8px 12px",
                            borderRadius: "6px",
                            fontSize: "13px",
                            fontFamily: "'Inter', sans-serif",
                          }}
                        />
                        <select
                          value={accountType}
                          onChange={(e) => { setAccountType(e.target.value); if (e.target.value === "savings") setIsPrimary(false); }}
                          style={{
                            background: "#2D2B45",
                            border: "1px solid rgba(255,255,255,0.1)",
                            color: "#F0F6FC",
                            padding: "8px 12px",
                            borderRadius: "6px",
                            fontSize: "13px",
                            fontFamily: "'Inter', sans-serif",
                          }}
                        >
                          <option value="checking">Checking</option>
                          <option value="savings">Savings</option>
                        </select>
                        {plaidConnected && (
                          <div style={{ fontSize: "12px", color: "#6C63FF", padding: "8px 0", fontFamily: "'Inter', sans-serif" }}>
                            Balance is managed by Plaid — sync to update.
                          </div>
                        )}
                        {!plaidConnected && <input
                          type="number"
                          placeholder="Current balance"
                          value={currentBalance}
                          onChange={(e) => setCurrentBalance(e.target.value)}
                          style={{
                            background: "#2D2B45",
                            border: "1px solid rgba(255,255,255,0.1)",
                            color: "#F0F6FC",
                            padding: "8px 12px",
                            borderRadius: "6px",
                            fontSize: "13px",
                            fontFamily: "'Inter', sans-serif",
                          }}
                        />}
                        <input
                          type="number"
                          placeholder="Minimum buffer (e.g. 100)"
                          value={minimumBuffer}
                          onChange={(e) => setMinimumBuffer(e.target.value)}
                          style={{
                            background: "#2D2B45",
                            border: "1px solid rgba(255,255,255,0.1)",
                            color: "#F0F6FC",
                            padding: "8px 12px",
                            borderRadius: "6px",
                            fontSize: "13px",
                            fontFamily: "'Inter', sans-serif",
                          }}
                        />
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "16px",
                            gridColumn: "1 / -1",
                          }}
                        >
                          {accountType !== "savings" && (<>
                          <label
                            style={{
                              color: "#8B8FA8",
                              fontSize: "13px",
                              display: "flex",
                              alignItems: "center",
                              gap: "6px",
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={isPrimary}
                              onChange={(e) => setIsPrimary(e.target.checked)}
                            />
                            Primary checking
                          </label>
                          <div style={{ fontSize: "11px", color: "#8B8FA8", marginTop: "2px", gridColumn: "1 / -1" }}>
                            Your one main spending account — the balance "Available Now" reflects. Marking this clears Primary on your other accounts. (Savings accounts add up automatically in the Savings total.)
                          </div>
                          </>)}
                          <label
                            style={{
                              color: "#8B8FA8",
                              fontSize: "13px",
                              display: "flex",
                              alignItems: "center",
                              gap: "6px",
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={isAccumulating}
                              onChange={(e) =>
                                setIsAccumulating(e.target.checked)
                              }
                            />
                            Accumulating
                          </label>
                        </div>
                        {isAccumulating && (
                          <>
                            <input
                              type="number"
                              placeholder="Savings target (e.g. 2500)"
                              value={accumulationTarget}
                              onChange={(e) => setAccumulationTarget(e.target.value)}
                              style={{ background: "#2D2B45", border: "1px solid rgba(255,255,255,0.1)", color: "#F0F6FC", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }}
                            />
                            <input
                              type="number"
                              placeholder="Due day of month (e.g. 1 for the 1st)"
                              value={accDueDay}
                              onChange={(e) => setAccDueDay(e.target.value)}
                              min="1" max="31"
                              style={{ background: "#2D2B45", border: "1px solid rgba(255,255,255,0.1)", color: "#F0F6FC", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }}
                            />
                            <input
                              type="number"
                              placeholder="Amount accumulated so far"
                              value={accumulationCurrent}
                              onChange={(e) =>
                                setAccumulationCurrent(e.target.value)
                              }
                              style={{
                                background: "#2D2B45",
                                border: "1px solid rgba(255,255,255,0.1)",
                                color: "#F0F6FC",
                                padding: "8px 12px",
                                borderRadius: "6px",
                                fontSize: "13px",
                                fontFamily: "'Inter', sans-serif",
                              }}
                            />
                          </>
                        )}
                      </div>
                      <div
                        style={{
                          display: "flex",
                          gap: "8px",
                          marginTop: "12px",
                        }}
                      >
                        <button
                          onClick={updateAccount}
                          disabled={isSaving}
                          style={{
                            background: isSaving ? "#4a4470" : "#6C63FF",
                            border: "none",
                            color: "#F0F6FC",
                            padding: "8px 16px",
                            borderRadius: "6px",
                            cursor: isSaving ? "not-allowed" : "pointer",
                            fontSize: "13px",
                            fontWeight: "600",
                            fontFamily: "'Inter', sans-serif",
                          }}
                        >
                          {isSaving ? "Saving..." : "Save Changes"}
                        </button>
                        <button
                          onClick={() => setEditingAccount(null)}
                          style={{
                            background: "none",
                            border: "1px solid rgba(255,255,255,0.1)",
                            color: "#8B8FA8",
                            padding: "8px 16px",
                            borderRadius: "6px",
                            cursor: "pointer",
                            fontSize: "13px",
                            fontFamily: "'Inter', sans-serif",
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {plaidReconnectNeeded && (
            <div style={{ marginTop: "12px", padding: "10px 12px", background: "rgba(251,191,36,0.08)", border: "1px solid rgba(251,191,36,0.3)", borderRadius: "8px" }}>
              <div style={{ fontSize: "12px", color: "#FBBF24", marginBottom: "8px", fontFamily: "'Inter', sans-serif" }}>
                ⚠️ Your bank connection has expired. Please reconnect to resume syncing.
              </div>
              <PlaidConnectButton userId={userId} updateMode={true} onSuccess={() => { setPlaidReconnectNeeded(false); setPlaidConnected(true); if (household?.id) syncPlaidBalances(household.id); }} />
            </div>
          )}
        </div>
      );
    }

    if (activeNav === "income") {
      return (
        <div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "24px",
            }}
          >
            <h2 style={{ fontFamily: "'Syne', sans-serif", fontSize: "24px" }}>
              Income
            </h2>
            <button
              onClick={() => {
                setShowIncomeForm(true);
                setEditingIncome(null);
                setIncomeName("");
                setIncomeOwner("joint");
                setIncomeType("salary");
                setIncomeFrequency("biweekly");
                setFixedAmount("");
                setNextPayDate("");
                setDepositAccountId("");
              }}
              style={{
                background: "#6C63FF",
                border: "none",
                color: "#0F1218",
                padding: "8px 16px",
                borderRadius: "8px",
                cursor: "pointer",
                fontSize: "13px",
                fontWeight: "600",
                fontFamily: "'DM Sans', sans-serif",
              }}
            >
              + Add Income
            </button>
          </div>

          {showIncomeForm && (
            <div className="panel" style={{ marginBottom: "16px" }}>
              <div className="panel-header">
                <div className="panel-title">New Income</div>
              </div>
              <div className="form-grid">
                <input
                  placeholder="Income name"
                  value={incomeName}
                  onChange={(e) => setIncomeName(e.target.value)}
                  style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#F2F0EB", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }}
                />
                <input
                  type="number"
                  placeholder="Amount"
                  value={fixedAmount}
                  onChange={(e) => setFixedAmount(e.target.value)}
                  style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#F2F0EB", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }}
                />
                <select
                  value={incomeOwner}
                  onChange={(e) => setIncomeOwner(e.target.value)}
                  style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#F2F0EB", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }}
                >
                  <option value="joint">Joint</option>
                  <option value="mine">Mine</option>
                  <option value="partner">Partner</option>
                </select>
                <select
                  value={incomeType}
                  onChange={(e) => setIncomeType(e.target.value)}
                  style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#F2F0EB", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }}
                >
                  <option value="salary">Salary</option>
                  <option value="benefits">Benefits</option>
                  <option value="fixed">Fixed</option>
                  <option value="variable">Variable</option>
                </select>
                <select
                  value={incomeFrequency}
                  onChange={(e) => setIncomeFrequency(e.target.value)}
                  style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#F2F0EB", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }}
                >
                  <option value="biweekly">Biweekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="weekly">Weekly</option>
                </select>
                <select
                  value={depositAccountId}
                  onChange={(e) => setDepositAccountId(e.target.value)}
                  style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#F2F0EB", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }}
                >
                  <option value="">Which account does this deposit into?</option>
                  {accounts.map((acct, i) => (
                    <option key={i} value={acct.id}>{acct.name}</option>
                  ))}
                </select>
                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={{ color: "rgba(255,255,255,0.6)", fontSize: "11px", letterSpacing: "0.1em", textTransform: "uppercase", display: "block", marginBottom: "6px" }}>
                    Next Deposit Date
                  </label>
                  <input
                    type="date"
                    value={nextPayDate}
                    onChange={(e) => setNextPayDate(e.target.value)}
                    style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#F2F0EB", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif", width: "100%" }}
                  />
                </div>
              </div>
              <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
                <button
                  onClick={addIncome}
                  disabled={isSaving}
                  style={{ background: isSaving ? "#4a4470" : "#6C63FF", border: "none", color: "#F0F6FC", padding: "8px 16px", borderRadius: "6px", cursor: isSaving ? "not-allowed" : "pointer", fontSize: "13px", fontWeight: "600", fontFamily: "'Inter', sans-serif" }}
                >
                  {isSaving ? "Saving..." : "Add Income"}
                </button>
                <button
                  onClick={() => setShowIncomeForm(false)}
                  style={{ background: "none", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.6)", padding: "8px 16px", borderRadius: "6px", cursor: "pointer", fontSize: "13px", fontFamily: "'Inter', sans-serif" }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {(() => {
            const monthlyIncomeTotal = income
              .filter(i => i.is_active !== false && i.fixed_amount)
              .reduce((sum, i) => sum + (i.fixed_amount || 0) * incMult(i.frequency), 0);
            return (
              <div style={{ marginBottom: "16px" }}>
                <div className="panel" style={{ margin: 0 }}>
                  <div style={{ fontSize: "11px", color: "#8B8FA8", fontFamily: "'Inter', sans-serif", marginBottom: "4px", textTransform: "uppercase", letterSpacing: "0.06em" }}>Total Monthly Income</div>
                  <div style={{ fontSize: "22px", fontFamily: "'DM Mono', monospace", color: "#4ADE80", fontWeight: "600" }}>${fmt(monthlyIncomeTotal)}</div>
                  <div style={{ fontSize: "11px", color: "#8B8FA8", fontFamily: "'Inter', sans-serif", marginTop: "4px" }}>est. per month across all sources</div>
                </div>
              </div>
            );
          })()}

          <div className="panel">
            <div className="panel-header">
              <div className="panel-title">Income Sources</div>
            </div>
            {income.length === 0 ? (
              <div className="empty-state">No income sources added yet</div>
            ) : (
              [...income]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((inc, i) => (
                  <div key={i}>
                    <div className="row-item">
                      <div>
                        <div className="row-name">{inc.name}</div>
                        <div className="row-sub">
                          {inc.owner} · {inc.frequency} · {inc.type}
                        </div>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                        }}
                      >
                        {quickEditIncomeId === inc.id ? (
                          <input
                            type="number"
                            value={quickEditIncomeAmount}
                            onChange={(e) => setQuickEditIncomeAmount(e.target.value)}
                            onBlur={() => updateIncomeAmount(inc.id, quickEditIncomeAmount)}
                            onKeyDown={(e) => { if (e.key === "Enter") updateIncomeAmount(inc.id, quickEditIncomeAmount); if (e.key === "Escape") setQuickEditIncomeId(null); }}
                            autoFocus
                            onFocus={(e) => e.target.select()}
                            style={{
                              background: "#2D2B45",
                              border: "1px solid #6C63FF",
                              color: "#F0F6FC",
                              padding: "4px 8px",
                              borderRadius: "6px",
                              fontSize: "14px",
                              fontFamily: "'DM Mono', monospace",
                              width: "100px",
                              textAlign: "right",
                            }}
                          />
                        ) : (
                          <div
                            className="row-amount"
                            onClick={() => {
                              setQuickEditIncomeId(inc.id);
                              setQuickEditIncomeAmount(inc.fixed_amount || "");
                            }}
                            style={{ cursor: "pointer" }}
                            title="Click to edit"
                          >
                            ${fmt(inc.fixed_amount)}
                          </div>
                        )}
                        <button
                          onClick={() => {
                            if (editingIncome?.id === inc.id) {
                              setEditingIncome(null);
                            } else {
                              setEditingIncome(inc);
                              setShowIncomeForm(false);
                              setIncomeName(inc.name);
                              setIncomeOwner(inc.owner || "joint");
                              setIncomeType(inc.type);
                              setIncomeFrequency(inc.frequency);
                              setFixedAmount(inc.fixed_amount || "");
                              setNextPayDate(inc.next_pay_date || "");
                              setDepositAccountId(inc.deposit_account_id || "");
                            }
                          }}
                          style={{
                            background: "none",
                            border: "1px solid rgba(255,255,255,0.1)",
                            color: "#8B8FA8",
                            padding: "4px 10px",
                            borderRadius: "6px",
                            cursor: "pointer",
                            fontSize: "11px",
                            fontFamily: "'Inter', sans-serif",
                          }}
                        >
                          {editingIncome?.id === inc.id ? "Cancel" : "Edit"}
                        </button>
                        {confirmDeleteIncomeId === inc.id ? (
                          <>
                            <button
                              onClick={() => {
                                deleteIncome(inc.id);
                                setConfirmDeleteIncomeId(null);
                              }}
                              style={{
                                background: "none",
                                border: "1px solid #F87171",
                                color: "#F87171",
                                padding: "4px 10px",
                                borderRadius: "6px",
                                cursor: "pointer",
                                fontSize: "11px",
                                fontFamily: "'Inter', sans-serif",
                              }}
                            >
                              Confirm
                            </button>
                            <button
                              onClick={() => setConfirmDeleteIncomeId(null)}
                              style={{
                                background: "none",
                                border: "1px solid rgba(255,255,255,0.1)",
                                color: "#8B8FA8",
                                padding: "4px 10px",
                                borderRadius: "6px",
                                cursor: "pointer",
                                fontSize: "11px",
                                fontFamily: "'Inter', sans-serif",
                              }}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => setConfirmDeleteIncomeId(inc.id)}
                            style={{
                              background: "none",
                              border: "1px solid rgba(255,255,255,0.1)",
                              color: "#F87171",
                              padding: "4px 10px",
                              borderRadius: "6px",
                              cursor: "pointer",
                              fontSize: "11px",
                              fontFamily: "'Inter', sans-serif",
                            }}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>

                    {editingIncome?.id === inc.id && (
                      <div
                        style={{
                          background: "#13111F",
                          border: "1px solid rgba(108,99,255,0.3)",
                          borderRadius: "8px",
                          padding: "16px",
                          margin: "8px 0 4px",
                        }}
                      >
                        <div className="form-grid">
                          <input
                            placeholder="Income name"
                            value={incomeName}
                            onChange={(e) => setIncomeName(e.target.value)}
                            style={{
                              background: "#2D2B45",
                              border: "1px solid rgba(255,255,255,0.1)",
                              color: "#F0F6FC",
                              padding: "8px 12px",
                              borderRadius: "6px",
                              fontSize: "13px",
                              fontFamily: "'Inter', sans-serif",
                            }}
                          />
                          <input
                            type="number"
                            placeholder="Amount"
                            value={fixedAmount}
                            onChange={(e) => setFixedAmount(e.target.value)}
                            style={{
                              background: "#2D2B45",
                              border: "1px solid rgba(255,255,255,0.1)",
                              color: "#F0F6FC",
                              padding: "8px 12px",
                              borderRadius: "6px",
                              fontSize: "13px",
                              fontFamily: "'Inter', sans-serif",
                            }}
                          />
                          <select
                            value={incomeOwner}
                            onChange={(e) => setIncomeOwner(e.target.value)}
                            style={{
                              background: "#2D2B45",
                              border: "1px solid rgba(255,255,255,0.1)",
                              color: "#F0F6FC",
                              padding: "8px 12px",
                              borderRadius: "6px",
                              fontSize: "13px",
                              fontFamily: "'Inter', sans-serif",
                            }}
                          >
                            <option value="joint">Joint</option>
                            {members.map((m, i) => (
                              <option key={i} value={m.name}>
                                {m.name}
                              </option>
                            ))}
                          </select>
                          <select
                            value={incomeType}
                            onChange={(e) => setIncomeType(e.target.value)}
                            style={{
                              background: "#2D2B45",
                              border: "1px solid rgba(255,255,255,0.1)",
                              color: "#F0F6FC",
                              padding: "8px 12px",
                              borderRadius: "6px",
                              fontSize: "13px",
                              fontFamily: "'Inter', sans-serif",
                            }}
                          >
                            <option value="salary">Salary</option>
                            <option value="hourly">Hourly</option>
                            <option value="benefits">Benefits</option>
                            <option value="fixed">Fixed</option>
                            <option value="variable">Variable</option>
                          </select>
                          <select
                            value={incomeFrequency}
                            onChange={(e) => setIncomeFrequency(e.target.value)}
                            style={{
                              background: "#2D2B45",
                              border: "1px solid rgba(255,255,255,0.1)",
                              color: "#F0F6FC",
                              padding: "8px 12px",
                              borderRadius: "6px",
                              fontSize: "13px",
                              fontFamily: "'Inter', sans-serif",
                            }}
                          >
                            <option value="biweekly">Biweekly</option>
                            <option value="monthly">Monthly</option>
                            <option value="weekly">Weekly</option>
                          </select>
                          <select
                            value={depositAccountId}
                            onChange={(e) =>
                              setDepositAccountId(e.target.value)
                            }
                            style={{
                              background: "#2D2B45",
                              border: "1px solid rgba(255,255,255,0.1)",
                              color: "#F0F6FC",
                              padding: "8px 12px",
                              borderRadius: "6px",
                              fontSize: "13px",
                              fontFamily: "'Inter', sans-serif",
                            }}
                          >
                            <option value="">
                              Which account does this deposit into?
                            </option>
                            {accounts.map((acct, i) => (
                              <option key={i} value={acct.id}>
                                {acct.name}
                              </option>
                            ))}
                          </select>
                          <div style={{ gridColumn: "1 / -1" }}>
                            <label
                              style={{
                                color: "#8B8FA8",
                                fontSize: "11px",
                                letterSpacing: "0.1em",
                                textTransform: "uppercase",
                                display: "block",
                                marginBottom: "6px",
                              }}
                            >
                              Next Deposit Date
                            </label>
                            <input
                              type="date"
                              value={nextPayDate}
                              onChange={(e) => setNextPayDate(e.target.value)}
                              style={{
                                background: "#2D2B45",
                                border: "1px solid rgba(255,255,255,0.1)",
                                color: "#F0F6FC",
                                padding: "8px 12px",
                                borderRadius: "6px",
                                fontSize: "13px",
                                fontFamily: "'Inter', sans-serif",
                                width: "100%",
                              }}
                            />
                          </div>
                        </div>
                        <div
                          style={{
                            display: "flex",
                            gap: "8px",
                            marginTop: "12px",
                          }}
                        >
                          <button
                            onClick={updateIncome}
                            disabled={isSaving}
                            style={{
                              background: isSaving ? "#4a4470" : "#6C63FF",
                              border: "none",
                              color: "#F0F6FC",
                              padding: "8px 16px",
                              borderRadius: "6px",
                              cursor: isSaving ? "not-allowed" : "pointer",
                              fontSize: "13px",
                              fontWeight: "600",
                              fontFamily: "'Inter', sans-serif",
                            }}
                          >
                            {isSaving ? "Saving..." : "Save Changes"}
                          </button>
                          <button
                            onClick={() => setEditingIncome(null)}
                            style={{
                              background: "none",
                              border: "1px solid rgba(255,255,255,0.1)",
                              color: "#8B8FA8",
                              padding: "8px 16px",
                              borderRadius: "6px",
                              cursor: "pointer",
                              fontSize: "13px",
                              fontFamily: "'Inter', sans-serif",
                            }}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))
            )}
          </div>
        </div>
      );
    }

    if (activeNav === "bills") {
      return (
        <div style={{ maxWidth: "920px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "24px",
            }}
          >
            <h2 style={{ fontFamily: "'Syne', sans-serif", fontSize: "24px" }}>
              Bills &amp; Transfers
            </h2>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {[{ transfer: false, label: "+ Add Bill", bg: "#6C63FF" }, { transfer: true, label: "+ Add Transfer", bg: "rgba(56,189,248,0.14)", color: "#38BDF8", border: "1px solid rgba(56,189,248,0.4)" }].map((opt) => (
                <button
                  key={opt.label}
                  onClick={() => {
                    const primaryAcct = accounts.find((a) => a.is_primary && !a.is_accumulating && a.account_type !== "savings") || accounts.find((a) => a.is_primary) || accounts[0];
                    setShowBillForm(true);
                    setShowAdvancedBill(false);
                    setEditingBill(null);
                    setBillName("");
                    setBillAmount("");
                    setDueDay("");
                    setBillDueDate("");
                    setBillStartDate("");
                    // Transfers come out of your main account by default and the
                    // "method" is just the transfer itself — so neither is asked.
                    setPaymentMethod(opt.transfer ? "transfer" : "");
                    setBillCategory("");
                    setBillOwner("joint");
                    setBillAccountId(opt.transfer ? (primaryAcct?.id || "") : "");
                    setIsVariable(false);
                    setBillFrequency(opt.transfer ? "payday" : "");
                    setBillDueDay2("");
                    setIsBillAccumulating(false);
                    setIsTransferItem(opt.transfer);
                    setTransferToAccountId("");
                  }}
                  style={{
                    background: opt.bg,
                    border: opt.border || "none",
                    color: opt.color || "#0F1218",
                    padding: "8px 16px",
                    borderRadius: "8px",
                    cursor: "pointer",
                    fontSize: "13px",
                    fontWeight: "600",
                    fontFamily: "'DM Sans', sans-serif",
                    whiteSpace: "nowrap",
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {showBillForm && (
            <div className="panel" style={{ marginBottom: "16px" }}>
              <div className="panel-header">
                <div className="panel-title">{isTransferItem ? "New Transfer" : "New Bill"}</div>
              </div>
              {!isTransferItem && billTypeToggle()}
              <div className="form-grid">
                <input
                  placeholder={isTransferItem ? "What for? (Food, Gas, Savings…)" : "Bill name"}
                  value={billName}
                  onChange={(e) => setBillName(e.target.value)}
                  style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#F2F0EB", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }}
                />
                <div style={{ display: "flex", alignItems: "center", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "6px", padding: "0 12px" }}>
                  <span style={{ color: "#8B8FA8", fontSize: "13px" }}>$</span>
                  <input
                    type="number"
                    placeholder="Amount"
                    value={billAmount}
                    onChange={(e) => setBillAmount(e.target.value)}
                    onFocus={(e) => e.target.select()}
                    style={{ background: "none", border: "none", outline: "none", color: "#F2F0EB", padding: "8px 6px", fontSize: "13px", fontFamily: "'Inter', sans-serif", width: "100%" }}
                  />
                </div>
                <select
                  value={billFrequency}
                  onChange={(e) => { setBillFrequency(e.target.value); if (e.target.value !== "semi-monthly") setBillDueDay2(""); }}
                  style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#F2F0EB", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }}
                >
                  <option value="" disabled>Frequency</option>
                  <option value="monthly">Monthly</option>
                  <option value="semi-monthly">Semi-monthly (2 due dates)</option>
                  <option value="biweekly">Biweekly</option>
                  <option value="payday">Each pay period</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="annually">Annually</option>
                  <option value="one-time">One-time payment</option>
                </select>
                {billFrequency === "one-time" && (
                  <div style={{ display: "flex", alignItems: "center", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "6px", padding: "0 12px" }}>
                    <span style={{ color: "#8B8FA8", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.04em", whiteSpace: "nowrap", marginRight: "8px" }}>Date</span>
                    <input
                      type="date"
                      value={billDueDate}
                      onChange={(e) => setBillDueDate(e.target.value)}
                      style={{ background: "none", border: "none", outline: "none", color: "#F2F0EB", padding: "8px 0", fontSize: "13px", fontFamily: "'Inter', sans-serif", width: "100%", colorScheme: "dark" }}
                    />
                  </div>
                )}
                {(billFrequency || "monthly") !== "payday" && billFrequency !== "one-time" && (
                  <div style={{ display: "flex", alignItems: "center", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "6px", padding: "0 12px" }}>
                    <span style={{ color: "#8B8FA8", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.04em", whiteSpace: "nowrap", marginRight: "8px" }}>
                      {(billFrequency || "monthly") === "semi-monthly" ? "1st due" : "Due day"}
                    </span>
                    <input
                      type="number"
                      min="1"
                      max="31"
                      placeholder="1–31"
                      value={dueDay}
                      onChange={(e) => setDueDay(e.target.value)}
                      onFocus={(e) => e.target.select()}
                      style={{ background: "none", border: "none", outline: "none", color: "#F2F0EB", padding: "8px 0", fontSize: "13px", fontFamily: "'Inter', sans-serif", width: "100%" }}
                    />
                  </div>
                )}
                {billFrequency === "semi-monthly" && (
                  <input
                    type="number"
                    placeholder="2nd due day"
                    value={billDueDay2}
                    onChange={(e) => setBillDueDay2(e.target.value)}
                    style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#F2F0EB", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }}
                  />
                )}
                {showAdvancedBill && billFrequency !== "one-time" && (
                  <div style={{ display: "flex", alignItems: "center", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "6px", padding: "0 12px" }} title="Leave blank if this bill is already active. Set a date to start it in the future — e.g. a new savings transfer beginning next month.">
                    <span style={{ color: "#8B8FA8", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.04em", whiteSpace: "nowrap", marginRight: "8px" }}>Starts on</span>
                    <input
                      type="date"
                      value={billStartDate}
                      onChange={(e) => setBillStartDate(e.target.value)}
                      style={{ background: "none", border: "none", outline: "none", color: "#F2F0EB", padding: "8px 0", fontSize: "13px", fontFamily: "'Inter', sans-serif", width: "100%", colorScheme: "dark" }}
                    />
                  </div>
                )}
                {(billFrequency === "quarterly" || billFrequency === "annually") && (
                  <select
                    value={billDueMonth}
                    onChange={(e) => setBillDueMonth(e.target.value)}
                    style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#F2F0EB", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }}
                  >
                    <option value="" disabled>{billFrequency === "quarterly" ? "First due month" : "Due month"}</option>
                    {["January","February","March","April","May","June","July","August","September","October","November","December"].map((m, i) => (
                      <option key={i} value={i + 1}>{m}</option>
                    ))}
                  </select>
                )}
                {!isTransferItem && showAdvancedBill && (
                <select
                  value={billCategory}
                  onChange={(e) => setBillCategory(e.target.value)}
                  style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#F2F0EB", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }}
                >
                  <option value="">Select category</option>
                  {(categories.length > 0 ? categories : DEFAULT_CATEGORIES).map((cat, i) => (
                    <option key={i} value={cat.name}>{cat.name}</option>
                  ))}
                </select>
                )}
                <select
                  value={isTransferItem ? transferToAccountId : billAccountId}
                  onChange={(e) => (isTransferItem ? setTransferToAccountId(e.target.value) : setBillAccountId(e.target.value))}
                  style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#F2F0EB", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }}
                >
                  <option value="">{isTransferItem ? "Transfer to which account?" : isBillAccumulating ? "Transfer from which account?" : "Which account pays this?"}</option>
                  {accounts.map((acct, i) => (
                    <option key={i} value={acct.id}>{acct.name}{isTransferItem && (acct.is_accumulating ? " (goal)" : acct.account_type === "savings" ? " (savings)" : "")}</option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => setShowAdvancedBill((v) => !v)}
                style={{ alignSelf: "flex-start", background: "none", border: "none", color: "#8B8FA8", cursor: "pointer", fontSize: "12px", fontFamily: "'Inter', sans-serif", padding: "2px 0", marginTop: "2px", display: "flex", alignItems: "center", gap: "4px" }}
              >
                {showAdvancedBill ? "▾" : "▸"} Advanced options
                {!showAdvancedBill && <span style={{ opacity: 0.6 }}>· start date{!isTransferItem ? ", category, goals" : ""}</span>}
              </button>
              {!isTransferItem && showAdvancedBill && (
              <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", marginTop: "4px" }}>
                <input
                  type="checkbox"
                  checked={isBillAccumulating}
                  onChange={(e) => { setIsBillAccumulating(e.target.checked); if (!e.target.checked) setTransferToAccountId(""); }}
                />
                <span style={{ fontSize: "13px", color: "#8B8FA8" }}>This is a goal / sinking-fund contribution</span>
              </label>
              )}
              {isBillAccumulating && !isTransferItem && showAdvancedBill && (
                <select
                  value={transferToAccountId}
                  onChange={(e) => setTransferToAccountId(e.target.value)}
                  style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#F2F0EB", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }}
                >
                  <option value="">Save up in which account?</option>
                  {accounts.map((acct, i) => (
                    <option key={i} value={acct.id}>{acct.name}{acct.is_accumulating ? " (goal)" : acct.account_type === "savings" ? " (savings)" : ""}</option>
                  ))}
                </select>
              )}
              {billFormError && (
                <div style={{ fontSize: "13px", color: "#F87171", background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.2)", borderRadius: "6px", padding: "8px 12px", marginTop: "8px" }}>
                  {billFormError}
                </div>
              )}
              <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
                <button
                  onClick={addBill}
                  disabled={isSaving}
                  style={{ background: isSaving ? "#4a4470" : "#6C63FF", border: "none", color: "#F0F6FC", padding: "8px 16px", borderRadius: "6px", cursor: isSaving ? "not-allowed" : "pointer", fontSize: "13px", fontWeight: "600", fontFamily: "'Inter', sans-serif" }}
                >
                  {isSaving ? "Saving..." : (isTransferItem ? "Add Transfer" : "Add Bill")}
                </button>
                <button
                  onClick={() => { setShowBillForm(false); setBillFormError(""); }}
                  style={{ background: "none", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.6)", padding: "8px 16px", borderRadius: "6px", cursor: "pointer", fontSize: "13px", fontFamily: "'Inter', sans-serif" }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {(() => {
            const monthlyBillsTotal = bills
              .filter(b => b.is_active !== false)
              .reduce((sum, b) => sum + (b.amount || 0) * billMult(b.frequency), 0);
            return (
              <div style={{ display: "flex", gap: "12px", marginBottom: "16px", flexWrap: "wrap" }}>
                <div className="panel" style={{ flex: "1", minWidth: "160px", margin: 0 }}>
                  <div style={{ fontSize: "11px", color: "#8B8FA8", fontFamily: "'Inter', sans-serif", marginBottom: "4px", textTransform: "uppercase", letterSpacing: "0.06em" }}>Monthly Bills</div>
                  <div style={{ fontSize: "22px", fontFamily: "'DM Mono', monospace", color: "#F0F6FC", fontWeight: "600" }}>${fmt(monthlyBillsTotal)}</div>
                  <div style={{ fontSize: "11px", color: "#8B8FA8", fontFamily: "'Inter', sans-serif", marginTop: "4px" }}>est. total per month</div>
                </div>
                <div className="panel" style={{ flex: "1", minWidth: "160px", margin: 0 }}>
                  <div style={{ fontSize: "11px", color: "#8B8FA8", fontFamily: "'Inter', sans-serif", marginBottom: "4px", textTransform: "uppercase", letterSpacing: "0.06em" }}>Bills Remaining</div>
                  <div style={{ fontSize: "22px", fontFamily: "'DM Mono', monospace", color: "#F87171", fontWeight: "600" }}>
                    ${fmt(bills.filter(b => b.is_active !== false && isBillDue(b)).reduce((sum, b) => { const cp = currentPeriodStartStr(); const paid = cp ? getBillPaidAmount(b.id, cp) : 0; return sum + Math.max(0, (b.amount || 0) - paid); }, 0))}
                  </div>
                  <div style={{ fontSize: "11px", color: "#8B8FA8", fontFamily: "'Inter', sans-serif", marginTop: "4px" }}>still owed this month</div>
                </div>
              </div>
            );
          })()}

          {(() => {
            const sortBills = (arr) => [...arr]
              .filter((b) => !isOneTimeBillDone(b))
              .sort((a, b) => {
                const aPaid = !isBillDue(a) ? 1 : 0;
                const bPaid = !isBillDue(b) ? 1 : 0;
                if (aPaid !== bPaid) return aPaid - bPaid;
                return a.name.localeCompare(b.name);
              });
            const renderBillRow = (bill, i) => (
                  <div key={i}>
                    <div className="row-item">
                      <div>
                        <div
                          className="row-name"
                          style={{
                            color: !isBillDue(bill) ? "#8B8FA8" : "#F0F6FC",
                            textDecoration: !isBillDue(bill) ? "line-through" : "none",
                          }}
                        >
                          {bill.name}
                        </div>
                        <div className="row-sub">
                          {(() => {
                            const cpStart = currentPeriodStartStr();
                            const paidNow = cpStart ? getBillPaidAmount(bill.id, cpStart) : 0;
                            const remaining = (bill.amount || 0) - paidNow;
                            const hasPartial = isBillDue(bill) && paidNow > 0 && remaining > 0;
                            if (hasPartial) return `$${fmt(paidNow)} paid · $${fmt(remaining)} remaining`;
                            const freq = bill.frequency || "monthly";
                            const dueStr = freq === "payday" ? "Each pay period"
                              : freq === "biweekly" ? "Biweekly"
                              : freq === "quarterly" ? "Quarterly"
                              : freq === "annually" ? "Annually"
                              : freq === "one-time"
                                ? `One-time · ${bill.due_date ? new Date(bill.due_date + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "no date"}`
                              : freq === "semi-monthly" && bill.due_day_2
                                ? `Due the ${bill.due_day}${getSuffix(bill.due_day)} & ${bill.due_day_2}${getSuffix(bill.due_day_2)}`
                                : `Due the ${bill.due_day}${getSuffix(bill.due_day)}`;
                            return `${dueStr}${bill.category ? ` · ${bill.category}` : ""}${!isBillDue(bill) ? " · PAID" : ""}`;
                          })()}
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
                        {/* Amount */}
                        <div style={{ minWidth: "70px", textAlign: "right", flexShrink: 0 }}>
                          {quickEditBillId === bill.id ? (
                            <input
                              type="number"
                              value={quickEditBillAmount}
                              onChange={(e) => setQuickEditBillAmount(e.target.value)}
                              onBlur={() => updateBillAmount(bill.id, quickEditBillAmount)}
                              onKeyDown={(e) => { if (e.key === "Enter") updateBillAmount(bill.id, quickEditBillAmount); if (e.key === "Escape") setQuickEditBillId(null); }}
                              autoFocus
                              onFocus={(e) => e.target.select()}
                              style={{
                                background: "#2D2B45",
                                border: "1px solid #6C63FF",
                                color: "#F0F6FC",
                                padding: "4px 8px",
                                borderRadius: "6px",
                                fontSize: "14px",
                                fontFamily: "'DM Mono', monospace",
                                width: "100px",
                                textAlign: "right",
                              }}
                            />
                          ) : (
                            <div
                              className="row-amount"
                              onClick={() => { setQuickEditBillId(bill.id); setQuickEditBillAmount(bill.amount ?? ""); }}
                              style={{ cursor: "pointer" }}
                              title="Click to edit"
                            >
                              ${fmt(bill.amount)}
                            </div>
                          )}
                        </div>

                        {/* Edit + Delete column */}
                        <div style={{ display: "flex", gap: "4px", justifyContent: "flex-end", flexShrink: 0 }}>
                          <button
                            onClick={() => {
                              if (editingBill?.id === bill.id) {
                                setEditingBill(null);
                              } else {
                                setEditingBill(bill);
                                setShowBillForm(false);
                                setBillName(bill.name);
                                setBillAmount(bill.amount);
                                setDueDay(bill.due_day);
                                setPaymentMethod(bill.payment_method);
                                setBillCategory(bill.category);
                                setBillOwner(bill.owner);
                                setBillAccountId(bill.account_id || "");
                                setTransferToAccountId(bill.transfer_to_account_id || "");
                                setIsTransferItem(!!bill.is_transfer);
                                setIsBillAccumulating(!!accounts.find((a) => a.id === bill.transfer_to_account_id)?.is_accumulating);
                                setIsVariable(bill.is_variable);
                                setBillFrequency(bill.frequency || "monthly");
                                setBillDueDay2(bill.due_day_2 || "");
                                setBillDueMonth(bill.due_month || "");
                                setBillDueDate(bill.due_date || "");
                                setBillStartDate(bill.start_date || "");
                              }
                            }}
                            style={{ background: "none", border: "1px solid rgba(255,255,255,0.15)", color: "#8B8FA8", padding: "4px 10px", borderRadius: "6px", cursor: "pointer", fontSize: "11px", fontFamily: "'Inter', sans-serif", whiteSpace: "nowrap" }}
                          >
                            {editingBill?.id === bill.id ? "Cancel" : "Edit"}
                          </button>
                          {confirmDeleteBillId === bill.id ? (
                            <>
                              <button
                                onClick={() => { deleteBill(bill.id); setConfirmDeleteBillId(null); setEditingBill(null); }}
                                style={{ background: "none", border: "1px solid #F87171", color: "#F87171", padding: "4px 10px", borderRadius: "6px", cursor: "pointer", fontSize: "11px", fontFamily: "'Inter', sans-serif", whiteSpace: "nowrap" }}
                              >
                                Confirm
                              </button>
                              <button
                                onClick={() => setConfirmDeleteBillId(null)}
                                style={{ background: "none", border: "1px solid rgba(255,255,255,0.1)", color: "#8B8FA8", padding: "4px 10px", borderRadius: "6px", cursor: "pointer", fontSize: "11px", fontFamily: "'Inter', sans-serif", whiteSpace: "nowrap" }}
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => setConfirmDeleteBillId(bill.id)}
                              style={{ background: "none", border: "1px solid rgba(255,255,255,0.1)", color: "#F87171", padding: "4px 10px", borderRadius: "6px", cursor: "pointer", fontSize: "11px", fontFamily: "'Inter', sans-serif", whiteSpace: "nowrap" }}
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {editingBill?.id === bill.id && (
                      <div
                        style={{
                          background: "#13111F",
                          border: "1px solid rgba(108,99,255,0.3)",
                          borderRadius: "8px",
                          padding: "16px",
                          margin: "8px 0 4px",
                        }}
                      >
                        <div className="form-grid">
                          <input
                            placeholder="Bill name"
                            value={billName}
                            onChange={(e) => setBillName(e.target.value)}
                            style={{
                              background: "#2D2B45",
                              border: "1px solid rgba(255,255,255,0.1)",
                              color: "#F0F6FC",
                              padding: "8px 12px",
                              borderRadius: "6px",
                              fontSize: "13px",
                              fontFamily: "'Inter', sans-serif",
                            }}
                          />
                          <div style={{ display: "flex", alignItems: "center", background: "#2D2B45", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "6px", padding: "0 12px" }}>
                            <span style={{ color: "#8B8FA8", fontSize: "13px" }}>$</span>
                            <input
                              type="number"
                              placeholder="Amount"
                              value={billAmount}
                              onChange={(e) => setBillAmount(e.target.value)}
                              onFocus={(e) => e.target.select()}
                              style={{ background: "none", border: "none", outline: "none", color: "#F0F6FC", padding: "8px 6px", fontSize: "13px", fontFamily: "'Inter', sans-serif", width: "100%" }}
                            />
                          </div>
                          <select
                            value={billFrequency}
                            onChange={(e) => { setBillFrequency(e.target.value); if (e.target.value !== "semi-monthly") setBillDueDay2(""); }}
                            style={{ background: "#2D2B45", border: "1px solid rgba(255,255,255,0.1)", color: "#F0F6FC", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }}
                          >
                            <option value="" disabled>Frequency</option>
                            <option value="monthly">Monthly</option>
                            <option value="semi-monthly">Semi-monthly (2 due dates)</option>
                            <option value="biweekly">Biweekly</option>
                            <option value="payday">Each pay period</option>
                            <option value="quarterly">Quarterly</option>
                            <option value="annually">Annually</option>
                            <option value="one-time">One-time payment</option>
                          </select>
                          {billFrequency === "one-time" && (
                            <div style={{ display: "flex", alignItems: "center", background: "#2D2B45", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "6px", padding: "0 12px" }}>
                              <span style={{ color: "#8B8FA8", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.04em", whiteSpace: "nowrap", marginRight: "8px" }}>Date</span>
                              <input
                                type="date"
                                value={billDueDate}
                                onChange={(e) => setBillDueDate(e.target.value)}
                                style={{ background: "none", border: "none", outline: "none", color: "#F0F6FC", padding: "8px 0", fontSize: "13px", fontFamily: "'Inter', sans-serif", width: "100%", colorScheme: "dark" }}
                              />
                            </div>
                          )}
                          {(billFrequency || "monthly") !== "payday" && billFrequency !== "one-time" && (
                            <div style={{ display: "flex", alignItems: "center", background: "#2D2B45", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "6px", padding: "0 12px" }}>
                              <span style={{ color: "#8B8FA8", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.04em", whiteSpace: "nowrap", marginRight: "8px" }}>
                                {(billFrequency || "monthly") === "semi-monthly" ? "1st due" : "Due day"}
                              </span>
                              <input
                                type="number"
                                min="1"
                                max="31"
                                placeholder="1–31"
                                value={dueDay}
                                onChange={(e) => setDueDay(e.target.value)}
                                onFocus={(e) => e.target.select()}
                                style={{ background: "none", border: "none", outline: "none", color: "#F0F6FC", padding: "8px 0", fontSize: "13px", fontFamily: "'Inter', sans-serif", width: "100%" }}
                              />
                            </div>
                          )}
                          {billFrequency === "semi-monthly" && (
                            <input
                              type="number"
                              placeholder="2nd due day"
                              value={billDueDay2}
                              onChange={(e) => setBillDueDay2(e.target.value)}
                              style={{ background: "#2D2B45", border: "1px solid rgba(255,255,255,0.1)", color: "#F0F6FC", padding: "8px 12px", borderRadius: "6px", fontSize: "13px", fontFamily: "'Inter', sans-serif" }}
                            />
                          )}
                          {billFrequency !== "one-time" && (
                            <div style={{ display: "flex", alignItems: "center", background: "#2D2B45", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "6px", padding: "0 12px" }} title="Leave blank if this bill is already active. Set a date to start it in the future.">
                              <span style={{ color: "#8B8FA8", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.04em", whiteSpace: "nowrap", marginRight: "8px" }}>Starts on</span>
                              <input
                                type="date"
                                value={billStartDate}
                                onChange={(e) => setBillStartDate(e.target.value)}
                                style={{ background: "none", border: "none", outline: "none", color: "#F0F6FC", padding: "8px 0", fontSize: "13px", fontFamily: "'Inter', sans-serif", width: "100%", colorScheme: "dark" }}
                              />
                            </div>
                          )}
                          <select
                            value={billCategory}
                            onChange={(e) => setBillCategory(e.target.value)}
                            style={{
                              background: "#2D2B45",
                              border: "1px solid rgba(255,255,255,0.1)",
                              color: "#F0F6FC",
                              padding: "8px 12px",
                              borderRadius: "6px",
                              fontSize: "13px",
                              fontFamily: "'Inter', sans-serif",
                            }}
                          >
                            <option value="">Select category</option>
                            {(categories.length > 0 ? categories : DEFAULT_CATEGORIES).map((cat, i) => (
                              <option key={i} value={cat.name}>
                                {cat.name}
                              </option>
                            ))}
                          </select>
                          <select
                            value={billAccountId}
                            onChange={(e) => setBillAccountId(e.target.value)}
                            style={{
                              background: "#2D2B45",
                              border: "1px solid rgba(255,255,255,0.1)",
                              color: "#F0F6FC",
                              padding: "8px 12px",
                              borderRadius: "6px",
                              fontSize: "13px",
                              fontFamily: "'Inter', sans-serif",
                            }}
                          >
                            <option value="">{isTransferItem ? "Which account does it come out of?" : isBillAccumulating ? "Transfer from which account?" : "Which account pays this?"}</option>
                            {accounts.map((acct, i) => (
                              <option key={i} value={acct.id}>
                                {acct.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div style={{ marginTop: "8px" }}>{billTypeToggle()}</div>
                        {!isTransferItem && (
                        <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", marginTop: "8px" }}>
                          <input
                            type="checkbox"
                            checked={isBillAccumulating}
                            onChange={(e) => { setIsBillAccumulating(e.target.checked); if (!e.target.checked) setTransferToAccountId(""); }}
                          />
                          <span style={{ fontSize: "13px", color: "#8B8FA8" }}>This is a goal / sinking-fund contribution</span>
                        </label>
                        )}
                        {isBillAccumulating && !isTransferItem && (
                          <select
                            value={transferToAccountId}
                            onChange={(e) => setTransferToAccountId(e.target.value)}
                            style={{
                              background: "#2D2B45",
                              border: "1px solid rgba(255,255,255,0.1)",
                              color: "#F0F6FC",
                              padding: "8px 12px",
                              borderRadius: "6px",
                              fontSize: "13px",
                              fontFamily: "'Inter', sans-serif",
                              marginTop: "4px",
                            }}
                          >
                            <option value="">Save up in which account?</option>
                            {accounts.map((acct, i) => (
                              <option key={i} value={acct.id}>
                                {acct.name}{acct.is_accumulating ? " (goal)" : acct.account_type === "savings" ? " (savings)" : ""}
                              </option>
                            ))}
                          </select>
                        )}
                        <div
                          style={{
                            display: "flex",
                            gap: "8px",
                            marginTop: "12px",
                          }}
                        >
                          <button
                            onClick={updateBill}
                            disabled={isSaving}
                            style={{
                              background: isSaving ? "#4a4470" : "#6C63FF",
                              border: "none",
                              color: "#F0F6FC",
                              padding: "8px 16px",
                              borderRadius: "6px",
                              cursor: isSaving ? "not-allowed" : "pointer",
                              fontSize: "13px",
                              fontWeight: "600",
                              fontFamily: "'Inter', sans-serif",
                            }}
                          >
                            {isSaving ? "Saving..." : "Save Changes"}
                          </button>
                          <button
                            onClick={() => setEditingBill(null)}
                            style={{
                              background: "none",
                              border: "1px solid rgba(255,255,255,0.1)",
                              color: "#8B8FA8",
                              padding: "8px 16px",
                              borderRadius: "6px",
                              cursor: "pointer",
                              fontSize: "13px",
                              fontFamily: "'Inter', sans-serif",
                            }}
                          >
                            Cancel
                          </button>
                          {confirmDeleteBillId === bill.id ? (
                            <>
                              <button
                                onClick={() => { deleteBill(bill.id); setConfirmDeleteBillId(null); setEditingBill(null); }}
                                style={{ background: "none", border: "1px solid #F87171", color: "#F87171", padding: "8px 16px", borderRadius: "6px", cursor: "pointer", fontSize: "13px", fontFamily: "'Inter', sans-serif", marginLeft: "auto" }}
                              >
                                Confirm Delete
                              </button>
                              <button
                                onClick={() => setConfirmDeleteBillId(null)}
                                style={{ background: "none", border: "1px solid rgba(255,255,255,0.1)", color: "#8B8FA8", padding: "8px 16px", borderRadius: "6px", cursor: "pointer", fontSize: "13px", fontFamily: "'Inter', sans-serif" }}
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => setConfirmDeleteBillId(bill.id)}
                              style={{ background: "none", border: "1px solid rgba(248,113,113,0.3)", color: "#F87171", padding: "8px 16px", borderRadius: "6px", cursor: "pointer", fontSize: "13px", fontFamily: "'Inter', sans-serif", marginLeft: "auto" }}
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
            );
            const regularBills = sortBills(bills.filter((b) => !b.is_transfer));
            const transferBills = sortBills(bills.filter((b) => b.is_transfer));
            return (
              <>
                <div className="panel">
                  <div className="panel-header">
                    <div className="panel-title">Bills</div>
                    <div className="panel-count">{regularBills.length} total</div>
                  </div>
                  {regularBills.length === 0 ? (
                    <div className="empty-state">No bills added yet</div>
                  ) : regularBills.map(renderBillRow)}
                </div>

                <div className="panel" style={{ marginTop: "20px" }}>
                  <div className="panel-header">
                    <div className="panel-title">Transfers</div>
                    <div className="panel-count">{transferBills.length} total</div>
                  </div>
                  <div style={{ fontSize: "12px", color: "#8B8FA8", padding: "2px 0 12px", lineHeight: 1.5 }}>
                    Money that stays yours — groceries, gas, savings, spending money you move to your own accounts. These don't leave you, so they're kept separate from bills.
                  </div>
                  {transferBills.length === 0 ? (
                    <div className="empty-state">No transfers yet — use “+ Add Transfer” above.</div>
                  ) : transferBills.map(renderBillRow)}
                </div>
              </>
            );
          })()}
        </div>
      );
    }

    return null;
  }

  function renderSidePanel() {
    return (
      <div className="dashboard-right">
              {/* Invisible clone of the pay-period toggle, so the Accounts card
                  lines up with the first pay-period card (not the toggle above
                  it). Hidden when the grid collapses to one column. */}
              {!isNarrow && (
                <div aria-hidden="true" style={{ display: "flex", gap: "4px", borderRadius: "8px", padding: "4px", width: "fit-content", visibility: "hidden", pointerEvents: "none" }}>
                  <span style={{ padding: "7px 14px", fontSize: "12px", fontWeight: "600", fontFamily: "'Inter', sans-serif" }}>6-Month Outlook</span>
                </div>
              )}
              <div className="panel">
                <div className="panel-header">
                  <div className="panel-title">Accounts</div>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    {plaidConnected && (
                      <button
                        onClick={() => syncPlaidBalances(household?.id)}
                        disabled={plaidSyncing}
                        style={{ background: "none", border: "none", color: plaidSyncing ? "#5C6080" : "#6C63FF", cursor: plaidSyncing ? "default" : "pointer", fontSize: "12px", fontWeight: "600", fontFamily: "'Inter', sans-serif", padding: 0 }}
                      >
                        {plaidSyncing ? "Syncing..." : plaidLastSynced ? `Synced ${plaidLastSynced.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Sync"}
                      </button>
                    )}
                    <div className="panel-count">{accounts.length} total</div>
                  </div>
                </div>
                {accounts.length === 0 ? (
                  <div className="empty-state">No accounts added yet</div>
                ) : (
                  [...accounts].sort((a, b) => a.name.localeCompare(b.name)).map((acct, i) => (
                    <div className="row-item" key={i}>
                      <div>
                        <div className="row-name">
                          {acct.name}
                          {acct.is_primary && (
                            <span className="tag">Primary</span>
                          )}
                          {acct.is_accumulating && (
                            <span className="tag">Accumulating</span>
                          )}
                        </div>
                        <div className="row-sub">
                          {acct.bank_name} ···{acct.last_four}
                        </div>
                        {acct.is_accumulating &&
                          acct.accumulation_target > 0 && (
                            <div className="accumulating-bar">
                              <div
                                className="accumulating-fill"
                                style={{
                                  width: `${Math.min(100, ((acct.accumulation_current || 0) / acct.accumulation_target) * 100)}%`,
                                }}
                              />
                            </div>
                          )}
                      </div>

                      {!plaidConnected && quickEditAccountId === acct.id ? (
                        <input
                          type="number"
                          value={quickEditBalance}
                          onChange={(e) => setQuickEditBalance(e.target.value)}
                          onBlur={() =>
                            updateAccountBalance(acct.id, quickEditBalance)
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") updateAccountBalance(acct.id, quickEditBalance);
                            if (e.key === "Escape") { setQuickEditAccountId(null); setQuickEditBalance(""); }
                          }}
                          autoFocus
                                  onFocus={(e) => e.target.select()}
                          style={{
                            background: "#2D2B45",
                            border: "1px solid #6C63FF",
                            color: "#F0F6FC",
                            padding: "4px 8px",
                            borderRadius: "6px",
                            fontSize: "14px",
                            fontFamily: "'DM Mono', monospace",
                            width: "90px",
                            textAlign: "right",
                          }}
                        />
                      ) : (
                        <div style={{ textAlign: "right" }}>
                          <div
                            className="row-amount"
                            onClick={() => {
                              if (plaidConnected) return;
                              setQuickEditAccountId(acct.id);
                              setQuickEditBalance(acct.current_balance ?? "");
                            }}
                            style={{ cursor: plaidConnected ? "default" : "pointer" }}
                            title={plaidConnected ? "" : "Click to edit"}
                          >
                            ${fmt(acct.current_balance)}
                          </div>
                          {plaidConnected && (
                            <div style={{ fontSize: "10px", color: "#6C63FF", marginTop: "2px" }}>via Plaid</div>
                          )}
                        </div>
                      )}
                    </div>
                  ))
                )}
                {plaidReconnectNeeded && (
                  <div style={{ marginTop: "12px", paddingTop: "12px", borderTop: "1px solid rgba(255,255,255,0.04)" }}>
                    <div style={{ fontSize: "12px", color: "#FBBF24", marginBottom: "8px", fontFamily: "'Inter', sans-serif" }}>
                      ⚠️ Your bank connection has expired. Please reconnect to resume syncing.
                    </div>
                    <PlaidConnectButton userId={userId} updateMode={true} onSuccess={() => { setPlaidReconnectNeeded(false); setPlaidConnected(true); if (household?.id) syncPlaidBalances(household.id); }} />
                  </div>
                )}
                {!plaidConnected && !plaidReconnectNeeded && (
                  <div style={{ marginTop: "12px", paddingTop: "12px", borderTop: "1px solid rgba(255,255,255,0.04)" }}>
                    <PlaidConnectButton userId={userId} onSuccess={() => { setPlaidConnected(true); if (household?.id) syncPlaidBalances(household.id); }} />
                  </div>
                )}
              </div>
            </div>
    );
  }

  function renderDashboard() {
    return (
      <div className="content-area">
          <div style={{ fontSize: "11px", fontWeight: "700", color: "#6E7681", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "10px" }}>
            This Month
          </div>
          <div className="stat-row">
            {(() => {
              const primaryBalance = accounts.filter((a) => a.is_primary && !a.is_accumulating && a.account_type !== "savings").reduce((sum, a) => sum + (a.current_balance || 0), 0);
              const now = new Date();
              const currentMonth = now.getMonth();
              const currentYear = now.getFullYear();
              const remainingBills = bills
                .filter((b) => {
                  if (!isBillDue(b)) return false;
                  const dueDate = new Date(currentYear, currentMonth, b.due_day);
                  return dueDate.getMonth() === currentMonth && dueDate.getFullYear() === currentYear;
                })
                .reduce((sum, b) => {
                  const amount = b.amount || 0;
                  const acct = accounts.find((a) =>
                    (a.id === b.account_id || a.id === b.transfer_to_account_id) && a.is_accumulating
                  );
                  const saved = acct ? Math.min(acct.current_balance || 0, amount) : 0;
                  return sum + Math.max(0, amount - saved);
                }, 0);
              const leftAfterBills = primaryBalance - remainingBills;
              return (
                <>
                  <div className="stat-card">
                    <div className="stat-label">Available Funds</div>
                    <div className="stat-amount">${fmt(primaryBalance)}</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">Remaining Bills</div>
                    <div className="stat-amount">${fmt(remainingBills)}</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">Left After Bills</div>
                    <div className={`stat-amount ${leftAfterBills < 0 ? "negative" : "neutral"}`}>
                      {leftAfterBills < 0 ? "-" : ""}${fmt(Math.abs(leftAfterBills))}
                    </div>
                  </div>
                </>
              );
            })()}
          </div>

          <div style={{ fontSize: "11px", fontWeight: "700", color: "#6E7681", letterSpacing: "0.1em", textTransform: "uppercase", margin: "24px 0 10px" }}>
            Pay Periods
          </div>
          <div className="dashboard-grid">
            <div className="dashboard-left">
              {(() => {
                // Enrich with a running projected savings balance (the raw
                // breakdown doesn't carry it) so every card can show Savings.
                const ppHasSavings = accounts.some((a) => a.account_type === "savings");
                let ppRunSav = accounts
                  .filter((a) => a.account_type === "savings")
                  .reduce((s, a) => s + (a.current_balance || 0), 0);
                const ppToday = new Date();
                return getPayPeriodBreakdown().map((it) => {
                  const ppStart = new Date(it.period.start_date + "T00:00:00");
                  const ppEnd = new Date(it.period.end_date + "T23:59:59");
                  const ppSavingsBudget = periodSavingsBudget(
                    household?.variable_spending,
                    ppStart,
                    ppEnd,
                    it.isCurrentPeriod ? ppToday : null,
                  );
                  const savingsEnd = ppRunSav + (it.savingsAdded || 0) + ppSavingsBudget;
                  ppRunSav = savingsEnd;
                  return { ...it, savingsEnd, _hasSavings: ppHasSavings };
                });
              })().map((item, i) => (
                <div
                  key={i}
                  className="panel"
                  style={{ cursor: "pointer" }}
                  onClick={() => {
                    setExpandedPeriods((prev) => {
                      const next = new Set(prev);
                      if (next.has(i)) {
                        next.delete(i);
                      } else {
                        next.add(i);
                      }
                      return next;
                    });
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontSize: "14px",
                          fontWeight: "600",
                          color: "#F0F6FC",
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                        }}
                      >
                        {fmtDate(item.period.start_date)} —{" "}
                        {fmtDate(item.period.end_date)}
                        {item.isCurrentPeriod && (
                          <span
                            style={{
                              fontSize: "9px",
                              background: "#00D4AA",
                              color: "#0F1218",
                              padding: "2px 8px",
                              borderRadius: "4px",
                              letterSpacing: "0.08em",
                              textTransform: "uppercase",
                              fontWeight: "700",
                            }}
                          >
                            Current
                          </span>
                        )}
                      </div>
                      {item.incomeItems.length > 0 && (
                        <div
                          style={{
                            fontSize: "11px",
                            color: "#8B8FA8",
                            marginTop: "4px",
                          }}
                        >
                          {item.incomeItems.map((inc, j) => (
                            <span key={j}>
                              {inc.name} deposits
                              {j < item.incomeItems.length - 1 ? " · " : ""}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "16px",
                      }}
                    >
                      <div style={{ textAlign: "right" }}>
                        <div
                          style={{
                            fontSize: "9px",
                            color: "#8B8FA8",
                            letterSpacing: "0.12em",
                            textTransform: "uppercase",
                            marginBottom: "4px",
                            fontWeight: "600",
                          }}
                        >
                          {item.isCurrentPeriod ? "Available Funds" : "Left Over"}
                        </div>
                        <div
                          style={{
                            fontFamily: "'DM Mono', monospace",
                            fontSize: "22px",
                            fontWeight: "500",
                            color: item.isCurrentPeriod
                              ? "#6C63FF"
                              : item.leftOver < 0 ? "#F87171" : "#4ADE80",
                          }}
                        >
                          {item.isCurrentPeriod
                            ? "$" + fmt(accounts.filter((a) => a.is_primary && !a.is_accumulating && a.account_type !== "savings").reduce((sum, a) => sum + (a.current_balance || 0), 0))
                            : (item.leftOver < 0 ? "-" : "") + "$" + fmt(Math.abs(item.leftOver))}
                        </div>
                      </div>
                      <div style={{ color: "#8B8FA8", fontSize: "12px" }}>
                        {expandedPeriods.has(i) ? "▲" : "▼"}
                      </div>
                    </div>
                  </div>

                  {expandedPeriods.has(i) && (
                    <div
                      style={{ marginTop: "16px" }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))",
                          gap: "8px",
                          marginBottom: item.bills.length > 0 || item.contributions?.length > 0 ? "12px" : "0",
                        }}
                      >
                        <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: "8px", padding: "10px 12px", minWidth: 0 }}>
                          <div style={{ fontSize: "9px", color: "#8B8FA8", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: "4px", fontWeight: "600" }}>
                            Income
                          </div>
                          <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "16px", color: "#4ADE80" }}>
                            ${fmt(item.income)}
                          </div>
                        </div>
                        {(() => {
                          const dist = item.distribution || [];
                          const moves = dist.filter((g) => !g.isChecking);
                          const checking = dist.find((g) => g.isChecking);
                          const billsShown = moves.length ? (checking?.amount || 0) : item.billsTotal;
                          return (
                            <>
                              <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: "8px", padding: "10px 12px", minWidth: 0 }}>
                                <div style={{ fontSize: "9px", color: "#8B8FA8", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: "4px", fontWeight: "600" }}>
                                  {moves.length ? "From Checking" : "Bills"}
                                </div>
                                <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "16px", color: billsShown > 0 ? "#F87171" : "#8B8FA8" }}>
                                  {billsShown > 0 ? `$${fmt(billsShown)}` : "—"}
                                </div>
                              </div>
                              {moves.length > 0 && (
                                <div style={{ background: "rgba(96,165,250,0.06)", borderRadius: "8px", padding: "10px 12px", minWidth: 0 }}>
                                  <div style={{ fontSize: "9px", color: "#60A5FA", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: "4px", fontWeight: "600" }}>
                                    Move To
                                  </div>
                                  <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "16px", color: "#60A5FA" }}>
                                    ${fmt(moves.reduce((s, g) => s + g.amount, 0))}
                                  </div>
                                  <div style={{ fontSize: "9px", color: "#8B8FA8", marginTop: "3px", lineHeight: 1.4 }}>
                                    {moves.map((g) => `${g.name} $${fmt(g.amount)}`).join(" · ")}
                                  </div>
                                </div>
                              )}
                            </>
                          );
                        })()}
                        <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: "8px", padding: "10px 12px", minWidth: 0 }}>
                          <div style={{ fontSize: "9px", color: "#8B8FA8", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: "4px", fontWeight: "600" }}>
                            Left Over
                          </div>
                          <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "16px", color: item.leftOver < 0 ? "#F87171" : "#4ADE80" }}>
                            {item.leftOver < 0 ? "-" : ""}${fmt(Math.abs(item.leftOver))}
                          </div>
                        </div>
                        {item._hasSavings && (
                          <div style={{ background: "rgba(56,189,248,0.06)", borderRadius: "8px", padding: "10px 12px", minWidth: 0 }}>
                            <div style={{ fontSize: "9px", color: "#38BDF8", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: "4px", fontWeight: "600" }}>
                              Savings
                            </div>
                            <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "16px", color: "#38BDF8", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                              ${fmt(item.savingsEnd ?? 0)}
                            </div>
                          </div>
                        )}
                      </div>

                      {item.contributions?.length > 0 && (
                        <div style={{ borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: "12px", marginBottom: item.bills.length > 0 ? "12px" : "0" }}>
                          <div style={{ fontSize: "9px", color: "#6C63FF", letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: "600", marginBottom: "8px" }}>Set Aside</div>
                          {item.contributions.map((c, j) => {
                            const saKey = `sa-${item.period.start_date}-${c.accountId}`;
                            const done = !!setAsideDone[saKey];
                            return (
                              <div key={j} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "5px 0", borderBottom: j < item.contributions.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none" }}>
                                <div>
                                  <div style={{ fontSize: "13px", color: done ? "#4ADE80" : "#F0F6FC", fontWeight: "500" }}>{done ? "✓ " : "→ "}{c.name}</div>
                                  <div style={{ fontSize: "11px", color: "#8B8FA8", marginTop: "2px" }}>${Math.round(c.saved).toLocaleString()} of ${Math.round(c.target).toLocaleString()} saved</div>
                                </div>
                                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                  {!done && <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: "#6C63FF" }}>${c.amount % 1 === 0 ? c.amount.toLocaleString() : c.amount.toFixed(2)}</span>}
                                  {done ? (
                                    <span style={{ fontSize: "11px", color: "#4ADE80", fontWeight: "600" }}>Transferred</span>
                                  ) : (
                                    <button
                                      onClick={async (e) => {
                                        e.stopPropagation();
                                        if (!plaidConnected) {
                                          const acct = accounts.find((a) => a.id === c.accountId);
                                          if (acct) {
                                            const newBalance = (acct.current_balance || 0) + c.amount;
                                            await supabase.from("accounts").update({ current_balance: newBalance }).eq("id", c.accountId);
                                            setAccounts((prev) => prev.map((a) => a.id === c.accountId ? { ...a, current_balance: newBalance } : a));
                                          }
                                        }
                                        setSetAsideDone((prev) => ({ ...prev, [saKey]: true }));
                                      }}
                                      style={{ background: "rgba(108,99,255,0.15)", border: "1px solid rgba(108,99,255,0.4)", color: "#6C63FF", padding: "4px 10px", borderRadius: "6px", cursor: "pointer", fontSize: "11px", fontFamily: "'Inter', sans-serif", fontWeight: "500" }}
                                    >
                                      Transfer
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {item.bills.length > 0 && (
                        <div
                          style={{
                            borderTop: "1px solid rgba(255,255,255,0.05)",
                            paddingTop: "12px",
                          }}
                        >
                          {item.bills.map((bill, j) => (
                            <div
                              key={j}
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                padding: "7px 0",
                                borderBottom:
                                  j < item.bills.length - 1
                                    ? "1px solid rgba(255,255,255,0.04)"
                                    : "none",
                              }}
                            >
                              <div>
                                <div style={{ fontSize: "13px", color: "#F0F6FC", fontWeight: "500" }}>
                                  {bill.name}
                                  {getBillPaidAmount(bill.id, item.period.start_date) > 0 && !isBillPaidInPeriod(bill.id, item.period.start_date) && <span style={{ fontSize: "9px", background: "rgba(251,191,36,0.15)", color: "#FBBF24", border: "1px solid rgba(251,191,36,0.3)", borderRadius: "4px", padding: "1px 6px", marginLeft: "7px", fontWeight: "600", letterSpacing: "0.06em", textTransform: "uppercase" }}>Partial</span>}
                                </div>
                                <div style={{ fontSize: "11px", color: "#8B8FA8", marginTop: "2px" }}>
                                  {getBillPaidAmount(bill.id, item.period.start_date) > 0 && !isBillPaidInPeriod(bill.id, item.period.start_date)
                                    ? `$${fmt(getBillPaidAmount(bill.id, item.period.start_date))} paid · $${fmt((bill.amount || 0) - getBillPaidAmount(bill.id, item.period.start_date))} remaining`
                                    : (bill.frequency || "monthly") === "payday" ? "Each pay period" : (bill.frequency || "monthly") === "biweekly" ? "Biweekly" : `Due the ${bill.due_day}${getSuffix(bill.due_day)}`}
                                </div>
                              </div>
                              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: getBillPaidAmount(bill.id, item.period.start_date) > 0 && !isBillPaidInPeriod(bill.id, item.period.start_date) ? "#FBBF24" : "#8B8FA8" }}>
                                  ${fmt(getBillPaidAmount(bill.id, item.period.start_date) > 0 && !isBillPaidInPeriod(bill.id, item.period.start_date) ? (bill.amount - getBillPaidAmount(bill.id, item.period.start_date)) : getBillPeriodCost(bill, item.period.start_date))}
                                </span>
                                {pendingPaidBill?._key === `${bill.id}-${item.period.start_date}` ? (
                                  <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                                    <input type="text" inputMode="decimal" value={pendingPaidAmount} onChange={(e) => setPendingPaidAmount(e.target.value)} autoFocus placeholder="Amt paid" style={{ width: "90px", background: "#13111F", border: "1px solid rgba(108,99,255,0.4)", borderRadius: "5px", color: "#F0F6FC", padding: "3px 6px", fontSize: "11px", fontFamily: "'DM Mono', monospace", outline: "none" }} />
                                    <button onClick={() => { markBillPaid(pendingPaidBill, pendingPaidAmount, item.period.start_date); setPendingPaidBill(null); }} style={{ background: "rgba(74,222,128,0.15)", border: "1px solid rgba(74,222,128,0.4)", color: "#4ADE80", padding: "3px 8px", borderRadius: "5px", cursor: "pointer", fontSize: "11px", fontFamily: "'Inter', sans-serif", fontWeight: "600" }}>✓</button>
                                    <button onClick={() => setPendingPaidBill(null)} style={{ background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.3)", color: "#F87171", padding: "3px 8px", borderRadius: "5px", cursor: "pointer", fontSize: "11px", fontFamily: "'Inter', sans-serif" }}>✕</button>
                                  </div>
                                ) : (
                                  <div style={{ display: "flex", gap: "4px" }}>
                                    <button onClick={() => markBillPaid(bill, bill.amount, item.period.start_date)} style={{ background: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.3)", color: "#4ADE80", padding: "3px 10px", borderRadius: "5px", cursor: "pointer", fontSize: "11px", fontFamily: "'Inter', sans-serif", fontWeight: "500" }}>Paid</button>
                                    <button onClick={() => { setPendingPaidBill({ ...bill, _key: `${bill.id}-${item.period.start_date}` }); setPendingPaidAmount(""); }} style={{ background: "rgba(251,191,36,0.08)", border: "1px solid rgba(251,191,36,0.3)", color: "#FBBF24", padding: "3px 10px", borderRadius: "5px", cursor: "pointer", fontSize: "11px", fontFamily: "'Inter', sans-serif" }}>{getBillPaidAmount(bill.id, item.period.start_date) > 0 && !isBillPaidInPeriod(bill.id, item.period.start_date) ? "More" : "Partial"}</button>
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {item.savingsAdded > 0 && (
                        <div style={{ borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: "12px", marginTop: "12px" }}>
                          <div style={{ fontSize: "9px", color: "#38BDF8", letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: "600", marginBottom: "8px" }}>Into Savings</div>
                          {item.savingsContributions.map((sv, j) => (
                            <div key={j} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "5px 0", borderBottom: j < item.savingsContributions.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none" }}>
                              <div style={{ fontSize: "13px", color: "#F0F6FC", fontWeight: "500" }}>→ {sv.name}</div>
                              <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "13px", color: "#38BDF8" }}>+${fmt(sv.amount)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {renderSidePanel()}
          </div>
        </div>
    );
  }

  return (
    <div className="app-shell">
      <style>{css}</style>

      <aside className="sidebar">
        <div
          className="sidebar-logo"
          role="button"
          tabIndex={0}
          onClick={() => navigate("dashboard")}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); navigate("dashboard"); } }}
          style={{ cursor: "pointer" }}
        >
          <div className="logo-text">Stryde</div>
          <div className="logo-tag">Stop hoping. Start knowing.</div>
        </div>
        <nav className="nav">
          <div className="nav-label">Main</div>
          {[
            {
              key: "dashboard",
              label: "Dashboard",
              icon: <LayoutDashboard size={16} />,
            },
            { key: "monthly", label: "Monthly Overview", icon: <BarChart2 size={16} /> },
            { key: "budget", label: "Budget", icon: <PieChart size={16} /> },
            { key: "bills", label: "Bills & Transfers", icon: <Receipt size={16} /> },
            { key: "income", label: "Income", icon: <Wallet size={16} /> },
            {
              key: "accounts",
              label: "Accounts",
              icon: <CreditCard size={16} />,
            },
            { key: "categories", label: "Categories", icon: <Tag size={16} /> },
          ].map((item) => (
            <button
              key={item.key}
              className={`nav-item ${activeNav === item.key ? "active" : ""}`}
              onClick={() => navigate(item.key)}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
          <div className="nav-label">Planning</div>
          {[
            {
              key: "payperiods",
              label: "Pay Periods",
              icon: <Calendar size={16} />,
            },
            { key: "debts", label: "Debts", icon: <TrendingDown size={16} /> },
          ].map((item) => (
            <button
              key={item.key}
              className={`nav-item ${activeNav === item.key ? "active" : ""}`}
              onClick={() => navigate(item.key)}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
          <div className="nav-label">Account</div>
          <button
            className="nav-item"
            onClick={() => { navigate("settings"); setScrollToInvite(true); }}
          >
            <UserPlus size={16} />
            Invite Member
          </button>
          <button
            className={`nav-item ${activeNav === "settings" ? "active" : ""}`}
            onClick={() => navigate("settings")}
          >
            <Settings size={16} />
            Settings
          </button>
        </nav>
        <div className="sidebar-footer">
          <button
            className="signout-btn"
            onClick={() => supabase.auth.signOut()}
          >
            <LogOut size={16} />
            Sign Out
          </button>
          <div style={{ fontSize: "10px", color: "#5C6080", textAlign: "center", marginTop: "8px", fontFamily: "'DM Mono', monospace" }}>
            build {typeof __BUILD_ID__ !== "undefined" ? __BUILD_ID__ : "dev"}
          </div>
        </div>
      </aside>

      <div className="main">
        {/* Shared topbar — appears on every page */}
        <div className="topbar">
          <button className="hamburger-btn" onClick={() => setMobileMenuOpen(true)}>
            <Menu size={22} />
          </button>

          {/* Desktop: avatar + greeting */}
          {(() => {
            const on = members.find((m) => m.role === "owner")?.name;
            const fn = (on && !on.includes("@") ? on : null) || household?.name;
            const h = new Date().getHours();
            const gr = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
            return (
              <div className="desktop-only" style={{ alignItems: "center", gap: "14px" }}>
                <div style={{ width: "38px", height: "38px", borderRadius: "50%", background: "linear-gradient(135deg, #6C63FF, #948cf2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "14px", fontWeight: "700", color: "#0D1117", flexShrink: 0 }}>
                  {fn?.charAt(0).toUpperCase() || "?"}
                </div>
                <div>
                  <div className="welcome-name">{gr}, {fn}</div>
                  <div className="welcome-date">{new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</div>
                </div>
              </div>
            );
          })()}

          {/* Mobile: centered app name */}
          <div className="mobile-only" style={{ flex: 1, justifyContent: "center" }}>
            <div
              role="button"
              tabIndex={0}
              onClick={() => navigate("dashboard")}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); navigate("dashboard"); } }}
              style={{ fontSize: "18px", fontWeight: "900", letterSpacing: "0.1em", color: "#F0F6FC", textTransform: "uppercase", cursor: "pointer" }}
            >
              Stryde
            </div>
          </div>

          {/* Mobile: avatar on right */}
          {(() => {
            const on = members.find((m) => m.role === "owner")?.name;
            const fn = (on && !on.includes("@") ? on : null) || household?.name;
            return (
              <div className="mobile-only" style={{ width: "32px", height: "32px", borderRadius: "50%", background: "linear-gradient(135deg, #6C63FF, #948cf2)", alignItems: "center", justifyContent: "center", fontSize: "13px", fontWeight: "700", color: "#0D1117", flexShrink: 0 }}>
                {fn?.charAt(0).toUpperCase() || "?"}
              </div>
            );
          })()}

          {/* Desktop: period badge + refresh */}
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div className="period-badge topbar-period">
              <div className="period-label">Current Pay Period</div>
              {currentPeriod ? (
                <div className="period-dates">{fmtDate(currentPeriod.start_date)} — {fmtDate(currentPeriod.end_date)}</div>
              ) : (
                <div className="period-label" style={{ color: "#8B8FA8" }}>No active period</div>
              )}
            </div>
          </div>
        </div>

        {/* Page content */}
        {activeNav === "dashboard" ? renderContent() : <div className="content-area">{renderContent()}</div>}
      </div>

      {/* Mobile nav drawer */}
      {mobileMenuOpen && (
        <div className="mobile-nav-overlay" onClick={() => setMobileMenuOpen(false)} />
      )}
      <div className="mobile-nav-drawer" style={{ transform: mobileMenuOpen ? "translateX(0)" : "translateX(-100%)", transition: "transform 0.25s ease" }}>
        <div className="mobile-nav-drawer-header">
          <div
            className="mobile-nav-drawer-logo"
            role="button"
            tabIndex={0}
            onClick={() => { navigate("dashboard"); setMobileMenuOpen(false); }}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); navigate("dashboard"); setMobileMenuOpen(false); } }}
            style={{ cursor: "pointer" }}
          >
            Stryde
          </div>
          <button className="mobile-nav-close" onClick={() => setMobileMenuOpen(false)}>
            <X size={20} />
          </button>
        </div>
        <nav className="mobile-nav-drawer-nav">
          <div className="nav-label">Main</div>
          {[
            { key: "dashboard", label: "Dashboard", icon: <LayoutDashboard size={16} /> },
            { key: "monthly", label: "Monthly Overview", icon: <BarChart2 size={16} /> },
            { key: "budget", label: "Budget", icon: <PieChart size={16} /> },
            { key: "bills", label: "Bills & Transfers", icon: <Receipt size={16} /> },
            { key: "income", label: "Income", icon: <Wallet size={16} /> },
            { key: "accounts", label: "Accounts", icon: <CreditCard size={16} /> },
            { key: "categories", label: "Categories", icon: <Tag size={16} /> },
          ].map((item) => (
            <button key={item.key} className={`nav-item ${activeNav === item.key ? "active" : ""}`} onClick={() => { navigate(item.key); setMobileMenuOpen(false); }}>
              {item.icon}{item.label}
            </button>
          ))}
          <div className="nav-label">Planning</div>
          {[
            { key: "payperiods", label: "Pay Periods", icon: <Calendar size={16} /> },
            { key: "debts", label: "Debts", icon: <TrendingDown size={16} /> },
          ].map((item) => (
            <button key={item.key} className={`nav-item ${activeNav === item.key ? "active" : ""}`} onClick={() => { navigate(item.key); setMobileMenuOpen(false); }}>
              {item.icon}{item.label}
            </button>
          ))}
          <div className="nav-label">Account</div>
          {[
          ].map((item) => (
            <button key={item.key} className={`nav-item ${activeNav === item.key ? "active" : ""}`} onClick={() => { navigate(item.key); setMobileMenuOpen(false); }}>
              {item.icon}{item.label}
            </button>
          ))}
          <button className="nav-item" onClick={() => { setScrollToInvite(true); navigate("settings"); setMobileMenuOpen(false); }}>
            <UserPlus size={16} />Invite Member
          </button>
          <button className={`nav-item ${activeNav === "settings" ? "active" : ""}`} onClick={() => { navigate("settings"); setMobileMenuOpen(false); }}>
            <Settings size={16} />Settings
          </button>
        </nav>
        <div className="mobile-nav-drawer-footer">
          <button className="signout-btn" onClick={() => supabase.auth.signOut()}>
            <LogOut size={16} />Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;

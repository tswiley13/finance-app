import { useState, useEffect, useMemo } from "react";
import { X, Plus, Trash2, Wallet, PiggyBank } from "lucide-react";

// Dead-simple weekly budget. A short list of lines — "Spending $250/wk",
// "Savings $100/wk" — that get subtracted from every pay period's projected
// End Balance so the forecast reflects real life, not just scheduled bills.
//
// Each line: { id, name, amount, cadence: "weekly" }. We keep the `cadence`
// field (always "weekly" here) so the shared engine stays unchanged.

const DAYS_PER_MONTH = 30.4375;
const uid = () =>
  (crypto?.randomUUID?.() || `vs_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);

const fmt = (n) =>
  n.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 });

export default function SpendingPlan({ open, categories, onClose, onSave }) {
  const [rows, setRows] = useState([]);

  // Load saved lines when opening; seed Spending + Savings if there's nothing
  // yet so the user sees exactly the shape they're expecting.
  useEffect(() => {
    if (!open) return;
    if (Array.isArray(categories) && categories.length > 0) {
      setRows(categories.map((c) => ({
        ...c,
        id: c.id || uid(),
        cadence: "weekly",
        kind: c.kind === "savings" ? "savings" : "spending",
      })));
    } else {
      setRows([
        { id: uid(), name: "Groceries", amount: "", cadence: "weekly", kind: "spending" },
        { id: uid(), name: "Gas", amount: "", cadence: "weekly", kind: "spending" },
        { id: uid(), name: "Spending money", amount: "", cadence: "weekly", kind: "spending" },
        { id: uid(), name: "Savings", amount: "", cadence: "weekly", kind: "savings" },
      ]);
    }
  }, [open, categories]);

  const weekly = useMemo(
    () => rows.reduce((s, r) => s + (Number(r.amount) || 0), 0),
    [rows],
  );
  const savingsWeekly = useMemo(
    () => rows.reduce((s, r) => s + (r.kind === "savings" ? Number(r.amount) || 0 : 0), 0),
    [rows],
  );
  const perPeriod = weekly * 2; // a biweekly pay period is ~2 weeks

  function update(id, patch) {
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }
  function remove(id) {
    setRows((rs) => rs.filter((r) => r.id !== id));
  }
  function add() {
    setRows((rs) => [...rs, { id: uid(), name: "", amount: "", cadence: "weekly", kind: "spending" }]);
  }
  function handleSave() {
    onSave(
      rows
        .map((r) => ({
          id: r.id,
          name: (r.name || "").trim(),
          amount: Number(r.amount) || 0,
          cadence: "weekly",
          kind: r.kind === "savings" ? "savings" : "spending",
        }))
        .filter((r) => r.name || r.amount > 0),
    );
    onClose();
  }

  if (!open) return null;

  const inputStyle = {
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: "8px",
    color: "#F0F6FC",
    fontSize: "15px",
    fontFamily: "'Inter', sans-serif",
    outline: "none",
    padding: "11px 12px",
  };

  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 94 }} />
      <div
        style={{
          position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)",
          zIndex: 95, width: "min(440px, calc(100vw - 32px))", maxHeight: "88vh",
          display: "flex", flexDirection: "column", background: "#1A1830",
          border: "1px solid rgba(255,255,255,0.1)", borderRadius: "16px",
          boxShadow: "0 24px 64px rgba(0,0,0,0.55)", fontFamily: "'Inter', sans-serif",
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", gap: "11px", padding: "18px 20px", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "34px", height: "34px", borderRadius: "10px", background: "rgba(56,189,248,0.16)" }}>
            <Wallet size={18} style={{ color: "#38BDF8" }} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: "16px", fontWeight: 700, color: "#F0F6FC" }}>Everyday Spending</div>
            <div style={{ fontSize: "12px", color: "#8B8FA8" }}>Groceries, gas, savings — your week-to-week money</div>
          </div>
          <button onClick={onClose} aria-label="Close" style={{ background: "none", border: "none", color: "#8B8FA8", cursor: "pointer", padding: "4px" }}>
            <X size={20} />
          </button>
        </div>

        {/* Rows */}
        <div style={{ flex: 1, overflowY: "auto", padding: "18px 20px", display: "flex", flexDirection: "column", gap: "10px" }}>
          {rows.map((r) => {
            const isSavings = r.kind === "savings";
            return (
            <div key={r.id} style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <button
                onClick={() => update(r.id, { kind: isSavings ? "spending" : "savings" })}
                title={isSavings ? "Savings — grows your savings balance (tap to make it spending)" : "Spending — tap to count it toward savings"}
                aria-label={isSavings ? "Savings line" : "Spending line"}
                style={{
                  display: "flex", alignItems: "center", justifyContent: "center",
                  width: "38px", height: "40px", flexShrink: 0, borderRadius: "8px", cursor: "pointer",
                  background: isSavings ? "rgba(52,211,153,0.16)" : "rgba(255,255,255,0.05)",
                  border: isSavings ? "1px solid rgba(52,211,153,0.4)" : "1px solid rgba(255,255,255,0.12)",
                  color: isSavings ? "#34D399" : "#8B8FA8",
                }}
              >
                {isSavings ? <PiggyBank size={17} /> : <Wallet size={17} />}
              </button>
              <input
                value={r.name}
                onChange={(e) => update(r.id, { name: e.target.value })}
                placeholder={isSavings ? "e.g. Savings" : "e.g. Spending"}
                style={{ ...inputStyle, flex: 1, minWidth: 0 }}
              />
              <div style={{ display: "flex", alignItems: "center", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "8px", paddingLeft: "11px", flexShrink: 0 }}>
                <span style={{ color: "#8B8FA8", fontSize: "15px" }}>$</span>
                <input
                  value={r.amount}
                  onChange={(e) => update(r.id, { amount: e.target.value.replace(/[^0-9.]/g, "") })}
                  placeholder="0"
                  inputMode="decimal"
                  style={{ ...inputStyle, border: "none", background: "none", width: "72px", padding: "11px 4px", textAlign: "right" }}
                />
                <span style={{ color: "#8B8FA8", fontSize: "13px", padding: "0 11px 0 4px", whiteSpace: "nowrap" }}>/ wk</span>
              </div>
              <button onClick={() => remove(r.id)} aria-label="Remove" style={{ background: "none", border: "none", color: "#6E7681", cursor: "pointer", padding: "6px", flexShrink: 0 }}>
                <Trash2 size={16} />
              </button>
            </div>
            );
          })}

          <button
            onClick={add}
            style={{ display: "flex", alignItems: "center", gap: "6px", alignSelf: "flex-start", marginTop: "4px", padding: "9px 13px", borderRadius: "8px", background: "rgba(255,255,255,0.05)", border: "1px dashed rgba(255,255,255,0.18)", color: "#A99DFF", fontSize: "13px", cursor: "pointer", fontFamily: "inherit", fontWeight: 600 }}
          >
            <Plus size={15} /> Add a line
          </button>
        </div>

        {/* Total + save */}
        <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", padding: "14px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
          <div style={{ fontSize: "13px", color: "#8B8FA8" }}>
            <span style={{ color: "#F0F6FC", fontWeight: 700 }}>${fmt(weekly)}</span>/wk
            <span style={{ margin: "0 7px", opacity: 0.4 }}>·</span>
            <span style={{ color: "#F0F6FC", fontWeight: 700 }}>~${fmt(perPeriod)}</span> per pay period
            {savingsWeekly > 0 && (
              <div style={{ fontSize: "12px", color: "#34D399", marginTop: "3px", display: "flex", alignItems: "center", gap: "5px" }}>
                <PiggyBank size={13} /> ${fmt(savingsWeekly)}/wk of that grows your savings
              </div>
            )}
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <button onClick={handleSave} style={{ padding: "10px 20px", borderRadius: "8px", background: "#38BDF8", border: "none", color: "#0A1420", fontSize: "14px", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
              Save
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

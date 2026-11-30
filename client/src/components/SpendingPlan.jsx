import { useState, useEffect, useMemo } from "react";
import { X, Plus, Trash2, ShoppingCart } from "lucide-react";

// Editor for variable (weekly) spending — groceries, gas, and other day-to-day
// money that isn't a scheduled bill. These amounts get subtracted from every
// pay period's projected End Balance so the forecast stops reading as a
// bills-only ceiling.
//
// Each category: { id, name, amount, cadence: "weekly" | "monthly" }.
// Persisted by the parent (Dashboard) as a JSONB array on the household.

const DAYS_PER_MONTH = 30.4375;
const uid = () =>
  (crypto?.randomUUID?.() || `vs_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);

// Suggestions offered when the user hasn't set anything up yet.
const SUGGESTED = [
  { name: "Groceries", cadence: "weekly" },
  { name: "Gas", cadence: "weekly" },
  { name: "Dining out", cadence: "weekly" },
  { name: "Household / misc", cadence: "weekly" },
];

function monthlyOf(cats) {
  return cats.reduce((sum, c) => {
    const amt = Number(c.amount) || 0;
    if (amt <= 0) return sum;
    return sum + (c.cadence === "monthly" ? amt : amt * (DAYS_PER_MONTH / 7));
  }, 0);
}

const fmt = (n) =>
  n.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 });

export default function SpendingPlan({ open, categories, onClose, onSave }) {
  const [rows, setRows] = useState([]);

  // Load the saved categories each time the modal opens; seed a couple of
  // starter rows if there's nothing yet so the user isn't staring at a blank box.
  useEffect(() => {
    if (!open) return;
    if (Array.isArray(categories) && categories.length > 0) {
      setRows(categories.map((c) => ({ ...c, id: c.id || uid() })));
    } else {
      setRows([
        { id: uid(), name: "Groceries", amount: "", cadence: "weekly" },
        { id: uid(), name: "Gas", amount: "", cadence: "weekly" },
      ]);
    }
  }, [open, categories]);

  const monthly = useMemo(() => monthlyOf(rows), [rows]);
  const perPeriod = monthly * (14 / DAYS_PER_MONTH); // typical biweekly period

  function update(id, patch) {
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }
  function remove(id) {
    setRows((rs) => rs.filter((r) => r.id !== id));
  }
  function add(name = "", cadence = "weekly") {
    setRows((rs) => [...rs, { id: uid(), name, amount: "", cadence }]);
  }

  function handleSave() {
    onSave(
      rows
        .map((r) => ({
          id: r.id,
          name: (r.name || "").trim(),
          amount: Number(r.amount) || 0,
          cadence: r.cadence === "monthly" ? "monthly" : "weekly",
        }))
        .filter((r) => r.name || r.amount > 0),
    );
    onClose();
  }

  if (!open) return null;

  const usedNames = new Set(rows.map((r) => (r.name || "").toLowerCase()));
  const suggestions = SUGGESTED.filter((s) => !usedNames.has(s.name.toLowerCase()));

  const inputStyle = {
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: "8px",
    color: "#F0F6FC",
    fontSize: "14px",
    fontFamily: "'Inter', sans-serif",
    outline: "none",
    padding: "9px 11px",
  };

  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 94 }} />
      <div
        style={{
          position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)",
          zIndex: 95, width: "min(520px, calc(100vw - 32px))", maxHeight: "88vh",
          display: "flex", flexDirection: "column", background: "#1A1830",
          border: "1px solid rgba(255,255,255,0.1)", borderRadius: "16px",
          boxShadow: "0 24px 64px rgba(0,0,0,0.55)", fontFamily: "'Inter', sans-serif",
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", gap: "11px", padding: "18px 20px", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "34px", height: "34px", borderRadius: "10px", background: "rgba(56,189,248,0.16)" }}>
            <ShoppingCart size={18} style={{ color: "#38BDF8" }} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: "16px", fontWeight: 700, color: "#F0F6FC" }}>Weekly Spending</div>
            <div style={{ fontSize: "12px", color: "#8B8FA8" }}>Groceries, gas & other day-to-day money</div>
          </div>
          <button onClick={onClose} aria-label="Close" style={{ background: "none", border: "none", color: "#8B8FA8", cursor: "pointer", padding: "4px" }}>
            <X size={20} />
          </button>
        </div>

        {/* Explainer */}
        <div style={{ padding: "12px 20px", fontSize: "12.5px", lineHeight: 1.5, color: "#C9CDE0", background: "rgba(56,189,248,0.06)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
          These aren't bills — they're the money you spend every week that never had a line in Stryde. We subtract them from each pay period's <strong style={{ color: "#38BDF8" }}>End Balance</strong> so your projection reflects real life, not just scheduled bills.
        </div>

        {/* Rows */}
        <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px", display: "flex", flexDirection: "column", gap: "10px" }}>
          {rows.map((r) => (
            <div key={r.id} style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <input
                value={r.name}
                onChange={(e) => update(r.id, { name: e.target.value })}
                placeholder="Category"
                style={{ ...inputStyle, flex: 1, minWidth: 0 }}
              />
              <div style={{ display: "flex", alignItems: "center", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "8px", paddingLeft: "9px" }}>
                <span style={{ color: "#8B8FA8", fontSize: "14px" }}>$</span>
                <input
                  value={r.amount}
                  onChange={(e) => update(r.id, { amount: e.target.value.replace(/[^0-9.]/g, "") })}
                  placeholder="0"
                  inputMode="decimal"
                  style={{ ...inputStyle, border: "none", background: "none", width: "64px", padding: "9px 6px" }}
                />
              </div>
              <select
                value={r.cadence}
                onChange={(e) => update(r.id, { cadence: e.target.value })}
                style={{ ...inputStyle, cursor: "pointer", padding: "9px 8px" }}
              >
                <option value="weekly">/ week</option>
                <option value="monthly">/ month</option>
              </select>
              <button onClick={() => remove(r.id)} aria-label="Remove" style={{ background: "none", border: "none", color: "#6E7681", cursor: "pointer", padding: "6px", flexShrink: 0 }}>
                <Trash2 size={16} />
              </button>
            </div>
          ))}

          <button
            onClick={() => add()}
            style={{ display: "flex", alignItems: "center", gap: "6px", alignSelf: "flex-start", marginTop: "2px", padding: "8px 12px", borderRadius: "8px", background: "rgba(255,255,255,0.05)", border: "1px dashed rgba(255,255,255,0.18)", color: "#A99DFF", fontSize: "13px", cursor: "pointer", fontFamily: "inherit", fontWeight: 600 }}
          >
            <Plus size={15} /> Add category
          </button>

          {suggestions.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "4px" }}>
              {suggestions.map((s) => (
                <button
                  key={s.name}
                  onClick={() => add(s.name, s.cadence)}
                  style={{ padding: "5px 10px", borderRadius: "20px", background: "rgba(108,99,255,0.1)", border: "1px solid rgba(108,99,255,0.25)", color: "#C9BFFF", fontSize: "12px", cursor: "pointer", fontFamily: "inherit" }}
                >
                  + {s.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Totals + save */}
        <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", padding: "14px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
          <div style={{ fontSize: "12.5px", color: "#8B8FA8" }}>
            <span style={{ color: "#F0F6FC", fontWeight: 600 }}>~${fmt(perPeriod)}</span> per pay period
            <span style={{ margin: "0 6px", opacity: 0.4 }}>·</span>
            <span style={{ color: "#F0F6FC", fontWeight: 600 }}>~${fmt(monthly)}</span> / mo
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <button onClick={onClose} style={{ padding: "9px 16px", borderRadius: "8px", background: "none", border: "1px solid rgba(255,255,255,0.14)", color: "#8B8FA8", fontSize: "13px", fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
              Cancel
            </button>
            <button onClick={handleSave} style={{ padding: "9px 18px", borderRadius: "8px", background: "#38BDF8", border: "none", color: "#0A1420", fontSize: "13px", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
              Save
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

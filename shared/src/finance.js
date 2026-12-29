// Stryde finance engine — pure functions, no React, no platform APIs.
//
// Everything takes an explicit `ctx` so the same math runs identically on web
// and mobile. Keeping this UI-free is the whole point: the numbers can never
// drift between the two apps, and the logic is testable in isolation.
//
// ctx shape (all optional unless noted):
//   payPeriods        [{ id, start_date, end_date }]           (required)
//   income            [{ id, name, fixed_amount, frequency, next_pay_date }]
//   bills             [{ id, name, amount, frequency, due_day, due_day_2,
//                        due_month, account_id, transfer_to_account_id, is_active }]
//   accounts          [{ id, name, current_balance, is_primary, is_accumulating,
//                        accumulation_target, due_day, minimum_buffer }]
//   billPayments      { `${billId}-${periodStart}`: { is_paid, paid_amount } }
//   skippedBillPeriods Set of `${billId}-${periodStart}`
//   earlyPayments      Set of `${incomeId}-${periodStart}`  (income marked "Got Paid")
//   incomeOverrides    { `${incomeId}-${periodStart}`: amount }  — per-period paycheck override
//   transfers          { [accountId]: amount }  — WTMG transfers for the CURRENT period
//   nextTransfers      { [accountId]: amount }  — WTMG transfers pre-funded for the NEXT period
//   today              Date (defaults to now)

import { localDateStr, startOfToday } from "./dates.js";

// ── Payment record helpers ───────────────────────────────────────────────────

export function getBillPaymentRecord(billPayments, billId, periodStart) {
  return (billPayments || {})[`${billId}-${periodStart}`] || null;
}

export function isBillPaidInPeriod(billPayments, billId, periodStart) {
  const p = getBillPaymentRecord(billPayments, billId, periodStart);
  return p ? (p.is_paid || (p.paid_amount || 0) > 0) : false;
}

export function getBillPaidAmount(billPayments, billId, periodStart) {
  const p = getBillPaymentRecord(billPayments, billId, periodStart);
  return p ? (p.paid_amount || 0) : 0;
}

// Fully paid = flagged paid, or the amount paid already covers the template.
// (isBillPaidInPeriod is true for *partials* too, so it can't be used here.)
export function isBillFullyPaid(billPayments, bill, periodStart) {
  const p = getBillPaymentRecord(billPayments, bill.id, periodStart);
  if (!p) return false;
  return p.is_paid || (p.paid_amount || 0) >= (bill.amount || 0);
}

// What a bill actually costs the period. Once it's fully paid we use the real
// amount paid — which may be higher or lower than the template (e.g. a bigger
// electric bill this month) — otherwise the template amount we still expect to
// leave. This keeps totals and projections honest to what really happened.
export function getBillPeriodCost(billPayments, bill, periodStart) {
  return isBillFullyPaid(billPayments, bill, periodStart)
    ? getBillPaidAmount(billPayments, bill.id, periodStart)
    : (bill.amount || 0);
}

// A one-time payment is finished once it's been paid. Because it only ever
// lands in a single period, any fully-paid record means it's done and should
// drop off the active Bills list.
export function isOneTimeBillDone(bill, billPayments = {}) {
  if ((bill.frequency || "monthly") !== "one-time") return false;
  return Object.entries(billPayments).some(
    ([key, rec]) =>
      key.startsWith(`${bill.id}-`) &&
      (rec.is_paid || (rec.paid_amount || 0) >= (bill.amount || 0))
  );
}

export function isBillSkipped(skippedBillPeriods, billId, periodStart) {
  return !!(skippedBillPeriods && skippedBillPeriods.has(`${billId}-${periodStart}`));
}

// ── Bill scheduling ──────────────────────────────────────────────────────────

/** Does a bill with this due_day land inside [periodStart, periodEnd]? */
function dueDayInPeriod(day, periodStart, periodEnd) {
  if (!day) return false;
  const thisMonth = new Date(periodStart.getFullYear(), periodStart.getMonth(), day, 23, 59, 59);
  const nextMonth = new Date(periodStart.getFullYear(), periodStart.getMonth() + 1, day, 23, 59, 59);
  return (
    (thisMonth >= periodStart && thisMonth <= periodEnd) ||
    (nextMonth >= periodStart && nextMonth <= periodEnd)
  );
}

/** Is this bill due within the given pay period? Handles every frequency. */
export function isBillDueInPeriod(bill, periodStart, periodEnd) {
  const freq = bill.frequency || "monthly";

  // Start date — a bill isn't active until its start_date. If the whole period
  // ends before the bill begins, it doesn't belong here yet. (NULL = already
  // active.) Applies to recurring bills; a one-time bill carries its own date.
  if (bill.start_date && freq !== "one-time") {
    const billStart = new Date(bill.start_date + "T00:00:00");
    if (periodEnd < billStart) return false;
  }

  // One-time payment — lands only in the single period containing its date.
  if (freq === "one-time") {
    if (!bill.due_date) return false;
    const d = new Date(bill.due_date + "T12:00:00");
    return d >= periodStart && d <= periodEnd;
  }

  // Every paycheck — always lands in every period.
  if (freq === "biweekly" || freq === "payday") return true;

  if (freq === "quarterly") {
    if (!bill.due_month || !bill.due_day) return false;
    const startMonth = bill.due_month - 1;
    return [0, 3, 6, 9].some((offset) => {
      const m = (startMonth + offset) % 12;
      const y = periodStart.getFullYear() + (startMonth + offset >= 12 ? 1 : 0);
      const d = new Date(y, m, bill.due_day, 23, 59, 59);
      return d >= periodStart && d <= periodEnd;
    });
  }

  if (freq === "annually") {
    if (!bill.due_month || !bill.due_day) return false;
    const thisYear = new Date(periodStart.getFullYear(), bill.due_month - 1, bill.due_day, 23, 59, 59);
    const nextYear = new Date(periodStart.getFullYear() + 1, bill.due_month - 1, bill.due_day, 23, 59, 59);
    return (
      (thisYear >= periodStart && thisYear <= periodEnd) ||
      (nextYear >= periodStart && nextYear <= periodEnd)
    );
  }

  if (freq === "semi-monthly") {
    return dueDayInPeriod(bill.due_day, periodStart, periodEnd) ||
           dueDayInPeriod(bill.due_day_2, periodStart, periodEnd);
  }

  return dueDayInPeriod(bill.due_day, periodStart, periodEnd);
}

/** The date a bill effectively hits within a period — used only for sorting. */
function billActualDate(bill, periodStart, periodEnd) {
  const freq = bill.frequency || "monthly";
  if (freq === "one-time" && bill.due_date) return new Date(bill.due_date + "T12:00:00");
  if (freq === "payday" || freq === "biweekly") return periodStart;
  // Semi-monthly bills have TWO due days — consider both (web's billDueInPeriod
  // already does; before this, the mobile Bills-Remaining tile dropped the
  // second occurrence near month boundaries).
  const days = (freq === "semi-monthly" ? [bill.due_day, bill.due_day_2] : [bill.due_day]).filter((d) => d);
  if (days.length === 0) return periodEnd;
  const candidates = [];
  days.forEach((d) => {
    candidates.push(new Date(periodStart.getFullYear(), periodStart.getMonth(), d));
    candidates.push(new Date(periodStart.getFullYear(), periodStart.getMonth() + 1, d));
  });
  candidates.sort((a, b) => a - b);
  const inPeriod = candidates.find((c) => c >= periodStart && c <= periodEnd);
  if (inPeriod) return inPeriod;
  return candidates.find((c) => c >= periodStart) || candidates[candidates.length - 1];
}

// ── Income scheduling ────────────────────────────────────────────────────────

/** All deposits for one income source landing inside a period. */
function incomeItemsInPeriod(inc, periodStart, periodEnd) {
  const out = [];
  if (!inc.next_pay_date || !inc.fixed_amount) return out;

  const baseDate = new Date(inc.next_pay_date + "T12:00:00");
  const interval = inc.frequency === "weekly" ? 7 : inc.frequency === "biweekly" ? 14 : 0;

  if (interval === 0) {
    // Monthly — the pay day may fall in the period's start month or end month.
    // When a period sits inside ONE calendar month both candidates collide, so
    // dedupe by date or the deposit gets counted twice.
    const payDay = baseDate.getDate();
    const seen = new Set();
    [
      new Date(periodStart.getFullYear(), periodStart.getMonth(), payDay, 12, 0, 0),
      new Date(periodEnd.getFullYear(), periodEnd.getMonth(), payDay, 12, 0, 0),
    ].forEach((d) => {
      const key = localDateStr(d);
      if (d >= periodStart && d <= periodEnd && !seen.has(key)) {
        seen.add(key);
        out.push({ ...inc, actualPayDate: key });
      }
    });
    return out;
  }

  // Walk back to at-or-before periodEnd, then sweep forward.
  let payDate = new Date(baseDate);
  while (payDate > periodEnd) payDate.setDate(payDate.getDate() - interval);
  while (payDate <= periodEnd) {
    if (payDate >= periodStart) {
      out.push({ ...inc, actualPayDate: localDateStr(payDate) });
    }
    payDate = new Date(payDate);
    payDate.setDate(payDate.getDate() + interval);
  }
  return out;
}

/**
 * Is this deposit still ahead of us?
 *
 * Only a future deposit can be "received early" — once the pay date arrives the
 * money is already in the synced balance, so there's nothing left to mark and
 * the "Got Paid" affordance must not be offered. Marking it anyway writes a row
 * that changes no number, which reads as a broken button.
 */
export function isIncomeFuture(inc, today = new Date()) {
  return !!(inc.actualPayDate && new Date(inc.actualPayDate + "T12:00:00") > today);
}

/** Can the user mark this deposit as received early? */
export function canMarkIncomeReceived(inc, periodKey, ctx) {
  if (ctx.earlyPayments?.has(`${inc.id}-${periodKey}`)) return false;
  return isIncomeFuture(inc, ctx.today ? new Date(ctx.today) : new Date());
}

// ── Accumulating-account contributions ("Set Aside") ─────────────────────────

function buildContributions(ctx, upcomingPeriods, today) {
  const { accounts = [], bills = [] } = ctx;
  const contributions = [];
  const covered = new Set();

  const periodsUntil = (dueDate) => {
    let count = 0;
    for (const p of upcomingPeriods) {
      count++;
      if (dueDate <= new Date(p.end_date + "T23:59:59")) break;
    }
    return Math.max(1, count);
  };

  const nextDue = (day) => {
    let d = new Date(today.getFullYear(), today.getMonth(), day);
    if (d <= today) d = new Date(today.getFullYear(), today.getMonth() + 1, day);
    return d;
  };

  // Account-driven: accumulating account with a due_day + target.
  accounts.forEach((acct) => {
    if (!acct.is_accumulating || !acct.due_day || !acct.accumulation_target) return;
    const target = acct.accumulation_target;
    const saved = Math.min(acct.current_balance || 0, target);
    const stillNeeded = Math.max(0, target - saved);
    if (stillNeeded === 0) return;
    const dueDate = nextDue(acct.due_day);
    covered.add(acct.id);
    contributions.push({
      name: acct.name,
      amount: stillNeeded / periodsUntil(dueDate),
      dueDate, saved, target, accountId: acct.id,
    });
  });

  // Bill-driven: a bill that transfers into an accumulating account.
  bills.forEach((bill) => {
    if (!bill.transfer_to_account_id) return;
    const dest = accounts.find((a) => a.id === bill.transfer_to_account_id);
    if (!dest?.is_accumulating) return;
    if (covered.has(dest.id)) return;
    const target = bill.amount;
    const saved = Math.min(dest.current_balance || 0, target);
    const stillNeeded = Math.max(0, target - saved);
    if (stillNeeded === 0) return;
    const dueDate = nextDue(bill.due_day);
    covered.add(dest.id);
    contributions.push({
      name: dest.name,
      amount: stillNeeded / periodsUntil(dueDate),
      dueDate, saved, target, accountId: dest.id,
    });
  });

  return contributions;
}

// ── Variable (weekly) spending ───────────────────────────────────────────────

// Average days per month (365.25 / 12) so a monthly amount converts to a daily
// rate that's correct across the year.
const DAYS_PER_MONTH = 30.4375;
const DAY_MS = 86400000;

/**
 * What a user's variable-spending categories (groceries, gas, etc.) cost over a
 * single pay period. Each category is { amount, cadence: "weekly" | "monthly" }.
 * We reduce every category to a per-day rate and multiply by the number of days
 * the period actually covers, so the deduction is correct for any pay cadence.
 *
 * For the CURRENT period we only count days from `today` forward: spending that
 * already happened is baked into the live account balance, so counting the whole
 * period would double-subtract it. Future periods count their full span.
 *
 * This is the shared definition every client uses so web, mobile, and macOS all
 * reduce End Balance by the same number.
 */
export function periodVariableSpending(categories, periodStart, periodEnd, today = null, filter = null) {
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

/** True for a budget line the user tagged as "pay yourself" savings. */
export function isSavingsBudgetLine(c) {
  return c?.kind === "savings";
}

/**
 * Portion of a period's budget earmarked as savings. Same per-day proration as
 * periodVariableSpending, but only the lines tagged kind: "savings". This amount
 * is BOTH subtracted from End Balance (it leaves checking) AND added to the
 * projected Savings balance — a transfer to yourself, net worth unchanged.
 */
export function periodSavingsBudget(categories, periodStart, periodEnd, today = null) {
  return periodVariableSpending(categories, periodStart, periodEnd, today, isSavingsBudgetLine);
}

/** Monthly-equivalent total of all variable-spending categories (for summaries). */
export function monthlyVariableSpending(categories) {
  if (!Array.isArray(categories)) return 0;
  return categories.reduce((sum, c) => {
    const amount = Number(c?.amount) || 0;
    if (amount <= 0) return sum;
    return sum + (c?.cadence === "monthly" ? amount : amount * (DAYS_PER_MONTH / 7));
  }, 0);
}

// ── Pay period breakdown ─────────────────────────────────────────────────────

/**
 * Build the upcoming pay periods with their income + bills.
 * Returns items: { period, isCurrentPeriod, income, incomeItems, bills, billsTotal, leftOver, contributions }
 */
// limit defaults to 30 so the full rolling 6-month window (~13 biweekly /
// ~26 weekly periods) is covered; callers can still pass a smaller cap.
export function getPayPeriodBreakdown(ctx, limit = 30) {
  const { payPeriods = [], income = [], bills = [], billPayments = {}, accounts = [] } = ctx;
  const today = ctx.today ? new Date(ctx.today) : startOfToday();
  today.setHours(0, 0, 0, 0);

  const upcomingPeriods = [...payPeriods]
    .filter((p) => new Date(p.end_date + "T12:00:00") >= today)
    .sort((a, b) => new Date(a.start_date) - new Date(b.start_date))
    .slice(0, limit);

  const allContributions = buildContributions(ctx, upcomingPeriods, today);

  return upcomingPeriods.map((period) => {
    const periodStart = new Date(period.start_date + "T00:00:00");
    const periodEnd = new Date(period.end_date + "T23:59:59");

    let periodIncome = 0;
    const periodIncomeItems = [];
    income.forEach((inc) => {
      const items = incomeItemsInPeriod(inc, periodStart, periodEnd);
      items.forEach((it) => {
        periodIncome += inc.fixed_amount;
        periodIncomeItems.push(it);
      });
    });

    const periodBills = bills
      .filter((b) => b.is_active !== false)
      .filter((b) => isBillDueInPeriod(b, periodStart, periodEnd))
      .sort((a, b) => {
        const da = billActualDate(a, periodStart, periodEnd);
        const db = billActualDate(b, periodStart, periodEnd);
        if (da - db !== 0) return da - db;
        return (a.name || "").localeCompare(b.name || "");
      });

    // Nets out anything already paid for this period.
    const billsTotal = periodBills.reduce((sum, b) => {
      // Fully paid → nothing left to pay (an over-payment must not turn into a
      // negative "remaining" that quietly shrinks the total). Partial → only
      // the outstanding remainder still counts.
      if (isBillFullyPaid(billPayments, b, period.start_date)) return sum;
      const paid = getBillPaidAmount(billPayments, b.id, period.start_date);
      return sum + Math.max(0, (b.amount || 0) - paid);
    }, 0);

    // Open-ended savings: "paying yourself." It already counts in billsTotal (the
    // money leaves checking), so it is NOT subtracted again — these rows only
    // drive the projected savings balance and an informational per-period line.
    // Accumulating (goal) accounts keep their own smoothed contribution rows.
    const savingsContributions = periodBills
      .map((b) => {
        const dest = getSavingsDestination(b, accounts);
        if (!dest) return null;
        const paid = getBillPaidAmount(billPayments, b.id, period.start_date);
        return {
          name: dest.name,
          accountId: dest.id,
          billId: b.id,
          amount: Math.max(0, (b.amount || 0) - paid),
        };
      })
      .filter((c) => c && c.amount > 0);

    const savingsAdded = savingsContributions.reduce((s, c) => s + c.amount, 0);

    // Distribution plan: how this period's money gets moved out of checking.
    // Every unpaid bill is grouped by the account you move the money INTO —
    // a dedicated "bills" account (Wiley Bills), a savings/envelope account,
    // etc. Bills paid straight from checking need no move and land in a
    // "from checking" bucket. Accumulating goals are excluded (they're funded
    // gradually via the Set Aside contribution rows). The group totals sum to
    // billsTotal, so the card's Income − (moves) always ties to End Balance.
    const distribution = getDistributionGroups(
      { period, bills: periodBills },
      { accounts, billPayments, skippedBillPeriods: ctx.skippedBillPeriods },
    );

    return {
      period,
      isCurrentPeriod: periodStart <= today && periodEnd >= today,
      income: periodIncome,
      incomeItems: periodIncomeItems,
      bills: periodBills,
      billsTotal,
      distribution,
      leftOver: periodIncome - billsTotal,
      contributions: allContributions.filter((c) => periodStart < c.dueDate),
      savingsContributions,
      savingsAdded,
    };
  });
}

// ── End balance chain ────────────────────────────────────────────────────────

/** Balance of the primary checking (main spending) account.
 *  Savings never counts toward "Available Now" even if mis-flagged primary —
 *  "Primary" means your primary CHECKING account. */
export function getPrimaryBalance(accounts = []) {
  return accounts
    .filter((a) => a.is_primary && !a.is_accumulating && a.account_type !== "savings")
    .reduce((sum, a) => sum + (a.current_balance || 0), 0);
}

/** Total currently held across all savings accounts (the "Savings" figure). */
export function getSavingsBalance(accounts = []) {
  return accounts
    .filter((a) => a.account_type === "savings")
    .reduce((sum, a) => sum + (a.current_balance || 0), 0);
}

/**
 * The plain (non-accumulating) savings account a bill pays into, or null.
 *
 * Two ways a bill counts as "paying yourself":
 *  1. It explicitly transfers into a savings account (transfer_to_account_id), OR
 *  2. Its category is "Savings" and the account it names is a savings account —
 *     so a user doesn't have to also tick the "transfer to another account" box.
 * Goal (accumulating) accounts are excluded; they use smoothed contribution rows.
 */
export function getSavingsDestination(bill, accounts = []) {
  const isPlainSavings = (a) => a && a.account_type === "savings" && !a.is_accumulating;

  if (bill.transfer_to_account_id) {
    const dest = accounts.find((a) => a.id === bill.transfer_to_account_id);
    if (isPlainSavings(dest)) return dest;
  }
  if ((bill.category || "").trim().toLowerCase() === "savings") {
    const dest = accounts.find((a) => a.id === bill.account_id);
    if (isPlainSavings(dest)) return dest;
  }
  return null;
}

/**
 * The owned account a bill actually MOVES money into, or null if it's a true
 * expense that leaves you entirely.
 *
 * A "transfer" is money repositioned between your own accounts (checking →
 * groceries/gas envelope, checking → savings) — net worth unchanged. A "bill"
 * is money that leaves (rent, electric) — net worth down. This is what lets the
 * pay-period card split Bills from Transfers.
 *
 * A bill counts as a transfer when:
 *  1. It explicitly transfers into another account (transfer_to_account_id), OR
 *  2. It's paid out of a non-primary account you own (its account_id points at an
 *     envelope/savings account) — the money has to move there first.
 * Accumulating (goal) accounts are excluded: they're funded gradually via their
 * own smoothed contribution rows, not counted as a lump transfer here. Savings
 * destinations ARE included (savings is a transfer you're making to yourself).
 */
export function getBillTransferTarget(bill, accounts = []) {
  // Explicit "transfer to another account" → that account (any non-goal account:
  // a groceries/gas envelope, a savings account, etc).
  if (bill.transfer_to_account_id) {
    const dest = accounts.find((a) => a.id === bill.transfer_to_account_id);
    if (dest && !dest.is_accumulating) return dest;
  }
  // Savings-category shortcut: a bill categorized "Savings" that points at a
  // savings account counts without needing the checkbox.
  if ((bill.category || "").trim().toLowerCase() === "savings") {
    const dest = accounts.find((a) => a.id === bill.account_id);
    if (dest && dest.account_type === "savings" && !dest.is_accumulating) return dest;
  }
  // NOTE: the account a bill is merely *paid from* (account_id) is NOT a transfer.
  // Many users draft every bill from a dedicated non-primary "bills" account —
  // those are still real bills, not money moving into an envelope you keep.
  return null;
}

/**
 * Is this item a transfer (money moved into an account you own) rather than a
 * bill (money that leaves you)? The explicit `is_transfer` flag — chosen when
 * the item is created — wins. Back-compat: an item with an explicit transfer
 * destination (or a Savings-category link) still reads as a transfer even if the
 * flag was never set. A transfer need NOT have a destination account: food/gas
 * can just be tagged "not a bill". A transfer whose destination is a goal
 * (accumulating) account is excluded here — those use smoothed contributions.
 */
/**
 * The distribution plan for a period: every unpaid bill grouped by the account
 * you MOVE the money into. Returns rows [{ accountId, name, amount, isSavings,
 * isChecking }], most-money-first. This is the "where does each payday's money
 * go" view — e.g. "Wiley Bills $2,580 · Savings $4,000 · Food/Gas $800".
 *
 *  - transfer_to_account_id (explicit transfer) → that account
 *  - else a non-primary account_id (a dedicated bills/envelope account you fund)
 *  - else it's paid straight from checking → the "from checking" bucket (money
 *    that just leaves; no transfer to make)
 * Accumulating goals are skipped (funded via Set Aside contributions). Group
 * amounts sum to the period's unpaid billsTotal.
 */
export function getDistributionGroups(item, ctx) {
  const { accounts = [], billPayments = {}, skippedBillPeriods } = ctx;
  const periodKey = item.period.start_date;
  const groups = {};
  (item.bills || []).forEach((b) => {
    if (isBillSkipped(skippedBillPeriods, b.id, periodKey)) return; // skipped → no money moves
    if (isBillFullyPaid(billPayments, b, periodKey)) return;
    const amount = Math.max(0, (b.amount || 0) - getBillPaidAmount(billPayments, b.id, periodKey));
    if (amount <= 0) return;

    let key, group;
    if (b.is_transfer) {
      // Explicitly typed a transfer: its own "move" line, regardless of which
      // account it's drafted from — so you can split e.g. Food/Gas out of a
      // shared bills account. Into a named destination if one is set.
      const td = b.transfer_to_account_id ? accounts.find((a) => a.id === b.transfer_to_account_id) : null;
      if (td && td.is_accumulating) return; // goal → Set Aside rows
      key = td ? td.id : `bill-${b.id}`;
      group = { key, accountId: td ? td.id : null, name: td ? td.name : b.name, isSavings: td ? td.account_type === "savings" : false, isChecking: false, amount: 0 };
    } else {
      // A regular bill: grouped by the account you move money into to fund it
      // (a non-primary bills/envelope/savings account), else paid from checking.
      let dest = null;
      if (b.transfer_to_account_id) {
        dest = accounts.find((a) => a.id === b.transfer_to_account_id) || null;
      } else if (b.account_id) {
        const a = accounts.find((x) => x.id === b.account_id);
        if (a && !a.is_primary) dest = a;
      }
      if (dest && dest.is_accumulating) return; // goal → Set Aside rows, not a move
      key = dest ? dest.id : "__checking";
      group = { key, accountId: dest ? dest.id : null, name: dest ? dest.name : "From checking", isSavings: dest ? dest.account_type === "savings" : false, isChecking: !dest, amount: 0 };
    }
    if (!groups[key]) groups[key] = group;
    groups[key].amount += amount;
  });
  return Object.values(groups).sort((a, b) => b.amount - a.amount);
}

export function isTransferBill(bill, accounts = []) {
  if (getBillTransferTarget(bill, accounts)) return true;
  if (bill.is_transfer) {
    if (bill.transfer_to_account_id) {
      const dest = accounts.find((a) => a.id === bill.transfer_to_account_id);
      if (dest && dest.is_accumulating) return false; // goal → handled by contributions
    }
    return true;
  }
  return false;
}

/**
 * The bills a period subtracts from the running balance.
 *
 * Accumulating accounts are excluded — they're funded gradually via their own
 * contribution rows, not by subtracting the whole bill.
 *
 * For the CURRENT period, bills paid out of a non-primary "bills" account are
 * excluded once the WTMG transfer is confirmed: the live primary balance already
 * dropped when that money moved, so subtracting the bills too would double-count.
 *
 * For FUTURE periods no transfer is modelled and the running balance is the whole
 * money pool, so the bill itself is the outflow — always subtract it.
 */
export function getBillsForEndBalance(item, ctx, isNext = false) {
  const { accounts = [], billPayments = {}, skippedBillPeriods, transfers = {}, nextTransfers = {} } = ctx;
  const periodKey = item.period.start_date;
  const isCurrent = item.isCurrentPeriod;

  // Net the bills-account funding on the CURRENT period AND a pre-funded NEXT
  // period. Money moved into a non-primary "bills" account (a WTMG transfer FROM
  // primary) has already left the live primary balance — which seeds this
  // period's START — so the individual bills must NOT be subtracted again, or
  // they'd be double-counted. Only the still-unfunded remainder comes out of
  // primary. Future periods beyond next: no transfer is modelled, so the bill
  // itself is the outflow.
  const netAcctPeriod = isCurrent || isNext;
  const periodTransfers = isCurrent ? transfers : (isNext ? nextTransfers : {});

  const unpaidByAcct = {};
  if (netAcctPeriod) {
    item.bills.forEach((b) => {
      if (isBillSkipped(skippedBillPeriods, b.id, periodKey)) return;
      // Current period: a paid bill already left the live balance, skip it.
      // Next period: "paid" doesn't mean the money left primary — only the
      // funding transfer does — so count the full bill and net it below.
      if (isCurrent && isBillPaidInPeriod(billPayments, b.id, periodKey)) return;
      if (!b.account_id) return;
      const acct = accounts.find((a) => a.id === b.account_id);
      if (!acct || acct.is_accumulating) return;
      if (acct.is_primary) return;
      unpaidByAcct[b.account_id] =
        (unpaidByAcct[b.account_id] || 0) + getBillPeriodCost(billPayments, b, periodKey);
    });
  }

  // Direct outflow: bills paid from primary / no account, plus every bill on a
  // FUTURE period that isn't the pre-funded next one. Non-primary bills-account
  // bills on the current/next period are handled by the per-account netting
  // below, and items already paid/moved out on those periods are dropped (the
  // money already left primary → this period's START).
  let total = item.bills
    .filter((b) => {
      if (isBillSkipped(skippedBillPeriods, b.id, periodKey)) return false;
      if (isCurrent && isBillPaidInPeriod(billPayments, b.id, periodKey)) return false;
      if (b.account_id) {
        const acct = accounts.find((a) => a.id === b.account_id);
        if (acct?.is_accumulating) return false;
        const isPrimary = acct?.is_primary && !acct?.is_accumulating;
        if (!isPrimary && netAcctPeriod) return false; // netted per-account below
      }
      return true;
    })
    .reduce((sum, b) => sum + getBillPeriodCost(billPayments, b, periodKey), 0);

  // Add back only the un-transferred remainder of each bills account.
  if (netAcctPeriod) {
    Object.keys(unpaidByAcct).forEach((acctId) => {
      const transferred = periodTransfers[acctId] || 0;
      total += Math.max(0, unpaidByAcct[acctId] - transferred);
    });
  }

  return total;
}

/**
 * Chain the running balance across periods.
 * Adds: startBalance, pendingIncome, billsDeducted, billsForEndBalance, endBalance, isCurrent.
 */
export function enrichBreakdown(breakdown, ctx) {
  const { accounts = [], billPayments = {}, skippedBillPeriods, earlyPayments, variableSpending, incomeOverrides = {} } = ctx;
  const today = ctx.today ? new Date(ctx.today) : new Date();

  // Per-period income amount: an override for this (income, period) if present,
  // otherwise the planned amount. Lets a variable/hourly paycheck differ for one
  // period without changing income.fixed_amount everywhere.
  const incomeAmt = (inc, periodKey) => {
    const ov = incomeOverrides[`${inc.id}-${periodKey}`];
    return ov != null ? Number(ov) : (inc.fixed_amount || 0);
  };

  let runningBalance = getPrimaryBalance(accounts);
  let runningSavings = getSavingsBalance(accounts);

  // The period right after the current one — pre-funding it (moving money into a
  // bills account early) must net the same way the current period does.
  const curIdxBd = breakdown.findIndex((it) => it.isCurrentPeriod);
  const nextPeriodStart = curIdxBd >= 0 ? breakdown[curIdxBd + 1]?.period?.start_date : null;

  return breakdown.map((item) => {
    const isCurrent = item.isCurrentPeriod;
    const isNext = !!nextPeriodStart && item.period.start_date === nextPeriodStart;
    const startBalance = runningBalance;
    const savingsStart = runningSavings;
    const periodKey = item.period.start_date;

    // Current period: the primary balance already includes income that landed.
    // Only count deposits still to come. Future periods: count it all, minus
    // anything already marked received early (it's in the balance already).
    const pendingIncome = isCurrent
      ? item.incomeItems
          .filter((inc) => {
            if (earlyPayments?.has(`${inc.id}-${periodKey}`)) return false;
            return inc.actualPayDate && new Date(inc.actualPayDate + "T12:00:00") > today;
          })
          .reduce((sum, inc) => sum + incomeAmt(inc, periodKey), 0)
      : item.incomeItems
          .filter((inc) => !earlyPayments?.has(`${inc.id}-${periodKey}`))
          .reduce((sum, inc) => sum + incomeAmt(inc, periodKey), 0);

    // Bills tile ("Bills Remaining"): unpaid amounts, minus skipped. This drops
    // as you pay — correct, it's what's still left to pay. Note it is NOT what the
    // End Balance subtracts: on a future period the End Balance counts a bill
    // whether paid or not (the money leaves either way), so pre-paying reduces
    // Bills Remaining but leaves the End Balance flat.
    const skippedUnpaid = item.bills
      .filter((b) => isBillSkipped(skippedBillPeriods, b.id, periodKey))
      .reduce((sum, b) => sum + ((b.amount || 0) - getBillPaidAmount(billPayments, b.id, periodKey)), 0);
    const billsDeducted = item.billsTotal - skippedUnpaid;

    const billsForEndBalance = getBillsForEndBalance(item, ctx, isNext);

    // Variable spending (groceries, gas, …) — the day-to-day money that isn't a
    // scheduled bill. Subtracting it turns End Balance from a bills-only ceiling
    // into a realistic forecast. Current period is pro-rated to the days still
    // ahead; future periods count their full span.
    const pStart = new Date(item.period.start_date + "T00:00:00");
    const pEnd = new Date(item.period.end_date + "T23:59:59");
    const variableSpend = periodVariableSpending(variableSpending, pStart, pEnd, isCurrent ? today : null);

    const endBalance = startBalance + pendingIncome - billsForEndBalance - variableSpend;
    runningBalance = endBalance;

    // Projected savings grows by this period's scheduled "pay yourself" transfers
    // (savingsAdded, from bills) PLUS any budget line the user tagged as savings.
    // The budget-savings amount already left End Balance above — here it lands in
    // the savings projection, so net worth is unchanged.
    const savingsBudget = periodSavingsBudget(variableSpending, pStart, pEnd, isCurrent ? today : null);
    const savingsEnd = savingsStart + (item.savingsAdded || 0) + savingsBudget;
    runningSavings = savingsEnd;

    return {
      ...item,
      startBalance,
      pendingIncome,
      billsDeducted,
      billsForEndBalance,
      variableSpending: variableSpend,
      savingsBudgetAdded: savingsBudget,
      endBalance,
      savingsStart,
      savingsEnd,
      isCurrent,
    };
  });
}

// ── Monthly Projection (the 4 dashboard tiles) ───────────────────────────────

/**
 * The four tiles, which must always tie out as:
 *   availableThisMonth = availableNow + incomeThisMonth - billsRemaining
 *
 * billsRemaining = unpaid bills for the current period plus any upcoming period
 * that ENDS within this calendar month. A period that merely *starts* this month
 * but ends in the next (e.g. Jul 30 - Aug 12) belongs to next month.
 */
export function getMonthlyProjection(rows, ctx) {
  const { accounts = [], earlyPayments, incomeOverrides = {} } = ctx;
  const incomeAmt = (inc, periodKey) => {
    const ov = incomeOverrides[`${inc.id}-${periodKey}`];
    return ov != null ? Number(ov) : (inc.fixed_amount || 0);
  };
  const today = ctx.today ? new Date(ctx.today) : new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();
  const monthEndDate = new Date(currentYear, currentMonth + 1, 0, 23, 59, 59);

  const availableNow = getPrimaryBalance(accounts);

  // Deposits still to land, inside this calendar month, not already received.
  const incomeThisMonth = rows
    .flatMap((item) => item.incomeItems.map((inc) => ({ ...inc, _ps: item.period.start_date })))
    .filter((inc) => {
      if (!inc.actualPayDate) return false;
      const d = new Date(inc.actualPayDate + "T12:00:00");
      if (!(d.getMonth() === currentMonth && d.getFullYear() === currentYear && d > today)) return false;
      if (earlyPayments?.has(`${inc.id}-${inc._ps}`)) return false;
      return true;
    })
    .reduce((sum, inc) => sum + incomeAmt(inc, inc._ps), 0);

  // Bills Remaining — the simple, only rule: every unpaid (non-skipped) bill
  // whose DUE DATE is on or before the last day of this calendar month, from
  // the current pay period onward. Which pay period a bill sits in is
  // irrelevant — only its due date and whether it's paid. This makes a pay
  // period that starts this month but spills into next (e.g. Oct 22–Nov 4)
  // contribute its THIS-month bills (Oct 22–31) and drop only its next-month
  // ones; fully past periods are carry-over, not "remaining this month".
  const billsRemaining = rows.reduce((sum, item) => {
    const pStart = new Date(item.period.start_date + "T00:00:00");
    const pEnd = new Date(item.period.end_date + "T23:59:59");
    if (!item.isCurrent && pEnd < today) return sum; // fully past → carry-over, not this month
    const pk = item.period.start_date;
    let periodSum = 0;
    (item.bills || []).forEach((b) => {
      if (isBillSkipped(ctx.skippedBillPeriods, b.id, pk)) return;
      const due = billActualDate(b, pStart, pEnd);
      if (!due || due > monthEndDate) return; // due in a later month → not this month
      periodSum += Math.max(0, (b.amount || 0) - getBillPaidAmount(ctx.billPayments, b.id, pk));
    });
    return sum + periodSum;
  }, 0);

  // Bills you've already funded via a confirmed WTMG transfer are paid from the
  // bills account, not from primary — and the primary balance already dropped
  // when that money moved (it's baked into availableNow). Subtracting them again
  // in "Available This Month" would double-count them, and marking one paid would
  // make the tile jump. Add the funded amount back so it stays stable.
  //
  // For the common single-account user this is always 0 (no transfers), so the
  // tiles still read exactly availableNow + income - billsRemaining.
  const current = rows.find((r) => r.isCurrent);
  const fundedThisPeriod = current ? getFundedBillTotal(current, ctx, monthEndDate) : 0;

  // What still has to come out of spendable cash: gross unpaid bills minus the
  // amount already funded into a bills account. Netting it here keeps the tiles
  // reconciling exactly (availableThisMonth = availableNow + income − this), and
  // is a no-op for single-account users where fundedThisPeriod is 0.
  const billsRemainingNet = Math.max(0, billsRemaining - fundedThisPeriod);

  // Savings: what's held now, and what it projects to at the end of the window
  // if the scheduled "pay yourself" transfers are followed.
  const savingsNow = getSavingsBalance(accounts);
  const projectedSavings = rows.length ? rows[rows.length - 1].savingsEnd ?? savingsNow : savingsNow;

  return {
    availableNow,
    incomeThisMonth,
    billsRemaining: billsRemainingNet,
    availableThisMonth: availableNow + incomeThisMonth - billsRemainingNet,
    savingsNow,
    projectedSavings,
  };
}

/**
 * Remaining unpaid amount of a period's bills that are already covered by a
 * confirmed transfer into their (non-primary) bills account. This is the money
 * that has left primary but is still sitting in the bills account waiting to pay
 * those bills — so it shouldn't count against primary spending twice.
 */
export function getFundedBillTotal(item, ctx, monthEnd = null) {
  const { accounts = [], billPayments = {}, skippedBillPeriods, transfers = {} } = ctx;
  if (!item.isCurrentPeriod) return 0;
  const periodKey = item.period.start_date;
  const pStart = new Date(periodKey + "T00:00:00");
  const pEnd = new Date(item.period.end_date + "T23:59:59");
  const remaining = (b) => (b.amount || 0) - getBillPaidAmount(billPayments, b.id, periodKey);

  // Unpaid total per non-primary bills account. When monthEnd is given, only
  // bills due on or before it count — so the money credited back never exceeds
  // this month's bills (keeps "Available This Month" from over-counting a
  // transfer that also covers next month's bills sitting in the same account).
  const unpaidByAcct = {};
  item.bills.forEach((b) => {
    if (isBillSkipped(skippedBillPeriods, b.id, periodKey)) return;
    if (isBillPaidInPeriod(billPayments, b.id, periodKey)) return;
    const acct = accounts.find((a) => a.id === b.account_id);
    if (!acct || acct.is_primary || acct.is_accumulating) return;
    if (monthEnd) {
      const due = billActualDate(b, pStart, pEnd);
      if (!due || due > monthEnd) return;
    }
    unpaidByAcct[b.account_id] = (unpaidByAcct[b.account_id] || 0) + remaining(b);
  });

  // Funded = what's been moved into each bills account, capped at that account's
  // unpaid bills. PARTIAL transfers count — $357 moved toward $1,780 owed funds
  // $357 of it, so that much stops counting against primary spending.
  let funded = 0;
  Object.keys(unpaidByAcct).forEach((acctId) => {
    funded += Math.min(transfers[acctId] || 0, unpaidByAcct[acctId]);
  });
  return funded;
}

// ── Where The Money Goes ─────────────────────────────────────────────────────

/**
 * The single total to move to cover a period's bills.
 *
 * We deliberately do NOT route this per account: users know their own setup and
 * distribute it themselves. Bills funded gradually through an accumulating
 * account are excluded; already paid/skipped bills don't need funding.
 */
export function getBillsToTransfer(item, ctx) {
  const { accounts = [], billPayments = {}, skippedBillPeriods } = ctx;
  const periodKey = item.period.start_date;

  return (item.bills || []).reduce((sum, bill) => {
    if (isBillSkipped(skippedBillPeriods, bill.id, periodKey)) return sum;
    if (isBillPaidInPeriod(billPayments, bill.id, periodKey)) return sum;
    if (bill.transfer_to_account_id) {
      const dest = accounts.find((a) => a.id === bill.transfer_to_account_id);
      if (dest?.is_accumulating) return sum;
      return sum + (bill.amount || 0);
    }
    const acct = accounts.find((a) => a.id === bill.account_id);
    if (acct?.is_accumulating) return sum;
    return sum + (bill.amount || 0);
  }, 0);
}

/**
 * The transfers still owed for a period, grouped by the account being funded.
 *
 * Keyed by account_id on purpose — that's what the END BALANCE checks
 * (`transfers[bill.account_id] >= unpaid total`) before it stops subtracting
 * that account's bills, and it's the same row_key the web app writes. Use a
 * synthetic key here and the two apps stop seeing each other's transfers and
 * the current period's end balance never settles.
 *
 * Skips:
 *  - the primary account (you don't transfer money to yourself)
 *  - accumulating accounts (funded gradually via contributions)
 *  - bills already paid or skipped for this period
 */
export function getPeriodTransferGroups(item, ctx) {
  const { accounts = [], billPayments = {}, skippedBillPeriods, transfers = {} } = ctx;
  const periodKey = item.period.start_date;

  const groups = {};
  (item.bills || []).forEach((bill) => {
    if (isBillSkipped(skippedBillPeriods, bill.id, periodKey)) return;
    if (isBillPaidInPeriod(billPayments, bill.id, periodKey)) return;
    if (bill.transfer_to_account_id) return;
    const acct = accounts.find((a) => a.id === bill.account_id);
    if (!acct || acct.is_accumulating || acct.is_primary) return;
    if (!groups[acct.id]) {
      groups[acct.id] = {
        accountId: acct.id,
        name: acct.name,
        total: 0,
        buffer: acct.minimum_buffer || 0,
      };
    }
    groups[acct.id].total += bill.amount || 0;
  });

  return Object.values(groups).map((g) => {
    const needed = g.total + g.buffer;
    const transferred = transfers[g.accountId] || 0;
    return {
      ...g,
      needed,
      transferred,
      remaining: Math.max(0, needed - transferred),
      done: transferred >= needed,
    };
  });
}

/**
 * Bills that were due in the PREVIOUS period and never got paid or skipped.
 *
 * These don't stop being owed just because a new pay period started, so the
 * current period surfaces them as carry-over rather than letting them vanish.
 */
export function getCarryOverBills(ctx) {
  const { payPeriods = [], bills = [], billPayments = {}, skippedBillPeriods } = ctx;
  const today = ctx.today ? new Date(ctx.today) : new Date();
  const todayStr = localDateStr(today);

  const sorted = [...payPeriods].sort((a, b) => new Date(a.start_date) - new Date(b.start_date));
  const curIdx = sorted.findIndex((p) => p.start_date <= todayStr && p.end_date >= todayStr);
  if (curIdx <= 0) return [];

  const prev = sorted[curIdx - 1];
  const prevStart = new Date(prev.start_date + "T00:00:00");
  const prevEnd = new Date(prev.end_date + "T23:59:59");

  return bills.filter((bill) => {
    if (bill.is_active === false) return false;
    if (!isBillDueInPeriod(bill, prevStart, prevEnd)) return false;
    if (isBillSkipped(skippedBillPeriods, bill.id, prev.start_date)) return false;
    if (isBillPaidInPeriod(billPayments, bill.id, prev.start_date)) return false;
    return true;
  }).map((bill) => ({ ...bill, _carryOverFrom: prev.start_date }));
}

// ── Monthly Overview ─────────────────────────────────────────────────────────

/** Group bills the way the Monthly Overview page shows them. */
export function groupBillsForOverview(bills = []) {
  const active = bills.filter((b) => b.is_active !== false);
  return {
    everyPaycheck: active.filter((b) => (b.frequency || "monthly") === "payday"),
    firstHalf: active.filter((b) => (b.frequency || "monthly") === "monthly" && b.due_day >= 1 && b.due_day <= 15),
    secondHalf: active.filter((b) => (b.frequency || "monthly") === "monthly" && b.due_day >= 16 && b.due_day <= 31),
    noDueDay: active.filter((b) => (b.frequency || "monthly") === "monthly" && !b.due_day),
  };
}

/** Monthly income / bills / remaining totals for the Monthly Overview page. */
export function getMonthlyTotals(ctx) {
  const { income = [], bills = [] } = ctx;
  const monthlyIncome = income.reduce(
    (sum, i) => sum + (i.fixed_amount || 0) * incMultiplierOf(i.frequency),
    0
  );
  const monthlyBills = bills
    .filter((b) => b.is_active !== false)
    .reduce((sum, b) => sum + (b.amount || 0) * billMultiplierOf(b.frequency), 0);
  const remaining = monthlyIncome - monthlyBills;
  return { monthlyIncome, monthlyBills, remaining, annual: remaining * 12 };
}

function incMultiplierOf(freq) {
  if (freq === "biweekly") return 2;
  if (freq === "weekly") return 4;
  return 1;
}
function billMultiplierOf(freq) {
  if (freq === "payday" || freq === "biweekly") return 2;
  return 1;
}

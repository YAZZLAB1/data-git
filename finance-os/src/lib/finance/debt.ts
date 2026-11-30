/**
 * Debt payoff projection (pure). Simulates month by month: interest accrues at
 * APR/12 on each balance, every debt receives its minimum payment, and the extra
 * amount plus any minimums freed by paid-off debts goes to the focus debt chosen
 * by the strategy. Results are projections, not recorded facts.
 */
import type { Cents } from "./money";

export type Strategy = "avalanche" | "snowball";

export interface DebtInput {
  id: string;
  name: string;
  balance: Cents; // owed, positive
  apr: number; // percent per year, e.g. 19.9
  minPayment: Cents; // per month
}

export interface PayoffResult {
  feasible: boolean;
  /** Why the plan never finishes (e.g. payments don't cover interest). */
  reason?: string;
  months: number;
  totalInterest: Cents;
  totalPaid: Cents;
  debts: { id: string; name: string; payoffMonth: number | null; interest: Cents }[];
  /** Total balance after each month (index 0 = today). */
  balances: Cents[];
}

export function orderFor(debts: { balance: Cents; apr: number; name: string }[], strategy: Strategy) {
  return [...debts].sort((a, b) =>
    strategy === "avalanche" ? b.apr - a.apr || a.balance - b.balance || a.name.localeCompare(b.name) : a.balance - b.balance || b.apr - a.apr || a.name.localeCompare(b.name),
  );
}

export function simulatePayoff(input: DebtInput[], extraMonthly: Cents, strategy: Strategy, maxMonths = 600): PayoffResult {
  const debts = input.filter((d) => d.balance > 0).map((d) => ({ ...d, remaining: d.balance, interest: 0, payoffMonth: null as number | null }));
  const result: PayoffResult = { feasible: true, months: 0, totalInterest: 0, totalPaid: 0, debts: [], balances: [debts.reduce((s, d) => s + d.remaining, 0)] };
  const budget = debts.reduce((s, d) => s + d.minPayment, 0) + Math.max(0, extraMonthly);
  if (debts.length === 0) return { ...result, debts: [] };
  if (budget <= 0) {
    return { ...result, feasible: false, reason: "Add a minimum payment or an extra monthly amount to see a payoff date.", debts: debts.map((d) => ({ id: d.id, name: d.name, payoffMonth: null, interest: 0 })) };
  }
  let month = 0;
  while (debts.some((d) => d.remaining > 0) && month < maxMonths) {
    month++;
    // 1. interest
    let monthInterest = 0;
    for (const d of debts) {
      if (d.remaining <= 0) continue;
      const i = Math.round((d.remaining * d.apr) / 1200);
      d.remaining += i;
      d.interest += i;
      monthInterest += i;
    }
    // 2. minimums
    let available = budget;
    for (const d of debts) {
      if (d.remaining <= 0) continue;
      const pay = Math.min(d.minPayment, d.remaining, available);
      d.remaining -= pay;
      available -= pay;
    }
    // 3. everything left goes to focus debts in strategy order
    for (const d of orderFor(debts.filter((x) => x.remaining > 0), strategy) as typeof debts) {
      if (available <= 0) break;
      const pay = Math.min(available, d.remaining);
      d.remaining -= pay;
      available -= pay;
    }
    const paidThisMonth = budget - available;
    result.totalPaid += paidThisMonth;
    for (const d of debts) if (d.remaining <= 0 && d.payoffMonth === null) d.payoffMonth = month;
    const total = debts.reduce((s, d) => s + Math.max(0, d.remaining), 0);
    result.balances.push(total);
    // Not shrinking: payments don't cover interest.
    if (month >= 2 && total >= result.balances[month - 1] && paidThisMonth <= monthInterest) {
      return {
        ...result,
        feasible: false,
        reason: "At these payments the interest grows faster than you pay it down. Increase the minimum or extra payment.",
        months: month,
        totalInterest: debts.reduce((s, d) => s + d.interest, 0),
        debts: debts.map((d) => ({ id: d.id, name: d.name, payoffMonth: d.payoffMonth, interest: d.interest })),
      };
    }
  }
  const feasible = debts.every((d) => d.remaining <= 0);
  return {
    ...result,
    feasible,
    reason: feasible ? undefined : "It would take more than 50 years at these payments.",
    months: month,
    totalInterest: debts.reduce((s, d) => s + d.interest, 0),
    debts: debts.map((d) => ({ id: d.id, name: d.name, payoffMonth: d.payoffMonth, interest: d.interest })),
  };
}

/** Balance-weighted average APR. */
export function weightedApr(debts: { balance: Cents; apr: number }[]): number | null {
  const total = debts.reduce((s, d) => s + d.balance, 0);
  if (total <= 0) return null;
  return debts.reduce((s, d) => s + d.apr * d.balance, 0) / total;
}

/** Credit utilization for a card, percent (null without a limit). */
export function utilization(owed: Cents, limit: Cents | null): number | null {
  if (!limit || limit <= 0) return null;
  return (Math.max(0, owed) / limit) * 100;
}

import type { Queryable } from "@/server/db";
import { addMonths, differenceInCalendarDays, format, getDaysInMonth, parseISO, subDays } from "date-fns";
import { toCents, type Cents } from "@/lib/finance/money";
import { utilization, weightedApr } from "@/lib/finance/debt";
import type { RateTable } from "@/lib/finance/currency";
import { listAccounts } from "./accounts";
import { loadRateTable } from "./currency";

export interface DebtView {
  id: string;
  name: string;
  type: string;
  institution: string | null;
  currency: string;
  owed: Cents; // account currency
  owedBase: Cents | null; // base currency
  apr: number | null;
  minPayment: Cents | null; // account currency
  minPaymentBase: Cents | null;
  dueDay: number | null;
  nextDue: string | null;
  daysUntilDue: number | null;
  creditLimit: Cents | null;
  utilization: number | null;
  openingOwed: Cents;
  paidDownPercent: number | null; // since the account was opened
  paidLast90: Cents; // payments (transfers in), account currency
  isArchived: boolean;
  missingDetails: boolean;
  // raw strings for edit forms
  interest_rate: string | null;
  minimum_payment: string | null;
  payment_due_day: number | null;
  credit_limit: string | null;
  opening_balance: string;
  opening_date: string;
  notes: string | null;
  transactionCount: number;
  balance: Cents;
}

/** Next calendar date with the given day of month (clamped to short months), on or after today. */
export function nextDueDate(today: string, day: number): string {
  const t = parseISO(today);
  const clamp = (d: Date) => new Date(d.getFullYear(), d.getMonth(), Math.min(day, getDaysInMonth(d)));
  let due = clamp(t);
  if (due < t) due = clamp(addMonths(new Date(t.getFullYear(), t.getMonth(), 1), 1));
  return format(due, "yyyy-MM-dd");
}

export async function getDebtOverview(tx: Queryable, userId: string, base: string, today: string, rates?: RateTable) {
  const rt = rates ?? (await loadRateTable(tx, userId));
  const accounts = (await listAccounts(tx, userId, { includeArchived: true, asOf: today })).filter((a) => a.cls === "liability" && (!a.is_archived || a.balance > 0));
  const since = format(subDays(parseISO(today), 89), "yyyy-MM-dd");
  const payments = await tx.query<{ to_account_id: string; total: string }>(
    `SELECT to_account_id, sum(to_amount) AS total FROM transactions
      WHERE user_id=$1 AND type='transfer' AND to_account_id IS NOT NULL AND date BETWEEN $2 AND $3 GROUP BY to_account_id`,
    [userId, since, today],
  );
  const paid = new Map(payments.map((p) => [p.to_account_id, toCents(p.total)]));
  const missing = new Map<string, number>();
  const conv = (cents: Cents, currency: string) => {
    if (currency === base) return cents;
    const c = rt.convert(cents, currency, base, today);
    if (!c) missing.set(currency, (missing.get(currency) ?? 0) + 1);
    return c ? c.cents : null;
  };
  const debts: DebtView[] = accounts.map((a) => {
    const owed = Math.max(0, a.balance);
    const opening = toCents(a.opening_balance);
    const min = a.minimum_payment !== null ? toCents(a.minimum_payment) : null;
    const limit = a.credit_limit !== null ? toCents(a.credit_limit) : null;
    const nextDue = a.payment_due_day && owed > 0 ? nextDueDate(today, a.payment_due_day) : null;
    return {
      id: a.id,
      name: a.name,
      type: a.type,
      institution: a.institution,
      currency: a.currency,
      owed,
      owedBase: owed === 0 ? 0 : conv(owed, a.currency),
      apr: a.interest_rate !== null ? Number(a.interest_rate) : null,
      minPayment: min,
      minPaymentBase: min === null ? null : min === 0 ? 0 : conv(min, a.currency),
      dueDay: a.payment_due_day,
      nextDue,
      daysUntilDue: nextDue ? differenceInCalendarDays(parseISO(nextDue), parseISO(today)) : null,
      creditLimit: limit,
      utilization: a.type === "credit_card" ? utilization(owed, limit) : null,
      openingOwed: opening,
      paidDownPercent: opening > 0 ? Math.max(0, Math.min(100, ((opening - owed) / opening) * 100)) : null,
      paidLast90: paid.get(a.id) ?? 0,
      isArchived: a.is_archived,
      missingDetails: owed > 0 && (a.interest_rate === null || a.minimum_payment === null),
      interest_rate: a.interest_rate,
      minimum_payment: a.minimum_payment,
      payment_due_day: a.payment_due_day,
      credit_limit: a.credit_limit,
      opening_balance: a.opening_balance,
      opening_date: a.opening_date,
      notes: a.notes,
      transactionCount: a.transactionCount,
      balance: a.balance,
    };
  });
  debts.sort((x, y) => (y.owedBase ?? 0) - (x.owedBase ?? 0));
  const active = debts.filter((d) => d.owed > 0 && d.owedBase !== null);
  return {
    debts,
    totals: {
      owed: active.reduce((s, d) => s + (d.owedBase ?? 0), 0),
      minimums: active.reduce((s, d) => s + (d.minPaymentBase ?? 0), 0),
      apr: weightedApr(active.filter((d) => d.apr !== null).map((d) => ({ balance: d.owedBase!, apr: d.apr! }))),
      paidLast90: debts.reduce((s, d) => s + (d.paidLast90 === 0 ? 0 : (conv(d.paidLast90, d.currency) ?? 0)), 0),
      count: active.length,
    },
    missing: [...missing].map(([currency, count]) => ({ currency, count })),
  };
}
export type DebtOverview = Awaited<ReturnType<typeof getDebtOverview>>;

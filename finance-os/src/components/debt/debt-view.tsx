"use client";
import * as React from "react";
import Link from "next/link";
import { addMonths, format, parseISO } from "date-fns";
import { AlertTriangle, ArrowRight, CalendarClock, CreditCard, Flame, Info, MoreHorizontal, Pencil, Plus, Snowflake, Sparkles, Wallet } from "lucide-react";
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { DebtOverview, DebtView as Debt } from "@/server/services/debt";
import { simulatePayoff, type Strategy } from "@/lib/finance/debt";
import { centsToDecimal, toCents } from "@/lib/finance/money";
import { normalizeAmountInput } from "@/lib/validation";
import { ACCOUNT_TYPE_LABELS, type AccountType } from "@/lib/finance/ledger";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge, EmptyState, Progress } from "@/components/ui/misc";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/menu";
import { ChartTooltip, Legend } from "@/components/charts/chart-card";
import { AnimatedMoney, Money } from "@/components/common/money";
import { useFmt, usePrefs } from "@/components/common/prefs";
import { useQuickAdd } from "@/components/layout/quick-add";
import { AccountDialog, DebtDetailsDialog } from "@/components/accounts/account-dialogs";
import { AccountIcon } from "@/components/accounts/account-icon";
import { missingRateMessage } from "@/lib/copy";
import { cn } from "@/lib/utils";

export function DebtView({ data }: { data: DebtOverview }) {
  const f = useFmt();
  const quick = useQuickAdd();
  const [adding, setAdding] = React.useState(false);
  const [details, setDetails] = React.useState<Debt | null>(null);
  const active = data.debts.filter((d) => d.owed > 0);
  const paidOff = data.debts.filter((d) => d.owed <= 0);

  const recordPayment = (d: Debt) => {
    const from = quick.accounts.find((a) => a.cls === "asset" && !a.isArchived && a.currency === d.currency) ?? quick.accounts.find((a) => a.cls === "asset" && !a.isArchived);
    quick.open({
      defaults: {
        type: "transfer",
        accountId: from?.id,
        toAccountId: d.id,
        amount: d.minPayment ? centsToDecimal(Math.min(d.minPayment, d.owed)) : "",
        merchant: `${d.name} payment`,
      },
    });
  };

  if (data.debts.length === 0) {
    return (
      <>
        <Card>
          <EmptyState
            icon={<CreditCard />}
            title="No debts tracked yet"
            body="Add credit cards, loans or a mortgage to see what you owe, when payments are due and when you could be debt-free."
            action={
              <Button variant="brand" size="sm" onClick={() => setAdding(true)}>
                <Plus /> Add a debt
              </Button>
            }
          />
        </Card>
        <AccountDialog open={adding} onOpenChange={setAdding} defaultType="personal_loan" />
      </>
    );
  }

  return (
    <div className="space-y-6">
      {data.missing.length > 0 && (
        <p className="flex items-center gap-2 rounded-xl bg-warning-soft px-4 py-2.5 text-sm text-warning">
          <AlertTriangle className="h-4 w-4" />
          {data.missing.map((m) => missingRateMessage(m.count, m.currency, f.baseCurrency)).join(" ")}
        </p>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Debt summary">
        <Stat label="Total owed" value={<AnimatedMoney cents={data.totals.owed} className="text-vermillion" />} sub={`${data.totals.count} active debt${data.totals.count === 1 ? "" : "s"}`} />
        <Stat label="Monthly minimums" value={<AnimatedMoney cents={data.totals.minimums} />} sub="Sum of minimum payments you've entered" />
        <Stat label="Average interest" value={<span className="num">{data.totals.apr === null ? "—" : `${data.totals.apr.toFixed(1)}%`}</span>} sub="APR, weighted by balance" />
        <Stat label="Paid in the last 90 days" value={<AnimatedMoney cents={data.totals.paidLast90} className="text-azure" />} sub="Payments recorded as transfers" />
      </section>

      <div className="grid gap-4 xl:grid-cols-[1.1fr_1fr]">
        <Card>
          <CardHeader className="border-b border-white/10 pb-4">
            <div>
              <CardTitle>Your debts</CardTitle>
              <CardDescription>Balances come from your transactions. Payments are transfers, so they never count as expenses.</CardDescription>
            </div>
            <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
              <Plus /> Add debt
            </Button>
          </CardHeader>
          <ul className="divide-y divide-border/60">
            {active.map((d) => (
              <li key={d.id} className="p-5">
                <div className="flex items-start gap-3">
                  <AccountIcon type={d.type} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/accounts/${d.id}`} className="truncate font-semibold hover:underline">
                        {d.name}
                      </Link>
                      {d.apr !== null && <Badge tone={d.apr >= 15 ? "negative" : "neutral"}>{Number(d.apr.toFixed(2))}% APR</Badge>}
                      {d.isArchived && <Badge tone="outline">Archived</Badge>}
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {ACCOUNT_TYPE_LABELS[d.type as AccountType]}
                      {d.institution ? ` · ${d.institution}` : ""}
                      {d.minPayment !== null ? ` · min ${f.money(d.minPayment, d.currency)}/month` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <Money cents={d.owed} currency={d.currency} className="text-lg font-semibold text-vermillion" />
                    {d.currency !== f.baseCurrency && <p className="num text-xs text-muted-foreground">{d.owedBase === null ? "No rate" : `≈ ${f.money(d.owedBase)}`}</p>}
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {d.paidDownPercent !== null && (
                    <div>
                      <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                        <span>Paid down since {f.date(d.opening_date)}</span>
                        <span className="num font-medium text-foreground">{f.pct(d.paidDownPercent)}</span>
                      </div>
                      <Progress value={d.paidDownPercent} state="brand" />
                    </div>
                  )}
                  {d.utilization !== null && (
                    <div>
                      <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                        <span>Card utilization of {f.money(d.creditLimit!, d.currency, { fractionDigits: 0 })}</span>
                        <span className={cn("num font-medium", d.utilization > 30 ? "text-vermillion" : "text-foreground")}>{f.pct(d.utilization)}</span>
                      </div>
                      <Progress value={d.utilization} state={d.utilization > 70 ? "over" : d.utilization > 30 ? "warning" : "ok"} />
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {d.nextDue && (
                    <span className={cn("inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs", d.daysUntilDue! <= 3 ? "bg-negative-soft text-negative" : d.daysUntilDue! <= 7 ? "bg-warning-soft text-warning" : "bg-muted text-muted-foreground")}>
                      <CalendarClock className="h-3.5 w-3.5" />
                      Due {d.daysUntilDue === 0 ? "today" : d.daysUntilDue === 1 ? "tomorrow" : `in ${d.daysUntilDue} days`} · {f.shortDate(d.nextDue)}
                    </span>
                  )}
                  {d.missingDetails && (
                    <button type="button" onClick={() => setDetails(d)} className="inline-flex items-center gap-1.5 rounded-lg bg-brand-soft px-2 py-1 text-xs text-brand hover:underline">
                      <Info className="h-3.5 w-3.5" /> Add interest rate & minimum for an accurate plan
                    </button>
                  )}
                  <div className="ml-auto flex items-center gap-1.5">
                    <Button size="sm" variant="brand" onClick={() => recordPayment(d)}>
                      <Wallet /> Record payment
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="icon-sm" variant="ghost" aria-label={`More actions for ${d.name}`}>
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        <DropdownMenuItem onSelect={() => setDetails(d)}>
                          <Pencil /> Edit rate, minimum & due day
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link href={`/accounts/${d.id}`}>
                            <ArrowRight /> Balance history
                          </Link>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {paidOff.length > 0 && (
            <p className="border-t border-border/60 px-5 py-3 text-xs text-muted-foreground">
              Paid off: {paidOff.map((d) => d.name).join(", ")} 🎉
            </p>
          )}
        </Card>

        <Planner debts={active} />
      </div>

      <AccountDialog open={adding} onOpenChange={setAdding} defaultType="personal_loan" />
      <DebtDetailsDialog open={!!details} onOpenChange={(o) => !o && setDetails(null)} account={details} />
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub: string }) {
  return (
    <Card className="card-hover p-5">
      <p className="text-[13px] font-medium text-muted-foreground">{label}</p>
      <p className="mt-2 whitespace-nowrap text-2xl font-semibold tracking-tight">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{sub}</p>
    </Card>
  );
}

function Planner({ debts }: { debts: Debt[] }) {
  const f = useFmt();
  const { today } = usePrefs();
  const [strategy, setStrategy] = React.useState<Strategy>("avalanche");
  const [extraRaw, setExtraRaw] = React.useState("0");
  React.useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("fos.debtPlan") ?? "null");
      if (saved?.strategy) setStrategy(saved.strategy);
      if (saved?.extra !== undefined) setExtraRaw(String(saved.extra));
    } catch {}
  }, []);
  React.useEffect(() => {
    try {
      localStorage.setItem("fos.debtPlan", JSON.stringify({ strategy, extra: extraRaw }));
    } catch {}
  }, [strategy, extraRaw]);

  let extra = 0;
  try {
    extra = Math.max(0, toCents(normalizeAmountInput(extraRaw || "0")));
  } catch {
    extra = 0;
  }
  const inputs = debts
    .filter((d) => d.owedBase !== null && d.owedBase > 0)
    .map((d) => ({ id: d.id, name: d.name, balance: d.owedBase!, apr: d.apr ?? 0, minPayment: d.minPaymentBase ?? 0 }));
  const plan = React.useMemo(() => simulatePayoff(inputs, extra, strategy), [JSON.stringify(inputs), extra, strategy]); // eslint-disable-line react-hooks/exhaustive-deps
  const baseline = React.useMemo(() => simulatePayoff(inputs, 0, strategy), [JSON.stringify(inputs), strategy]); // eslint-disable-line react-hooks/exhaustive-deps
  const assumedZero = debts.filter((d) => d.apr === null).map((d) => d.name);
  const noMin = debts.filter((d) => d.minPayment === null).map((d) => d.name);
  const start = parseISO(today);
  const freeDate = plan.feasible ? format(addMonths(start, plan.months), "MMMM yyyy") : null;
  const len = Math.max(plan.balances.length, baseline.balances.length);
  const step = Math.max(1, Math.ceil(len / 60));
  const chart = Array.from({ length: len }, (_, i) => i)
    .filter((i) => i % step === 0 || i === len - 1)
    .map((i) => ({ label: format(addMonths(start, i), "MMM yy"), plan: plan.balances[i] ?? 0, minimum: baseline.balances[i] ?? (baseline.feasible ? 0 : null) }));
  const monthsSooner = plan.feasible && baseline.feasible ? baseline.months - plan.months : null;
  const interestSaved = plan.feasible && baseline.feasible ? baseline.totalInterest - plan.totalInterest : null;
  const order = [...plan.debts].sort((a, b) => (a.payoffMonth ?? 9999) - (b.payoffMonth ?? 9999));

  return (
    <Card className="flex flex-col">
      <CardHeader className="border-b border-white/10 pb-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            Payoff planner <Badge tone="info">Projection</Badge>
          </CardTitle>
          <CardDescription>Choose a strategy and an extra monthly amount to see your debt-free date.</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="space-y-5 pt-5">
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Strategy">
          {(
            [
              { id: "avalanche", icon: Flame, title: "Avalanche", body: "Highest interest first — pays the least interest." },
              { id: "snowball", icon: Snowflake, title: "Snowball", body: "Smallest balance first — quick wins that keep you going." },
            ] as const
          ).map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={strategy === s.id}
              onClick={() => setStrategy(s.id)}
              className={cn(
                "rounded-xl border p-3 text-left transition-all focus-ring",
                strategy === s.id ? "border-azure/60 bg-brand-soft/70 shadow-glow" : "border-border/70 bg-card/40 hover:bg-accent/60",
              )}
            >
              <span className="flex items-center gap-2 text-sm font-semibold">
                <s.icon className={cn("h-4 w-4", s.id === "avalanche" ? "text-vermillion" : "text-azure")} /> {s.title}
              </span>
              <span className="mt-1 block text-xs text-muted-foreground">{s.body}</span>
            </button>
          ))}
        </div>

        <div>
          <label htmlFor="extra" className="text-[13px] font-medium">
            Extra per month on top of minimums ({f.baseCurrency})
          </label>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <Input id="extra" inputMode="decimal" className="w-32 num" value={extraRaw} onChange={(e) => setExtraRaw(e.target.value)} />
            {[0, 250, 500, 1000, 2000].map((v) => (
              <button key={v} type="button" onClick={() => setExtraRaw(String(v))} className={cn("rounded-full border px-2.5 py-1 text-xs transition-colors", extra === v * 100 ? "border-transparent bg-brand text-white" : "text-muted-foreground hover:bg-accent")}>
                {v === 0 ? "None" : `+${v.toLocaleString(f.locale)}`}
              </button>
            ))}
          </div>
        </div>

        {!plan.feasible ? (
          <p className="flex items-start gap-2 rounded-xl bg-warning-soft px-3 py-2.5 text-sm text-warning">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {plan.reason}
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            <Result label="Debt-free" value={freeDate ?? "—"} highlight />
            <Result label="Total interest" value={f.money(plan.totalInterest, undefined, { fractionDigits: 0 })} />
            <Result label="Vs minimums only" value={monthsSooner && monthsSooner > 0 ? `${monthsSooner} mo sooner` : "—"} sub={interestSaved && interestSaved > 0 ? `saves ${f.money(interestSaved, undefined, { fractionDigits: 0 })}` : undefined} />
          </div>
        )}

        {plan.feasible && (
          <div className="h-48">
            <div className="mb-1">
              <Legend items={[{ label: "Your plan", color: "var(--chart-income)" }, { label: "Minimums only", color: "var(--chart-expense)", dashed: true }]} />
            </div>
            <ResponsiveContainer width="100%" height="85%">
              <ComposedChart data={chart} margin={{ top: 6, right: 4, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="g-debt" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-income)" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="var(--chart-income)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} minTickGap={28} />
                <YAxis tickLine={false} axisLine={false} fontSize={11} width={52} tickFormatter={(v: number) => f.money(v, undefined, { compact: true, hideCurrency: true })} />
                <Tooltip content={<ChartTooltip format={(v) => f.money(v)} />} />
                <Area type="monotone" dataKey="plan" name="Your plan" stroke="var(--chart-income)" strokeWidth={2} fill="url(#g-debt)" dot={false} />
                <Line type="monotone" dataKey="minimum" name="Minimums only" stroke="var(--chart-expense)" strokeWidth={2} strokeDasharray="5 4" dot={false} connectNulls />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}

        {plan.feasible && (
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Payoff order</p>
            <ol className="space-y-1.5">
              {order.map((d, i) => (
                <li key={d.id} className="flex items-center gap-3 rounded-lg bg-foreground/[0.03] px-3 py-2 text-sm">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-[11px] font-semibold text-white dark:bg-white dark:text-ink">{i + 1}</span>
                  <span className="flex-1 truncate font-medium">{d.name}</span>
                  <span className="num text-xs text-muted-foreground">interest {f.money(d.interest, undefined, { fractionDigits: 0 })}</span>
                  <span className="num w-24 text-right text-xs font-medium">{d.payoffMonth ? format(addMonths(start, d.payoffMonth), "MMM yyyy") : "—"}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-azure" />
          <span>
            Assumes fixed interest charged monthly, every minimum paid on time and no new borrowing. Freed-up minimums roll into the next debt.
            {assumedZero.length > 0 && ` ${assumedZero.join(", ")}: no interest rate entered, so 0% is assumed.`}
            {noMin.length > 0 && ` ${noMin.join(", ")}: no minimum payment entered.`} Not financial advice.
          </span>
        </p>
      </CardContent>
    </Card>
  );
}

function Result({ label, value, sub, highlight }: { label: string; value: string; sub?: string; highlight?: boolean }) {
  return (
    <div className={cn("rounded-xl p-3", highlight ? "bg-ink text-white dark:bg-white/10" : "bg-foreground/[0.04]")}>
      <p className={cn("text-[11px]", highlight ? "text-white/60" : "text-muted-foreground")}>{label}</p>
      <p className="num mt-0.5 text-sm font-semibold">{value}</p>
      {sub && <p className="num text-[11px] text-azure">{sub}</p>}
    </div>
  );
}

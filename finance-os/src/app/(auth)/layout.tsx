import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { Logo } from "@/components/layout/logo";

export const dynamic = "force-dynamic";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getCurrentUser()) redirect("/");
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          <div className="glass rounded-2xl p-7 shadow-card-hover">{children}</div>
        </div>
        <p className="text-xs text-muted-foreground">Your data stays in your database. No bank credentials are ever stored.</p>
      </div>
      <div className="relative hidden overflow-hidden bg-ink lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(40rem_30rem_at_15%_10%,hsl(var(--azure)/0.35),transparent_60%),radial-gradient(36rem_28rem_at_95%_90%,hsl(var(--vermillion)/0.28),transparent_60%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(transparent_0,transparent_calc(100%-1px),rgba(255,255,255,0.04)_calc(100%-1px)),linear-gradient(90deg,transparent_0,transparent_calc(100%-1px),rgba(255,255,255,0.04)_calc(100%-1px))] bg-[size:48px_48px]" />
        <div className="relative flex h-full flex-col justify-center px-16 text-white">
          <p className="text-sm font-medium text-azure">Personal finance command center</p>
          <h2 className="mt-3 max-w-md text-4xl font-semibold leading-tight tracking-tight">
            See where every dirham goes — and <span className="text-gradient">where it should go next.</span>
          </h2>
          <ul className="mt-10 space-y-3 text-sm text-white/70">
            {[
              "Net worth, cash flow and savings rate at a glance",
              "Budgets that update the moment you record a transaction",
              "A debt payoff plan with your real balances and rates",
              "Insights calculated from your own data — never invented",
            ].map((t, i) => (
              <li key={t} className="flex items-center gap-3">
                <span className={`h-1.5 w-1.5 rounded-full ${i % 2 ? "bg-vermillion" : "bg-azure"}`} />
                {t}
              </li>
            ))}
          </ul>
          <div className="mt-12 grid max-w-md grid-cols-3 gap-3">
            {[
              ["Net worth", "+8.2%"],
              ["Savings rate", "31%"],
              ["Debt-free", "Mar 2028"],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl border border-white/10 bg-white/[0.06] p-3 backdrop-blur-xl">
                <p className="text-[11px] text-white/50">{k}</p>
                <p className="mt-1 text-sm font-semibold">{v}</p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-white/35">Illustration only — your figures come from your own data.</p>
        </div>
      </div>
    </div>
  );
}

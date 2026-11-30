import { ArrowLeftRight, ChartColumn, CreditCard, Landmark, LayoutDashboard, Lightbulb, PiggyBank, Repeat, Settings, Target, type LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  description: string;
}

export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Money",
    items: [
      { href: "/", label: "Overview", icon: LayoutDashboard, description: "Your finances at a glance" },
      { href: "/transactions", label: "Transactions", icon: ArrowLeftRight, description: "Every movement of money, searchable" },
      { href: "/accounts", label: "Accounts", icon: Landmark, description: "Balances across cash, banks and cards" },
      { href: "/debt", label: "Debt", icon: CreditCard, description: "What you owe and your plan to pay it off" },
    ],
  },
  {
    label: "Plan",
    items: [
      { href: "/budgets", label: "Budgets", icon: PiggyBank, description: "Monthly spending plans by category" },
      { href: "/recurring", label: "Recurring Payments", icon: Repeat, description: "Bills, subscriptions and what's due" },
      { href: "/goals", label: "Savings Goals", icon: Target, description: "Targets and how much to set aside" },
    ],
  },
  {
    label: "Understand",
    items: [
      { href: "/analytics", label: "Analytics & Reports", icon: ChartColumn, description: "Interactive charts over any period" },
      { href: "/insights", label: "Financial Insights", icon: Lightbulb, description: "Recommendations from your data" },
    ],
  },
];

export const SETTINGS_ITEM: NavItem = { href: "/settings", label: "Settings", icon: Settings, description: "Profile, preferences and data" };
export const NAV: NavItem[] = [...NAV_GROUPS.flatMap((g) => g.items), SETTINGS_ITEM];

function match(pathname: string): NavItem | undefined {
  if (pathname === "/") return NAV[0];
  return NAV.find((x) => x.href !== "/" && pathname.startsWith(x.href));
}

export function titleFor(pathname: string): string {
  if (pathname.startsWith("/transactions/import")) return "Import transactions";
  if (pathname.startsWith("/accounts/")) return "Account";
  return match(pathname)?.label ?? "Finance OS";
}

export function descriptionFor(pathname: string): string | undefined {
  if (pathname.startsWith("/transactions/import")) return "Bring in a bank statement in four steps";
  if (pathname.startsWith("/accounts/")) return "Balance history and activity";
  return match(pathname)?.description;
}

/** Pages where the global period filter applies. */
export function hasPeriodFilter(pathname: string) {
  return pathname === "/" || pathname.startsWith("/analytics");
}

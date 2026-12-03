"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { NAV_GROUPS, SETTINGS_ITEM, type NavItem } from "./nav";
import { Logo } from "./logo";
import { Tip } from "@/components/ui/menu";
import { cn } from "@/lib/utils";

export function Sidebar({ user, collapsed, onToggle }: { user: { fullName: string; email: string; avatarData: string | null; baseCurrency: string }; collapsed: boolean; onToggle: () => void }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  const item = (n: NavItem) => {
    const active = isActive(n.href);
    const link = (
      <Link
        key={n.href}
        href={n.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "group relative flex items-center gap-3 rounded-xl px-2.5 py-2 text-[13.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azure",
          active ? "bg-white/[0.09] text-white ring-1 ring-white/10" : "text-white/60 hover:bg-white/[0.05] hover:text-white",
          collapsed && "justify-center px-0",
        )}
      >
        {active && <span className="absolute -left-3 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-azure shadow-[0_0_12px_hsl(var(--azure))]" />}
        <n.icon className={cn("h-[18px] w-[18px] shrink-0", active ? "text-azure" : "text-white/45 group-hover:text-white/80")} />
        {!collapsed && <span className="truncate">{n.label}</span>}
      </Link>
    );
    return collapsed ? (
      <Tip key={n.href} content={n.label} side="right">
        {link}
      </Tip>
    ) : (
      link
    );
  };

  return (
    <aside
      className={cn(
        "glass-ink sticky top-0 hidden h-screen shrink-0 flex-col border-r border-white/[0.06] text-white transition-[width] duration-300 ease-out md:flex",
        collapsed ? "w-[72px]" : "w-[248px]",
      )}
    >
      <div className={cn("flex h-16 items-center", collapsed ? "justify-center" : "justify-between px-4")}>
        <Link href="/" className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azure" aria-label="Finance OS home">
          <Logo collapsed={collapsed} onDark />
        </Link>
        {!collapsed && (
          <button onClick={onToggle} className="rounded-md p-1.5 text-white/50 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azure" aria-label="Collapse sidebar">
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-2" aria-label="Main">
        {NAV_GROUPS.map((g) => (
          <div key={g.label} className="space-y-0.5">
            {!collapsed ? (
              <p className="px-2.5 pb-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-white/35">{g.label}</p>
            ) : (
              <div className="mx-auto mb-1 h-px w-6 bg-white/10" />
            )}
            {g.items.map(item)}
          </div>
        ))}
      </nav>
      <div className="space-y-1 border-t border-white/[0.06] p-3">
        {item(SETTINGS_ITEM)}
        {collapsed ? (
          <button onClick={onToggle} className="mx-auto flex rounded-md p-2 text-white/50 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azure" aria-label="Expand sidebar">
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        ) : (
          <Link href="/settings" className="flex items-center gap-3 rounded-xl p-1.5 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azure">
            <Avatar name={user.fullName || user.email} src={user.avatarData} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-white">{user.fullName || "Your profile"}</p>
              <p className="truncate text-xs text-white/45">Base currency · {user.baseCurrency}</p>
            </div>
          </Link>
        )}
      </div>
    </aside>
  );
}

export function Avatar({ name, src, size = 32 }: { name: string; src?: string | null; size?: number }) {
  const initials = name
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover ring-2 ring-white/10" style={{ width: size, height: size }} />
  ) : (
    <span className="inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-azure to-vermillion text-xs font-semibold text-white ring-2 ring-white/10" style={{ width: size, height: size }}>
      {initials || "·"}
    </span>
  );
}

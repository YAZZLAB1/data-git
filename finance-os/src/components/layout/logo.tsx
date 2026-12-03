export function Logo({ collapsed, onDark }: { collapsed?: boolean; onDark?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden className="shrink-0">
        <defs>
          <linearGradient id="fos-logo" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#0A84FF" />
            <stop offset="1" stopColor="#F4511E" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx="9" fill="#0E1726" />
        <rect x="0.5" y="0.5" width="31" height="31" rx="8.5" fill="none" stroke="white" strokeOpacity="0.12" />
        <path d="M8.5 21.5 14 16l3.5 3.5L23.5 12" fill="none" stroke="url(#fos-logo)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="23.5" cy="12" r="2.1" fill="#F4511E" />
      </svg>
      {!collapsed && (
        <span className={`text-[15px] font-semibold tracking-tight ${onDark ? "text-white" : ""}`}>
          Finance<span className={onDark ? "font-medium text-white/50" : "font-medium text-muted-foreground"}> OS</span>
        </span>
      )}
    </div>
  );
}

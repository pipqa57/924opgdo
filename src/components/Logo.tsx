import { cn } from "@/lib/format";

export function Logo({
  size = 36,
  withText = true,
  className,
}: {
  size?: number;
  withText?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
          <defs>
            <linearGradient id="logo-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="rgb(var(--brand-hover-rgb))" />
              <stop offset="0.45" stopColor="var(--brand)" />
              <stop offset="1" stopColor="rgb(var(--brand-press-rgb))" />
            </linearGradient>
            <linearGradient id="logo-g2" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--money)" />
              <stop offset="1" stopColor="rgb(var(--money-rgb) / 0.6)" />
            </linearGradient>
          </defs>
          <rect
            width="64"
            height="64"
            rx="17"
            fill="var(--bg-base)"
            stroke="var(--line-strong)"
          />
          <path
            d="M32 9 L46 29 H38 L51 55 H13 L26 29 H18 Z"
            fill="url(#logo-g)"
          />
          <circle cx="32" cy="37" r="4.4" fill="url(#logo-g2)" />
        </svg>
        <div
          className="pointer-events-none absolute inset-0 rounded-[17px] opacity-60 blur-xl"
          style={{
            background:
              "radial-gradient(circle, rgba(var(--brand-rgb),0.55), transparent 70%)",
          }}
        />
      </div>
      {withText && (
        <div className="leading-none">
          <div className="font-display text-h3 font-extrabold tracking-[0.16em] text-text-1">
            LUMEN
          </div>
          <div className="mt-1 text-caption sm:text-caption font-semibold uppercase tracking-[0.28em] text-text-3">
            Virtual Casino
          </div>
        </div>
      )}
    </div>
  );
}

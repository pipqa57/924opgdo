import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X, Minus, Plus, Coins } from "lucide-react";
import { cn, formatCoins } from "@/lib/format";
import { sfx } from "@/lib/sound";

/* ---------------- Buttons / minimal labels ---------------- */

export function IconButton({
  children,
  label,
  onClick,
  className,
  active,
}: {
  children: ReactNode;
  label: string;
  onClick?: () => void;
  className?: string;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => {
        sfx.click();
        onClick?.();
      }}
      className={cn(
        "grid h-10 w-10 place-items-center rounded-xl border border-white/12 bg-[#232738] text-[#D6DDF0]/85 transition-all hover:border-[rgba(var(--accent-rgb),0.55)] hover:text-white active:scale-95",
        active &&
          "border-accent bg-accent/15 text-accent shadow-[0_0_16px_-4px_rgba(var(--accent-rgb),0.55)]",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Chip({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: "neutral" | "jade" | "gold" | "orchid" | "ruby" | "sky";
  className?: string;
}) {
  const tones = {
    neutral:
      "border-white/12 bg-white/[0.04] text-[#D6DDF0]/85",
    jade: "border-jade-400/30 bg-jade-400/12 text-jade-300",
    gold: "border-gold-400/35 bg-gold-400/12 text-gold-300",
    orchid: "border-orchid-400/30 bg-orchid-400/12 text-orchid-300",
    ruby: "border-ruby-400/35 bg-ruby-500/12 text-ruby-400",
    sky: "border-sky-400/30 bg-sky-400/12 text-sky-300",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border px-2 py-0.5 font-mono text-[10.5px] font-bold uppercase tracking-wider",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/* ---------------- Card shell ---------------- */

export function Panel({
  children,
  className,
  title,
  action,
  icon,
  padded = true,
}: {
  children?: ReactNode;
  className?: string;
  title?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
  padded?: boolean;
}) {
  return (
    <section className={cn("surface overflow-hidden", className)}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-3.5 sm:px-5">
          <h3 className="flex items-center gap-2 font-display text-[13px] font-bold uppercase tracking-[0.08em] text-[#F5F7FC]">
            {icon}
            {title}
          </h3>
          {action}
        </header>
      )}
      <div className={cn(padded && "p-4 sm:p-5")}>{children}</div>
    </section>
  );
}

/* ---------------- Modal ---------------- */

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = "max-w-lg",
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  maxWidth?: string;
  footer?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    const prevPadding = document.body.style.paddingRight;
    const sbw = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (sbw > 0) document.body.style.paddingRight = `${sbw}px`;
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      document.body.style.paddingRight = prevPadding;
    };
  }, [open, onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[120] flex items-end justify-center sm:items-center sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-modal="true"
            className={cn(
              "relative z-10 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-white/15 bg-[#1B1E2B] shadow-[0_28px_70px_rgba(0,0,0,0.85)] sm:max-h-[88vh] sm:rounded-2xl",
              maxWidth,
            )}
            style={{ paddingBottom: "var(--safe-bottom)" }}
          >
            <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-white/20 sm:hidden" />

            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-white/[0.08] px-4 py-3.5 sm:px-5 sm:py-4">
              <div>
                <h2 className="font-display text-lg font-extrabold tracking-tight text-white">
                  {title}
                </h2>
                {subtitle && (
                  <p className="mt-0.5 text-[12.5px] text-[#8F96B2]">
                    {subtitle}
                  </p>
                )}
              </div>
              <IconButton
                label="Закрыть"
                onClick={onClose}
                className="h-9 w-9 shrink-0"
              >
                <X size={16} />
              </IconButton>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
              {children}
            </div>
            {footer && (
              <div className="shrink-0 border-t border-white/[0.08] bg-[#161925] px-4 py-3 sm:px-5 sm:py-4">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/* ---------------- Number stepper input ---------------- */

export function AmountInput({
  value,
  onChange,
  min = 1,
  step = 1,
  suffix = "монет",
  disabled,
  max,
  className,
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  step?: number;
  suffix?: string;
  disabled?: boolean;
  max?: number;
  className?: string;
}) {
  const [text, setText] = useState(String(value));
  const focused = useRef(false);

  useEffect(() => {
    if (!focused.current) setText(String(value));
  }, [value]);

  const commit = (raw: string) => {
    const parsed = Number(raw.replace(/\s/g, "").replace(",", "."));
    if (!Number.isFinite(parsed)) {
      setText(String(value));
      return;
    }
    let next = Math.max(min, parsed);
    if (max !== undefined) next = Math.min(max, next);
    onChange(next);
    setText(String(next));
  };

  return (
    <div
      className={cn(
        "flex items-center gap-1 rounded-xl border border-[rgba(186,206,255,0.18)] bg-[#080B14] px-1.5 transition-all focus-within:border-accent focus-within:shadow-[0_0_0_3px_rgba(var(--accent-rgb),0.14)]",
        disabled && "opacity-50",
        className,
      )}
    >
      <button
        type="button"
        disabled={disabled}
        aria-label="Уменьшить"
        onClick={() => {
          const next = Math.max(min, Math.round((value - step) * 100) / 100);
          onChange(next);
          setText(String(next));
          sfx.click();
        }}
        className="grid h-9 w-8 place-items-center rounded-lg text-[#B6C3E6]/70 hover:bg-white/[0.08] hover:text-white disabled:opacity-30"
      >
        <Minus size={14} />
      </button>
      <div className="relative flex-1">
        <input
          inputMode="decimal"
          disabled={disabled}
          value={text}
          onFocus={() => (focused.current = true)}
          onBlur={(e) => {
            focused.current = false;
            commit(e.target.value);
          }}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          }}
          className="num w-full bg-transparent py-2.5 text-center font-mono text-[15px] font-bold text-white outline-none"
        />
        <span className="pointer-events-none absolute -bottom-0.5 left-1/2 -translate-x-1/2 font-mono text-[10px] sm:text-[9px] uppercase tracking-wider text-[#9EB0DB]/55">
          {suffix}
        </span>
      </div>
      <button
        type="button"
        disabled={disabled}
        aria-label="Увеличить"
        onClick={() => {
          let next = Math.round((value + step) * 100) / 100;
          if (max !== undefined) next = Math.min(max, next);
          onChange(next);
          setText(String(next));
          sfx.click();
        }}
        className="grid h-9 w-8 place-items-center rounded-lg text-[#B6C3E6]/70 hover:bg-white/[0.08] hover:text-white disabled:opacity-30"
      >
        <Plus size={14} />
      </button>
    </div>
  );
}

/* ---------------- Toggle ---------------- */

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => {
        sfx.click();
        onChange(!checked);
      }}
      className={cn(
        "relative h-7 w-12 shrink-0 rounded-full border transition-all duration-150",
        checked
          ? "border-accent bg-accent shadow-[0_0_14px_-2px_rgba(var(--accent-rgb),0.6)]"
          : "border-[rgba(186,206,255,0.22)] bg-[#090C16]",
      )}
    >
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 520, damping: 34 }}
        className={cn(
          "absolute top-0.5 h-5 w-5 rounded-full shadow-sm",
          checked ? "left-[24px] bg-[#04170E]" : "left-0.5 bg-[#D6E0FA]/80",
        )}
      />
    </button>
  );
}

/* ---------------- Tabs ---------------- */

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  size = "md",
  className,
}: {
  options: { value: T; label: ReactNode }[];
  value: T;
  onChange: (v: T) => void;
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "scrollbar-none inline-flex max-w-full shrink-0 gap-1 overflow-x-auto rounded-xl border border-[rgba(186,206,255,0.14)] bg-[#080B14] p-1",
        className,
      )}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => {
              sfx.click();
              onChange(o.value);
            }}
            className={cn(
              "relative shrink-0 whitespace-nowrap rounded-lg font-bold transition-all",
              size === "sm"
                ? "h-9 px-3 text-[11.5px]"
                : "h-9 px-4 text-[12.5px]",
              active
                ? "bg-accent text-[#04170E] shadow-[0_4px_14px_-4px_rgba(var(--accent-rgb),0.65)]"
                : "text-[#B6C3E6]/70 hover:bg-white/[0.04] hover:text-white",
            )}
          >
            <span className="relative z-10">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ---------------- Stat tiles ---------------- */

export function StatTile({
  label,
  value,
  hint,
  icon,
  tone = "neutral",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  tone?: "neutral" | "jade" | "gold" | "ruby" | "orchid";
}) {
  const tones = {
    neutral: "text-white",
    jade: "text-jade-300",
    gold: "text-gold-300",
    ruby: "text-ruby-400",
    orchid: "text-orchid-300",
  };
  return (
    <div className="surface px-4 py-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#9EB0DB]">
          {label}
        </span>
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-white/[0.05] text-[#D6E0FA]/70">
          {icon}
        </span>
      </div>
      <div
        className={cn(
          "num font-display text-xl font-extrabold tracking-tight sm:text-2xl",
          tones[tone],
        )}
      >
        {value}
      </div>
      {hint && (
        <div className="mt-1 font-mono text-[10.5px] text-[#9EB0DB]/70">
          {hint}
        </div>
      )}
    </div>
  );
}

/* ---------------- Balance display ---------------- */

export function AnimatedCoins({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const [shown, setShown] = useState(value);
  const currentRef = useRef(value);

  useEffect(() => {
    if (import.meta.env.MODE === "test") {
      currentRef.current = value;
      setShown(value);
      return;
    }
    const start = currentRef.current;
    const diff = value - start;
    if (Math.abs(diff) < 0.01) {
      currentRef.current = value;
      setShown(value);
      return;
    }
    const t0 = performance.now();
    const dur = 360;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      const val = start + diff * eased;
      currentRef.current = val;
      setShown(val);
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        currentRef.current = value;
        setShown(value);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return <span className={cn("num", className)}>{formatCoins(shown)}</span>;
}

export function CoinAmount({
  value,
  className,
  showIcon = true,
  sign,
  animated = false,
}: {
  value: number;
  className?: string;
  showIcon?: boolean;
  sign?: "+" | "-";
  animated?: boolean;
}) {
  return (
    <span className={cn("num inline-flex items-center gap-1.5", className)}>
      {showIcon && (
        <span className="grid h-4 w-4 place-items-center rounded-md bg-accent font-mono text-[10px] font-black text-[#04170E]">
          L
        </span>
      )}
      {sign}
      {animated ? <AnimatedCoins value={value} /> : formatCoins(value)}
    </span>
  );
}

/* ---------------- Empty state ---------------- */

export function EmptyState({
  icon,
  title,
  hint,
  action,
}: {
  icon: ReactNode;
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-4 py-12 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-2xl border border-[rgba(186,206,255,0.18)] bg-[#141A2B] text-[#9EB0DB]">
        {icon}
      </div>
      <div>
        <p className="font-display text-base font-bold text-white">{title}</p>
        {hint && (
          <p className="mt-1 max-w-xs text-xs text-[#9EB0DB]">{hint}</p>
        )}
      </div>
      {action}
    </div>
  );
}

/* ---------------- Quick stake selector ---------------- */

export const QUICK_STAKES = [
  { label: "½", factor: 0.5 },
  { label: "2×", factor: 2 },
  { label: "Мин", factor: 0 },
  { label: "Макс", factor: -1 },
];

export function useStakePresets(balance: number, min: number, max: number) {
  return {
    half: (stake: number) => Math.max(min, Math.floor(stake / 2)),
    double: (stake: number) => Math.min(max, stake * 2),
    min,
    max: Math.max(min, Math.min(max, Math.floor(balance))),
  };
}

export function CoinIcon({ size = 16 }: { size?: number }) {
  return <Coins size={size} />;
}

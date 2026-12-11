import { cn, formatCoins } from "@/lib/format";

/**
 * Единственное место форматирования сумм. Знак и цвет зависят от тона:
 * win — плюс зелёным, loss — минус красным, neutral — текст-1.
 */
export function Money({
  value,
  tone = "neutral",
  signed = false,
  compact = false,
  decimals,
  className,
  suffix,
}: {
  value: number;
  tone?: "neutral" | "win" | "loss" | "money" | "text-2";
  signed?: boolean;
  compact?: boolean;
  decimals?: number;
  className?: string;
  suffix?: string;
}) {
  const safe = Number.isFinite(value) ? value : 0;
  const sign = signed && safe > 0 ? "+" : signed && safe < 0 ? "−" : "";
  const text = formatCoins(Math.abs(safe), { compact, decimals });
  const toneClass =
    tone === "win"
      ? "text-win"
      : tone === "loss"
        ? "text-loss"
        : tone === "money"
          ? "text-money"
          : tone === "text-2"
            ? "text-text-2"
            : "text-text-1";
  return (
    <span className={cn("money", toneClass, className)}>
      {sign}
      {text}
      {suffix ? <span className="ml-1 text-text-3">{suffix}</span> : null}
    </span>
  );
}

/** Монета: один визуальный знак валюты на весь интерфейс. */
export function CoinIcon({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-grid shrink-0 place-items-center rounded-full bg-money/18 text-money ring-1 ring-money/35",
        className,
      )}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 12 12" width={size * 0.62} height={size * 0.62}>
        <circle cx="6" cy="6" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d="M6 3.6v4.8M4.4 4.9h2.3a1.1 1.1 0 0 1 0 2.2H4.4" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    </span>
  );
}

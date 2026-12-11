import { useMemo, type ReactNode } from "react";
import { useStore } from "@/store/store";
import { AmountInput } from "@/components/ui";
import { cn, formatCoins } from "@/lib/format";
import { sfx } from "@/lib/sound";
import type { GameMeta } from "@/types";
import { ChevronDown } from "lucide-react";

interface BetPanelProps {
  game: GameMeta;
  stake: number;
  onStake: (v: number) => void;
  disabled?: boolean;
  children?: ReactNode;
  footer?: ReactNode;
  title?: string;
}

/**
 * Границы ставки берутся из стора (единая нормализация), поэтому BetPanel,
 * игры и startBet всегда согласованы между собой.
 */
export function useStakeBounds(game: GameMeta) {
  const balance = useStore((s) => s.balance);
  return useMemo(() => {
    const min = game.minBet;
    const tableMax = game.maxBet;
    const max = Math.min(
      tableMax,
      Math.max(min, Math.floor(Number.isFinite(balance) ? balance : 0)),
    );
    return { min, max };
  }, [game.minBet, game.maxBet, balance]);
}

export function BetPanel({
  game,
  stake,
  onStake,
  disabled,
  children,
  footer,
  title = "Ставка",
}: BetPanelProps) {
  const balance = useStore((s) => s.balance);
  const { min, max } = useStakeBounds(game);
  // округление до целых монет и защита от NaN — единая точка для всех панелей
  const clamp = (v: number) => {
    const raw = Number(v);
    if (!Number.isFinite(raw)) return min;
    return Math.max(min, Math.min(max, Math.round(raw)));
  };

  return (
    <div className="surface p-3 sm:p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="label mb-0">{title}</span>
        <span className="num truncate text-body-sm font-semibold text-text-3">
          {formatCoins(balance)} L
        </span>
      </div>
      <AmountInput
        value={stake}
        onChange={(v) => onStake(clamp(v))}
        min={min}
        step={game.minBet}
        suffix="монет"
      />
      <div className="mt-2 grid grid-cols-4 gap-1.5 sm:gap-2" data-mobile-action>
        <button
          type="button"
          className="btn-quiet tap py-2 text-body-sm font-bold sm:py-1.5 sm:text-caption"
          onClick={() => {
            onStake(clamp(stake / 2));
            sfx.click();
          }}
        >
          ½
        </button>
        <button
          type="button"
          className="btn-quiet tap py-2 text-body-sm font-bold sm:py-1.5 sm:text-caption"
          onClick={() => {
            onStake(clamp(stake * 2));
            sfx.click();
          }}
        >
          2×
        </button>
        <button
          type="button"
          className="btn-quiet tap py-2 text-body-sm font-bold sm:py-1.5 sm:text-caption"
          onClick={() => {
            onStake(min);
            sfx.click();
          }}
        >
          Мин
        </button>
        <button
          type="button"
          className="btn-quiet tap py-2 text-body-sm font-bold sm:py-1.5 sm:text-caption"
          onClick={() => {
            onStake(clamp(balance));
            sfx.click();
          }}
        >
          Макс
        </button>
      </div>

      {children && (
        <div className="mt-3 space-y-3 border-t border-line-strong pt-3">
          {children}
        </div>
      )}
      {footer && <div className="mt-3">{footer}</div>}
      {disabled && (
        <p className="mt-2 text-caption text-loss/80">
          Недостаточно монет для этой ставки
        </p>
      )}
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
  right,
}: {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="label mb-0">{label}</span>
        {right}
      </div>
      {children}
      {hint && (
        <p className="mt-1 text-caption leading-snug text-text-3">{hint}</p>
      )}
    </div>
  );
}

export function OptionRow<T extends string | number>({
  options,
  value,
  onChange,
  disabled,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  disabled?: boolean;
}) {
  return (
    <div
      className="grid gap-1.5"
      style={{
        gridTemplateColumns: `repeat(${options.length}, minmax(0,1fr))`,
      }}
    >
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          disabled={disabled}
          onClick={() => {
            sfx.click();
            onChange(o.value);
          }}
          className={cn(
            "rounded-lg border py-1.5 text-body-sm font-semibold transition-all disabled:opacity-40",
            value === o.value
              ? "border-brand/45 bg-brand/12 text-brand"
              : "border-line-strong bg-overlay text-text-2 hover:border-line-strong hover:text-text-1",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ResultBadge({
  won,
  multiplier,
  payout,
  extra,
}: {
  won: boolean | null;
  multiplier?: number;
  payout?: number;
  extra?: string;
}) {
  if (won === null) return null;
  return (
    <div
      className={cn(
        "flex items-center justify-between rounded-xl border px-3 py-2.5",
        won
          ? "border-win/30 bg-win/10"
          : "border-loss/25 bg-loss/[0.07]",
      )}
    >
      <div>
        <p
          className={cn(
            "text-body font-bold",
            won ? "text-win" : "text-loss",
          )}
        >
          {extra ?? (won ? "Победа" : "Поражение")}
        </p>
        {multiplier !== undefined && (
          <p className="num text-caption text-text-3">
            Множитель ×{multiplier.toFixed(2)}
          </p>
        )}
      </div>
      {payout !== undefined && (
        <span
          className={cn(
            "num font-display text-lg font-bold",
            won ? "text-win" : "text-text-3",
          )}
        >
          {won ? "+" : ""}
          {formatCoins(payout)}
        </span>
      )}
    </div>
  );
}

export function CollapseSection({
  title,
  open,
  onToggle,
  children,
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div className="surface overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between px-4 py-3 text-body-sm font-bold uppercase tracking-[0.12em] text-text-2 hover:text-text-2"
      >
        {title}
        <ChevronDown
          size={15}
          className={cn("transition-transform", open && "rotate-180")}
        />
      </button>
      {open && (
        <div className="border-t border-line-strong p-4">{children}</div>
      )}
    </div>
  );
}

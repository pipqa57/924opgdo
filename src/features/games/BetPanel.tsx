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

export function useStakeBounds(game: GameMeta) {
  const balance = useStore((s) => s.balance);
  return useMemo(
    () => ({
      min: game.minBet,
      max: Math.max(game.minBet, Math.min(game.maxBet, Math.floor(balance))),
    }),
    [game.minBet, game.maxBet, balance],
  );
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
  const clamp = (v: number) => Math.max(min, Math.min(max, Math.round(v)));

  return (
    <div className="surface p-3.5 sm:p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="label mb-0">{title}</span>
        <span className="num truncate text-[11.5px] font-semibold text-gold-300/80">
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
      <div
        className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4 sm:gap-2"
        data-mobile-action
      >
        <button
          type="button"
          className="btn-soft tap py-2 text-[12.5px] font-bold sm:py-1.5 sm:text-[11px]"
          onClick={() => {
            onStake(clamp(stake / 2));
            sfx.click();
          }}
        >
          ½
        </button>
        <button
          type="button"
          className="btn-soft tap py-2 text-[12.5px] font-bold sm:py-1.5 sm:text-[11px]"
          onClick={() => {
            onStake(clamp(stake * 2));
            sfx.click();
          }}
        >
          2×
        </button>
        <button
          type="button"
          className="btn-soft tap py-2 text-[12.5px] font-bold sm:py-1.5 sm:text-[11px]"
          onClick={() => {
            onStake(min);
            sfx.click();
          }}
        >
          Мин
        </button>
        <button
          type="button"
          className="btn-soft tap py-2 text-[12.5px] font-bold sm:py-1.5 sm:text-[11px]"
          onClick={() => {
            onStake(clamp(balance));
            sfx.click();
          }}
        >
          Макс
        </button>
      </div>

      {children && (
        <div className="mt-3 space-y-3 border-t border-gold-400/15 pt-3">
          {children}
        </div>
      )}
      {footer && <div className="mt-3.5">{footer}</div>}
      {disabled && (
        <p className="mt-2 text-[11px] text-ruby-400/85">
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
        <p className="mt-1 text-[10.5px] leading-snug text-white/35">{hint}</p>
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
            "tap h-9 rounded-lg border text-[12px] font-semibold transition-all disabled:opacity-40",
            value === o.value
              ? "border-gold-400/60 bg-gold-400/15 text-gold-200"
              : "border-white/[0.08] bg-white/[0.03] text-white/55 hover:border-gold-400/30 hover:text-gold-100",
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
        "flex items-center justify-between rounded-xl border px-3.5 py-2.5",
        won
          ? "border-jade-400/35 bg-jade-500/10"
          : "border-ruby-400/30 bg-ruby-500/[0.08]",
      )}
    >
      <div>
        <p
          className={cn(
            "text-[13px] font-bold",
            won ? "text-jade-300" : "text-ruby-400",
          )}
        >
          {extra ?? (won ? "Победа" : "Поражение")}
        </p>
        {multiplier !== undefined && (
          <p className="num text-[11px] text-white/45">
            Множитель ×{multiplier.toFixed(2)}
          </p>
        )}
      </div>
      {payout !== undefined && (
        <span
          className={cn(
            "num font-display text-lg font-bold",
            won ? "text-jade-300" : "text-white/45",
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
        className="tap flex w-full items-center justify-between px-4 py-3 text-[12px] font-bold uppercase tracking-[0.14em] text-gold-200/75 hover:text-gold-100"
      >
        {title}
        <ChevronDown
          size={15}
          className={cn("transition-transform", open && "rotate-180")}
        />
      </button>
      {open && (
        <div className="border-t border-gold-400/15 p-4">{children}</div>
      )}
    </div>
  );
}

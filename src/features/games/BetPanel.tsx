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
    <div className="surface p-4 sm:p-5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="label mb-0">{title}</span>
        <span
          className="num truncate font-mono text-[11.5px] font-bold"
          style={{ color: "var(--accent)" }}
        >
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
          className="btn-soft tap py-2 text-[12.5px] font-semibold sm:py-1.5 sm:text-[11.5px]"
          onClick={() => {
            onStake(clamp(stake / 2));
            sfx.click();
          }}
        >
          ½
        </button>
        <button
          type="button"
          className="btn-soft tap py-2 text-[12.5px] font-semibold sm:py-1.5 sm:text-[11.5px]"
          onClick={() => {
            onStake(clamp(stake * 2));
            sfx.click();
          }}
        >
          2×
        </button>
        <button
          type="button"
          className="btn-soft tap py-2 text-[12.5px] font-semibold sm:py-1.5 sm:text-[11.5px]"
          onClick={() => {
            onStake(min);
            sfx.click();
          }}
        >
          Мин
        </button>
        <button
          type="button"
          className="btn-soft tap py-2 text-[12.5px] font-semibold sm:py-1.5 sm:text-[11.5px]"
          onClick={() => {
            onStake(clamp(balance));
            sfx.click();
          }}
        >
          Макс
        </button>
      </div>

      {children && (
        <div className="mt-3.5 space-y-3 border-t border-[#F1F5FF]/10 pt-3.5">
          {children}
        </div>
      )}
      {footer && <div className="mt-4">{footer}</div>}
      {disabled && stake > balance && (
        <p className="mt-2 text-[11px] font-medium text-ruby-400">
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
        <p className="mt-1 text-[10.5px] leading-snug text-[#F1F5FF]/45">
          {hint}
        </p>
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
      {options.map((o) => {
        const active = value === o.value;
        return (
          <button
            key={String(o.value)}
            type="button"
            disabled={disabled}
            onClick={() => {
              sfx.click();
              onChange(o.value);
            }}
            className={cn(
              "tap h-9 rounded-xl border text-[12px] font-semibold transition-all disabled:opacity-40",
              active
                ? "text-[#F1F5FF]"
                : "border-[#F1F5FF]/12 bg-[#141B2D] text-[#F1F5FF]/60 hover:border-[#F1F5FF]/28 hover:text-white",
            )}
            style={
              active
                ? {
                    borderColor: "var(--accent)",
                    backgroundColor: "rgba(var(--accent-rgb), 0.16)",
                  }
                : {}
            }
          >
            {o.label}
          </button>
        );
      })}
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
          ? "border-[#10E88A]/45 bg-[#10E88A]/12"
          : "border-ruby-400/40 bg-ruby-500/10",
      )}
    >
      <div>
        <p
          className={cn(
            "text-[13px] font-bold",
            won ? "text-[#10E88A]" : "text-ruby-400",
          )}
        >
          {extra ?? (won ? "Победа" : "Поражение")}
        </p>
        {multiplier !== undefined && (
          <p className="num font-mono text-[11px] text-[#F1F5FF]/60">
            Множитель ×{multiplier.toFixed(2)}
          </p>
        )}
      </div>
      {payout !== undefined && (
        <span
          className={cn(
            "num font-display text-lg font-bold",
            won ? "text-[#10E88A]" : "text-[#F1F5FF]/50",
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
        className="tap flex w-full items-center justify-between px-4 py-3 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F1F5FF]/75 hover:text-white"
      >
        {title}
        <ChevronDown
          size={15}
          className={cn("transition-transform", open && "rotate-180")}
        />
      </button>
      {open && (
        <div className="border-t border-[#F1F5FF]/10 p-4">{children}</div>
      )}
    </div>
  );
}

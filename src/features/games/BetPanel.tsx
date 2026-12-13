import { useMemo, type ReactNode } from "react";
import { useStore } from "@/store/store";
import { AmountInput } from "@/components/ui";
import { cn, formatCoins } from "@/lib/format";
import { sfx } from "@/lib/sound";
import { Link } from "react-router-dom";
import type { GameMeta } from "@/types";
import { ChevronDown, Gift, Wallet } from "lucide-react";

interface BetPanelProps {
  game: GameMeta;
  stake: number;
  onStake: (v: number) => void;
  disabled?: boolean;
  locked?: boolean;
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
  locked = false,
  children,
  footer,
  title = "Ставка",
}: BetPanelProps) {
  const balance = useStore((s) => s.balance);
  const { min, max } = useStakeBounds(game);
  const clamp = (v: number) => Math.max(min, Math.min(max, Math.round(v)));

  return (
    <div className="surface p-3 sm:p-5">
      <div className="flex flex-col lg:block">
        {/* На мобильном главная кнопка действия (Играть/Забрать/Крутить) идёт первой, сразу под полем */}
        {footer && (
          <div className="order-1 mb-2.5 lg:order-none lg:mb-0 lg:mt-4">
            {footer}
          </div>
        )}

        <div className="order-2 lg:order-none">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="label mb-0">{title}</span>
            <span className="num truncate font-mono text-[11.5px] font-bold text-[#FFA200]">
              {formatCoins(balance)} L
            </span>
          </div>
          <AmountInput
            value={stake}
            onChange={(v) => onStake(clamp(v))}
            min={min}
            step={game.minBet}
            suffix="монет"
            disabled={locked}
          />
          <div
            className="mt-1.5 grid grid-cols-2 gap-1.5 sm:mt-2 sm:grid-cols-4 sm:gap-2"
            data-mobile-action
          >
            <button
              type="button"
              disabled={locked}
              className="btn-soft tap py-1.5 text-[12px] font-semibold sm:py-1.5 sm:text-[11.5px]"
              onClick={() => {
                onStake(clamp(stake / 2));
                sfx.click();
              }}
            >
              ½
            </button>
            <button
              type="button"
              disabled={locked}
              className="btn-soft tap py-1.5 text-[12px] font-semibold sm:py-1.5 sm:text-[11.5px]"
              onClick={() => {
                onStake(clamp(stake * 2));
                sfx.click();
              }}
            >
              2×
            </button>
            <button
              type="button"
              disabled={locked}
              className="btn-soft tap py-1.5 text-[12px] font-semibold sm:py-1.5 sm:text-[11.5px]"
              onClick={() => {
                onStake(min);
                sfx.click();
              }}
            >
              Мин
            </button>
            <button
              type="button"
              disabled={locked}
              className="btn-soft tap py-1.5 text-[12px] font-semibold sm:py-1.5 sm:text-[11.5px]"
              onClick={() => {
                onStake(clamp(balance));
                sfx.click();
              }}
            >
              Макс
            </button>
          </div>
          {!locked && stake > balance && (
            <div className="mt-2.5 rounded-xl border border-ruby-400/35 bg-ruby-500/10 p-2.5">
              <p className="text-[11.5px] font-semibold text-ruby-400">
                Недостаточно монет для этой ставки
              </p>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <Link
                  to="/wallet"
                  className="btn-primary tap h-9 text-[11.5px]"
                >
                  <Wallet size={13} /> Пополнить
                </Link>
                <Link
                  to="/bonuses"
                  className="btn-ghost tap h-9 text-[11.5px]"
                >
                  <Gift size={13} className="text-[#FFA200]" /> Бонусы
                </Link>
              </div>
            </div>
          )}
          {disabled && !locked && stake <= balance && null}
        </div>

        {children && (
          <div className="order-3 mt-3 space-y-2.5 border-t border-white/[0.08] pt-3 lg:order-none lg:mt-3.5 lg:space-y-3 lg:pt-3.5">
            {children}
          </div>
        )}
      </div>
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
        <p className="mt-1 text-[10.5px] leading-snug text-[#8F96B2]">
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
              "tap h-9 rounded-xl border text-[12px] font-bold transition-all disabled:opacity-40",
              active
                ? "border-[#FFA200] bg-[#FFA200] text-[#140D02] shadow-[0_4px_12px_-4px_rgba(255,162,0,0.65)]"
                : "border-white/10 bg-[#232738] text-[#C5CCE2] hover:border-white/25 hover:text-white",
            )}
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
          ? "border-[#10D981]/45 bg-[#10D981]/12"
          : "border-ruby-400/40 bg-ruby-500/10",
      )}
    >
      <div>
        <p
          className={cn(
            "text-[13px] font-bold",
            won ? "text-[#10D981]" : "text-ruby-400",
          )}
        >
          {extra ?? (won ? "Победа" : "Поражение")}
        </p>
        {multiplier !== undefined && (
          <p className="num font-mono text-[11px] text-[#8F96B2]">
            Множитель ×{multiplier.toFixed(2)}
          </p>
        )}
      </div>
      {payout !== undefined && (
        <span
          className={cn(
            "num font-display text-lg font-extrabold",
            won ? "text-[#10D981]" : "text-[#8F96B2]",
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
        className="tap flex w-full items-center justify-between px-4 py-3 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C5CCE2] hover:text-white"
      >
        {title}
        <ChevronDown
          size={15}
          className={cn("transition-transform", open && "rotate-180")}
        />
      </button>
      {open && (
        <div className="border-t border-white/[0.08] p-4">{children}</div>
      )}
    </div>
  );
}

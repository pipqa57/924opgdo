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
 * «Липкая» панель действия для игрового экрана на телефоне.
 * Основная кнопка всегда в зоне большого пальца и не требует прокрутки,
 * но не перекрывает field ставки: он находится непосредственно над ней.
 */
export function StickyAction({
  children,
  hint,
}: {
  children: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-[60] lg:hidden"
      style={{ bottom: "calc(var(--tabbar-total) + 8px)" }}
    >
      <div className="pointer-events-auto mx-auto max-w-lg px-3">
        <div className="rounded-xl border border-white/[0.1] bg-[#0b0e15]/95 p-2 shadow-[0_-10px_40px_-12px_rgba(0,0,0,0.95)] backdrop-blur-xl">
          {hint}
          {children}
        </div>
      </div>
    </div>
  );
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

  const presets = [
    { label: "½", aria: "Половина ставки", action: () => onStake(clamp(stake / 2)) },
    { label: "2×", aria: "Удвоить ставку", action: () => onStake(clamp(stake * 2)) },
    { label: "Мин", aria: "Минимальная ставка", action: () => onStake(min) },
    { label: "Макс", aria: "Максимальная ставка", action: () => onStake(clamp(balance)) },
  ];

  return (
    <div className="surface edge-light p-3 sm:p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="label mb-0">{title}</span>
        <span className="chip num gap-1 py-0.5 text-[10.5px]">
          <span className="h-1.5 w-1.5 rounded-full bg-gold-400" />
          {formatCoins(balance)}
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
        {presets.map((p) => (
          <button
            key={p.label}
            type="button"
            aria-label={p.aria}
            className="tap rounded-md border border-white/[0.06] bg-white/[0.055] py-2 text-[12.5px] font-bold text-white/75 transition-all active:scale-[0.97] active:bg-white/[0.1] hover:border-white/[0.12] hover:text-white sm:py-1.5 sm:text-[11px]"
            onClick={() => {
              p.action();
              sfx.click();
            }}
          >
            {p.label}
          </button>
        ))}
      </div>

      {children && (
        <div className="mt-3 space-y-3 border-t border-white/[0.06] pt-3">
          {children}
        </div>
      )}
      {footer && <div className="mt-3">{footer}</div>}
      {disabled && (
        <p className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-ruby-400/85">
          <span className="h-1.5 w-1.5 rounded-full bg-ruby-400" />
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
        <p className="mt-1.5 text-[10.5px] leading-snug text-white/30">{hint}</p>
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
            "tap rounded-md border py-2 text-[12.5px] font-semibold transition-all active:scale-[0.98] disabled:opacity-40 sm:py-1.5 sm:text-[12px]",
            value === o.value
              ? "border-accent/45 bg-accent/[0.12] text-accent shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
              : "border-white/[0.07] bg-white/[0.03] text-white/50 hover:border-white/[0.15] hover:text-white",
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
        "flex items-center justify-between rounded-lg border px-3 py-2.5",
        won
          ? "border-jade-400/30 bg-gradient-to-r from-jade-500/[0.14] to-transparent"
          : "border-ruby-400/25 bg-gradient-to-r from-ruby-500/[0.1] to-transparent",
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
          <p className="num text-[11px] text-white/35">
            Множитель ×{multiplier.toFixed(2)}
          </p>
        )}
      </div>
      {payout !== undefined && (
        <span
          className={cn(
            "num font-display text-lg font-bold",
            won ? "text-jade-300" : "text-white/40",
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
        className="tap flex min-h-[44px] w-full items-center justify-between px-4 py-3 text-[11px] font-bold uppercase tracking-[0.13em] text-white/45 hover:text-white/70"
      >
        {title}
        <ChevronDown
          size={15}
          className={cn("transition-transform", open && "rotate-180")}
        />
      </button>
      {open && (
        <div className="border-t border-white/[0.05] p-4">{children}</div>
      )}
    </div>
  );
}

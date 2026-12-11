import { useEffect, useState } from "react";
import { Droplets, Gift } from "lucide-react";
import { useStore } from "@/store/store";
import { cn, formatCoins } from "@/lib/format";
import { sfx } from "@/lib/sound";

const FAUCET_COOLDOWN = 3 * 60 * 1000;

/**
 * Кран спасения: когда виртуальный баланс на мели, игрок получает 500 монет
 * раз в три минуты. Виджет сам считает обратный отсчёт, чтобы игрок понимал,
 * когда вернуться, — это удерживает его в продукте вместо пустого экрана.
 */
export function FaucetCard({ className }: { className?: string }) {
  const balance = useStore((s) => s.balance);
  const faucet = useStore((s) => s.faucet);
  const lastFaucet = useStore((s) => s.lastFaucet);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (Date.now() - lastFaucet >= FAUCET_COOLDOWN) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [lastFaucet]);

  const cooldownLeft = Math.max(0, lastFaucet + FAUCET_COOLDOWN - now);
  const eligible = balance <= 1000;
  const ready = eligible && cooldownLeft === 0;
  const seconds = Math.ceil(cooldownLeft / 1000);

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border p-4 transition-colors",
        ready
          ? "border-accent/35 bg-gradient-to-br from-accent/[0.12] via-ink-850/80 to-ink-900/80"
          : "border-white/[0.06] bg-white/[0.02]",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "grid h-10 w-10 shrink-0 place-items-center rounded-xl",
            ready ? "bg-accent/15 text-accent" : "bg-white/[0.05] text-white/35",
          )}
        >
          {ready ? <Droplets size={19} /> : <Gift size={19} />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-[13.5px] font-extrabold text-white">
            Кран спасения
          </p>
          <p className="mt-0.5 text-[11px] leading-snug text-white/40">
            {eligible
              ? "Получите 500 монет, когда баланс почти на нуле"
              : `Доступен при балансе до 1 000 монет (сейчас ${formatCoins(balance)})`}
          </p>
        </div>
      </div>

      <button
        type="button"
        disabled={!ready}
        onClick={() => {
          const res = faucet();
          if (res.ok) {
            sfx.coinShower();
            setNow(Date.now());
          } else {
            sfx.error();
          }
        }}
        className={cn(
          "mt-3 w-full active:scale-95",
          ready ? "btn-primary tap py-2.5 text-[13px]" : "btn-soft tap py-2.5 text-[13px]",
        )}
      >
        {ready
          ? "+500 монет"
          : !eligible
            ? "Баланс ещё не на нуле"
            : `Через ${seconds} с`}
      </button>
    </div>
  );
}

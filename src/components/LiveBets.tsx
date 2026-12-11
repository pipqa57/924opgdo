import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Activity, Flame } from "lucide-react";
import { liveFeed, type LiveBet } from "@/lib/liveFeed";
import { useStore } from "@/store/store";
import { cn, formatCoins } from "@/lib/format";

/** Подписка на «живую» ленту с автоматической отпиской. */
export function useLiveBets() {
  const [bets, setBets] = useState<LiveBet[]>(liveFeed.snapshot);
  useEffect(() => liveFeed.subscribe(setBets), []);
  return bets;
}

function hueFor(multiplier: number) {
  if (multiplier >= 10) return "text-gold-300";
  if (multiplier >= 3) return "text-jade-300";
  if (multiplier > 0) return "text-white/60";
  return "text-ruby-400/80";
}

/**
 * Компактная строка-тикер под шапкой: последние крупные выигрыши.
 * На мобильных скрыта, чтобы не отнимать вертикаль у игр.
 */
export function LiveBetsTicker() {
  const bets = useLiveBets();
  const [index, setIndex] = useState(0);
  const recent = bets.filter((b) => b.won).slice(0, 10);

  useEffect(() => {
    if (recent.length < 2) return;
    const id = window.setInterval(
      () => setIndex((i) => (i + 1) % Math.max(1, recent.length)),
      4200,
    );
    return () => window.clearInterval(id);
  }, [recent.length]);

  if (!recent.length) return null;
  const current = recent[index % recent.length];

  return (
    <div className="hidden border-b border-white/[0.04] bg-black/25 lg:block">
      <div className="mx-auto flex h-9 max-w-[1500px] items-center gap-3 px-5 text-[11.5px]">
        <span className="flex shrink-0 items-center gap-1.5 font-bold uppercase tracking-[0.16em] text-white/30">
          <Activity size={12} className="text-accent" /> Live
        </span>
        <div className="relative h-full flex-1 overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="flex h-full items-center gap-2"
            >
              <span className="text-base leading-none">{current.avatar}</span>
              <span
                className={cn(
                  "max-w-[140px] truncate font-semibold",
                  current.kind === "you" ? "text-accent" : "text-white/75",
                )}
              >
                {current.kind === "you" ? "Вы" : current.player}
              </span>
              <span className="text-white/25">поймал</span>
              <span className={cn("num font-bold", hueFor(current.multiplier))}>
                {current.multiplier.toFixed(2)}×
              </span>
              <span className="text-white/25">в</span>
              <span className="truncate text-white/55">{current.gameName}</span>
              <span className="num ml-1 flex items-center gap-1 font-bold text-jade-300">
                <Flame size={11} /> +{formatCoins(current.payout)} L
              </span>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {recent.slice(0, 6).map((b, i) => (
            <span
              key={b.id}
              className={cn(
                "h-1.5 w-1.5 rounded-full transition-colors",
                i === index % recent.length ? "bg-accent" : "bg-white/15",
              )}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Полноразмерная панель ленты: аватары, игра, ставка, множитель, выплата.
 * Используется на главной странице и в демо-режиме.
 */
export function LiveBetsPanel({
  limit = 12,
  showHeader = true,
  className,
}: {
  limit?: number;
  showHeader?: boolean;
  className?: string;
}) {
  const bets = useLiveBets();
  const profile = useStore((s) => s.profile);
  const list = bets.slice(0, limit);

  return (
    <div className={cn("surface overflow-hidden", className)}>
      {showHeader && (
        <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
            </span>
            <h3 className="text-[12.5px] font-bold uppercase tracking-[0.14em] text-white/55">
              Live ставки
            </h3>
          </div>
          <span className="num text-[10.5px] font-semibold text-white/25">
            {bets.length} событий
          </span>
        </div>
      )}
      <div className="max-h-[420px] overflow-y-auto">
        <AnimatePresence initial={false}>
          {list.map((bet) => {
            const isNew = Date.now() - bet.at < 1800;
            return (
              <motion.div
                key={bet.id}
                layout
                initial={{ opacity: 0, y: -10, backgroundColor: "rgba(0,229,138,0.10)" }}
                animate={{ opacity: 1, y: 0, backgroundColor: "rgba(0,0,0,0)" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                className={cn(
                  "flex items-center gap-2.5 border-b border-white/[0.04] px-3.5 py-2 last:border-0",
                  isNew && "bg-accent/[0.06]",
                )}
              >
                <span
                  className={cn(
                    "grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[15px]",
                    bet.kind === "you"
                      ? "bg-accent/15 ring-1 ring-accent/40"
                      : "bg-white/[0.05]",
                  )}
                >
                  {bet.avatar}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 truncate text-[12px] font-bold text-white/80">
                    <span className="truncate">
                      {bet.kind === "you" ? profile.nickname : bet.player}
                    </span>
                    {bet.kind === "you" && (
                      <span className="rounded bg-accent/20 px-1 text-[9px] font-black uppercase tracking-wider text-accent">
                        вы
                      </span>
                    )}
                  </p>
                  <p className="truncate text-[10.5px] text-white/30">
                    {bet.gameName} · {formatCoins(bet.amount)} L
                  </p>
                </div>
                <div className="text-right">
                  <p className={cn("num text-[12.5px] font-extrabold", hueFor(bet.multiplier))}>
                    {bet.won ? `${bet.multiplier.toFixed(2)}×` : "проигрыш"}
                  </p>
                  <p
                    className={cn(
                      "num text-[10.5px] font-semibold",
                      bet.won ? "text-jade-300/75" : "text-ruby-400/60",
                    )}
                  >
                    {bet.won ? `+${formatCoins(bet.payout)}` : `−${formatCoins(bet.amount)}`}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}

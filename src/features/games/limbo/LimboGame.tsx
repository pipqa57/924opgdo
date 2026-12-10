import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GameShell } from "../GameShell";
import { BetPanel, Field, useStakeBounds } from "../BetPanel";
import { GAMES_BY_ID } from "@/data/games";
import { useStore } from "@/store/store";
import { limboPoint } from "@/lib/rng";
import { cn, formatCoins, formatMultiplier } from "@/lib/format";
import { sfx } from "@/lib/sound";
import { Target, Zap, TrendingUp } from "lucide-react";

interface Round {
  id: string;
  target: number;
  result: number;
  win: boolean;
  at: string;
}

export function LimboGame() {
  const game = GAMES_BY_ID.limbo;
  const { max } = useStakeBounds(game);
  const balance = useStore((s) => s.balance);
  const startBet = useStore((s) => s.startBet);
  const finishBet = useStore((s) => s.finishBet);
  const pushToast = useStore((s) => s.pushToast);

  const [stake, setStake] = useState(100);
  const [target, setTarget] = useState(2);
  const [targetInput, setTargetInput] = useState("2.00");
  const mock =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("mock") === "1";
  const [result, setResult] = useState<number | null>(mock ? 7.42 : null);
  const [rolling, setRolling] = useState(false);
  const [history, setHistory] = useState<Round[]>([]);
  const [recentPayout, setRecentPayout] = useState<number | null>(
    mock ? 742 : null,
  );

  const winChance = Math.min(
    99,
    Math.max(0.01, Math.floor(9900) / 100 / target),
  );
  const potential = stake * target;

  const applyTarget = (v: number) => {
    const clamped = Math.min(100000, Math.max(1.01, Math.round(v * 100) / 100));
    setTarget(clamped);
    setTargetInput(clamped.toFixed(2));
  };

  const play = () => {
    if (rolling) return;
    if (stake > balance) {
      pushToast({ title: "Недостаточно монет", variant: "lose" });
      sfx.error();
      return;
    }
    const res = startBet(game.id, stake);
    if (!res.ok || !res.betId) return;
    const betId = res.betId;
    setRolling(true);
    setRecentPayout(null);
    sfx.bet();
    sfx.tick();

    const value = limboPoint(0.01);
    const start = performance.now();
    const duration = 900;

    const animate = () => {
      const t = Math.min(1, (performance.now() - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const shown = 1 + (value - 1) * eased;
      setResult(Math.max(1, shown));
      if (t < 1) {
        requestAnimationFrame(animate);
        return;
      }
      setResult(value);
      setRolling(false);
      const win = value >= target;
      const payout = win ? Math.round(stake * target * 100) / 100 : 0;
      finishBet(betId, {
        payout,
        multiplier: value,
        meta: { target, result: value },
      });
      setRecentPayout(payout);
      setHistory((h) =>
        [
          {
            id: betId,
            target,
            result: value,
            win,
            at: new Date().toISOString(),
          },
          ...h,
        ].slice(0, 30),
      );
      if (win) {
        if (target >= 5) sfx.bigWin();
        else sfx.win();
        pushToast({
          title: `Победа на ${formatMultiplier(value)}`,
          description: `Цель ${formatMultiplier(target)} · +${formatCoins(payout)}`,
          variant: "win",
          amount: payout,
        });
      } else {
        sfx.lose();
      }
    };
    requestAnimationFrame(animate);
  };

  return (
    <GameShell
      game={game}
      history={
        <div className="flex flex-wrap gap-1.5">
          {history.length === 0 && (
            <span className="px-1 py-2 text-[12px] text-white/30">
              Пока нет раундов
            </span>
          )}
          {history.slice(0, 16).map((h) => (
            <span
              key={h.id}
              className={cn(
                "num rounded-md border px-2 py-1 text-[11px] font-bold",
                h.win
                  ? "border-jade-400/30 bg-jade-400/10 text-jade-300"
                  : "border-white/[0.07] bg-white/[0.03] text-white/40",
              )}
            >
              {formatMultiplier(h.result)}
            </span>
          ))}
        </div>
      }
      info={
        <>
          <p>
            Задайте целевой множитель. Случайный результат распределён по
            формуле
            <span className="num"> P(result ≥ x) = 0.99 / x</span>. Если
            результат не ниже цели — победа с выплатой «ставка × цель».
          </p>
          <p>
            House edge составляет всего 1%. Все результаты генерируются CSPRNG.
          </p>
        </>
      }
      side={
        <>
          <BetPanel
            game={game}
            stake={stake}
            onStake={setStake}
            disabled={stake > balance}
            footer={
              <>
                <div className="mb-2 grid grid-cols-2 gap-2">
                  <div className="rounded-lg border border-white/[0.06] bg-black/25 px-2.5 py-2">
                    <p className="text-[10px] uppercase tracking-wider text-white/30">
                      Шанс победы
                    </p>
                    <p className="num text-[13px] font-bold text-jade-300">
                      {winChance.toFixed(2)}%
                    </p>
                  </div>
                  <div className="rounded-lg border border-white/[0.06] bg-black/25 px-2.5 py-2">
                    <p className="text-[10px] uppercase tracking-wider text-white/30">
                      Потенциал
                    </p>
                    <p className="num text-[13px] font-bold text-gold-300">
                      {formatCoins(potential)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={play}
                  disabled={rolling || stake > balance}
                  className="btn-primary tap w-full text-[15px] py-3.5 sm:py-3"
                >
                  {rolling ? (
                    "Крутим…"
                  ) : (
                    <>
                      <Zap size={16} /> Играть
                    </>
                  )}
                </button>
              </>
            }
          >
            <Field
              label="Целевой множитель"
              hint="Минимум 1.01× · максимум 100 000×"
            >
              <div className="flex gap-1.5">
                <input
                  className="input num text-center font-bold"
                  inputMode="decimal"
                  value={targetInput}
                  onChange={(e) => {
                    setTargetInput(e.target.value);
                    const v = Number(e.target.value.replace(",", "."));
                    if (Number.isFinite(v) && v >= 1.01)
                      setTarget(Math.min(100000, v));
                  }}
                  onBlur={() =>
                    applyTarget(Number(targetInput.replace(",", ".")) || 2)
                  }
                />
                <span className="grid shrink-0 place-items-center rounded-lg border border-white/[0.07] bg-white/[0.03] px-3 text-[12px] font-bold text-white/50">
                  ×
                </span>
              </div>
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {[1.5, 2, 5, 10].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => applyTarget(v)}
                    className={cn(
                      "rounded-lg border py-1.5 text-[11px] font-bold",
                      target === v
                        ? "border-accent/45 bg-accent/12 text-accent"
                        : "border-white/[0.07] bg-white/[0.03] text-white/45 hover:text-white",
                    )}
                  >
                    {v}×
                  </button>
                ))}
              </div>
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {[25, 100, 500, 1000].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => applyTarget(v)}
                    className={cn(
                      "num rounded-lg border py-1.5 text-[11px] font-bold",
                      target === v
                        ? "border-gold-400/45 bg-gold-400/12 text-gold-300"
                        : "border-white/[0.07] bg-white/[0.03] text-white/45 hover:text-white",
                    )}
                  >
                    {v}×
                  </button>
                ))}
              </div>
            </Field>
          </BetPanel>

          <div className="surface p-4">
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/35">
              <Target size={12} /> Математика раунда
            </p>
            <div className="space-y-1.5 text-[12px]">
              {[
                ["Шанс победы", `${winChance.toFixed(2)}%`],
                ["Выплата при победе", `${formatCoins(potential)} ×`],
                ["Дом. преимущество", "1.00%"],
                ["Макс. множитель", "100 000×"],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between">
                  <span className="text-white/35">{k}</span>
                  <span className="num font-semibold text-white/70">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      }
    >
      <div className="relative flex min-h-[320px] flex-col items-center justify-center px-4 py-5 sm:min-h-[380px] sm:py-6">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute left-1/2 top-1/2 h-full max-h-[420px] w-full max-w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.04]" />
          <div className="absolute left-1/2 top-1/2 h-full max-h-[280px] w-full max-w-[280px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.05]" />
        </div>

        <p className="relative mb-3 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-white/30">
          <TrendingUp size={12} /> Результат раунда
        </p>

        <div className="relative">
          <AnimatePresence mode="popLayout">
            <motion.div
              key={
                result === null
                  ? "idle"
                  : rolling
                    ? "rolling"
                    : recentPayout && recentPayout > 0
                      ? "win"
                      : "lose"
              }
              initial={{ opacity: 0, y: 18, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -18, scale: 0.94 }}
              transition={{ duration: 0.2 }}
              className={cn(
                "num font-display text-[54px] font-extrabold tracking-tighter sm:text-[76px]",
                result === null
                  ? "text-white/15"
                  : rolling
                    ? "text-white"
                    : recentPayout && recentPayout > 0
                      ? "text-jade-300"
                      : "text-ruby-400",
              )}
              style={
                result !== null && !rolling
                  ? {
                      textShadow:
                        recentPayout && recentPayout > 0
                          ? "0 0 40px rgba(0,229,138,0.4)"
                          : "0 0 40px rgba(244,63,94,0.35)",
                    }
                  : undefined
              }
            >
              {result === null ? "1.00×" : formatMultiplier(result)}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="relative mt-4 flex flex-wrap items-center justify-center gap-2">
          <span className="chip">
            Цель:{" "}
            <span className="num ml-1 font-bold text-white/70">
              {formatMultiplier(target)}
            </span>
          </span>
          <span className="chip">
            Ставка:{" "}
            <span className="num ml-1 font-bold text-white/70">
              {formatCoins(stake)}
            </span>
          </span>
          {result !== null && !rolling && (
            <span
              className={cn(
                "chip",
                recentPayout && recentPayout > 0
                  ? "border-jade-400/30 bg-jade-400/10 text-jade-300"
                  : "border-ruby-400/25 bg-ruby-500/10 text-ruby-400",
              )}
            >
              {recentPayout && recentPayout > 0
                ? `+${formatCoins(recentPayout)}`
                : `−${formatCoins(stake)}`}
            </span>
          )}
        </div>

        <div className="relative mt-6 w-full max-w-sm">
          <div className="mb-1 flex justify-between text-[10px] font-semibold uppercase tracking-wider text-white/25">
            <span>1.00×</span>
            <span>
              {formatMultiplier(Math.max(10, Math.min(1000, target * 2)))}
            </span>
          </div>
          <div className="relative h-2.5 overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-jade-500 to-jade-300"
              style={{
                width: `${Math.min(100, (target / Math.max(10, target * 2)) * 100)}%`,
              }}
            />
            <div
              className="absolute inset-y-0 w-0.5 bg-white/70"
              style={{
                left: `${Math.min(100, (target / Math.max(10, target * 2)) * 100)}%`,
              }}
            />
          </div>
          <p className="mt-1.5 flex items-center justify-between text-[10px] text-white/25">
            <span className="text-jade-300/80">белая метка — цель</span>
            <span>макс {formatCoins(max)}</span>
          </p>
        </div>
      </div>
    </GameShell>
  );
}

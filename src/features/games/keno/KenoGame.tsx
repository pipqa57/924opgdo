import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GameShell } from "../GameShell";
import { BetPanel, Field, useStakeBounds } from "../BetPanel";
import { GAMES_BY_ID } from "@/data/games";
import { useStore } from "@/store/store";
import { randomInt, shuffle } from "@/lib/rng";
import { cn, formatCoins, formatMultiplier } from "@/lib/format";
import { sfx } from "@/lib/sound";
import { Sparkles, Trash2, Wand2 } from "lucide-react";

const POOL = 40;
const DRAWS = 10;

/** Таблица выплат (множитель от ставки) по количеству выбранных чисел и попаданиям. */
const PAYTABLE: Record<number, number[]> = {
  1: [0, 3.9],
  2: [0, 1.3, 8],
  3: [0, 0, 4.6, 28],
  4: [0, 0, 0, 18, 110],
  5: [0, 0, 0, 1.2, 73.5, 440],
  6: [0, 0, 0, 1.2, 1.5, 340, 2000],
  7: [0, 0, 0, 1.2, 1.5, 1.8, 1800, 10800],
  8: [0, 0, 0, 1.2, 1.5, 1.8, 2, 11200, 67300],
  9: [0, 0, 0, 1.2, 1.5, 1.8, 2, 2.2, 85500, 513200],
  10: [0, 0, 0, 1.2, 1.5, 1.8, 2, 2.2, 2.5, 865200, 5191500],
};

interface Round {
  id: string;
  picks: number[];
  drawn: number[];
  hits: number;
  multiplier: number;
  payout: number;
}

export function KenoGame() {
  const game = GAMES_BY_ID.keno;
  const { max } = useStakeBounds(game);
  const balance = useStore((s) => s.balance);
  const startBet = useStore((s) => s.startBet);
  const finishBet = useStore((s) => s.finishBet);
  const pushToast = useStore((s) => s.pushToast);

  const [stake, setStake] = useState(100);
  const [picks, setPicks] = useState<number[]>([3, 9, 14, 22, 31]);
  const mock =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("mock") === "1";
  const [drawn, setDrawn] = useState<number[]>(
    mock ? [2, 9, 14, 21, 27, 31, 35, 38, 5, 19] : [],
  );
  const [revealing, setRevealing] = useState(false);
  const [lastResult, setLastResult] = useState<Round | null>(null);
  const [history, setHistory] = useState<Round[]>([]);

  const paytable = PAYTABLE[picks.length] ?? [];
  const maxPayout = useMemo(
    () => Math.max(...(paytable.length ? paytable : [1])) * stake,
    [paytable, stake],
  );

  const togglePick = (n: number) => {
    if (revealing) return;
    sfx.click();
    setPicks((p) => {
      if (p.includes(n)) return p.filter((x) => x !== n);
      if (p.length >= 10) return p;
      return [...p, n];
    });
  };

  const randomPicks = () => {
    if (revealing) return;
    const count = Math.max(1, Math.min(10, picks.length || 5));
    const all = shuffle(Array.from({ length: POOL }, (_, i) => i + 1));
    setPicks(all.slice(0, count).sort((a, b) => a - b));
    sfx.coin();
  };

  const play = () => {
    if (revealing || picks.length === 0) return;
    if (stake > balance) {
      pushToast({ title: "Недостаточно монет", variant: "lose" });
      sfx.error();
      return;
    }
    const res = startBet(game.id, stake);
    if (!res.ok || !res.betId) return;
    const betId = res.betId;
    setRevealing(true);
    setLastResult(null);
    setDrawn([]);
    sfx.bet();

    const all = shuffle(Array.from({ length: POOL }, (_, i) => i + 1));
    const result = all.slice(0, DRAWS);
    const hits = picks.filter((p) => result.includes(p)).length;
    const multiplier = paytable[hits] ?? 0;
    const payout = Math.round(stake * multiplier * 100) / 100;

    let i = 0;
    const reveal = () => {
      if (i >= result.length) {
        setRevealing(false);
        finishBet(betId, {
          payout,
          multiplier: multiplier || 0,
          meta: { picks: picks.length, hits },
        });
        const round: Round = {
          id: betId,
          picks: [...picks],
          drawn: result,
          hits,
          multiplier,
          payout,
        };
        setLastResult(round);
        setHistory((h) => [round, ...h].slice(0, 20));
        if (payout > 0) {
          if (multiplier >= 10) sfx.jackpot();
          else sfx.bigWin();
          pushToast({
            title: `${hits} ${hits === 1 ? "попадание" : "попаданий"} из ${picks.length}`,
            description: `${formatMultiplier(multiplier)} · +${formatCoins(payout)}`,
            variant: "win",
            amount: payout,
          });
        } else {
          sfx.lose();
        }
        return;
      }
      setDrawn((d) => [...d, result[i]]);
      sfx.tick();
      i++;
      window.setTimeout(reveal, 170);
    };
    window.setTimeout(reveal, 220);
  };

  const clear = () => {
    if (revealing) return;
    setPicks([]);
    setDrawn([]);
    setLastResult(null);
    sfx.click();
  };

  const hitCount = drawn.filter((n) => picks.includes(n)).length;
  const nextMultiplier = paytable[hitCount] ?? 0;

  return (
    <GameShell
      game={game}
      history={
        <div className="flex flex-wrap gap-1.5">
          {history.length === 0 && (
            <span className="px-1 py-2 text-[12px] text-white/30">
              Сыграйте первый раунд
            </span>
          )}
          {history.slice(0, 12).map((h) => (
            <span
              key={h.id}
              className={cn(
                "num rounded-md border px-2 py-1 text-[11px] font-bold",
                h.hits > 0
                  ? "border-jade-400/30 bg-jade-400/10 text-jade-300"
                  : "border-white/[0.07] bg-white/[0.03] text-white/40",
              )}
            >
              {h.hits}/{h.picks.length}
            </span>
          ))}
        </div>
      }
      info={
        <>
          <p>
            Выберите от 1 до 10 чисел из 40. Розыгрыш открывает 10 чисел. Чем
            больше попаданий — тем выше множитель по таблице выплат (RTP ≈
            96.2–97.5% (зависит от количества выбранных чисел)).
          </p>
          <div className="rounded-xl border border-white/[0.07] bg-black/25 p-3">
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-white/35">
              Таблица выплат · выбрано {picks.length || "—"}
            </p>
            <div className="flex flex-wrap gap-1">
              {(paytable.length ? paytable : [0, 1]).map((m, hits) => (
                <span
                  key={hits}
                  className={cn(
                    "num rounded px-1.5 py-0.5 text-[10.5px] font-semibold",
                    hitCount === hits && drawn.length > 0
                      ? "bg-accent/20 text-accent"
                      : "bg-white/[0.05] text-white/60",
                  )}
                >
                  {hits} → {formatMultiplier(m)}
                </span>
              ))}
            </div>
          </div>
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
                      Выбрано
                    </p>
                    <p className="num text-[13px] font-bold text-white">
                      {picks.length} / 10
                    </p>
                  </div>
                  <div className="rounded-lg border border-white/[0.06] bg-black/25 px-2.5 py-2">
                    <p className="text-[10px] uppercase tracking-wider text-white/30">
                      Макс. выигрыш
                    </p>
                    <p className="num text-[13px] font-bold text-gold-300">
                      {formatCoins(maxPayout)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={play}
                  disabled={revealing || picks.length === 0 || stake > balance}
                  className="btn-primary tap w-full text-[15px] py-3.5 sm:py-3"
                >
                  {revealing ? (
                    "Розыгрыш…"
                  ) : (
                    <>
                      <Sparkles size={16} /> Играть · {formatCoins(stake)}
                    </>
                  )}
                </button>
              </>
            }
          >
            <Field label="Быстрый выбор">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={randomPicks}
                  className="tap btn-soft py-2 text-[11.5px]"
                >
                  <Wand2 size={13} /> Случайно
                </button>
                <button
                  type="button"
                  onClick={clear}
                  className="tap btn-soft py-2 text-[11.5px]"
                >
                  <Trash2 size={13} /> Очистить
                </button>
              </div>
            </Field>
            <Field label="Количество чисел">
              <div className="grid grid-cols-5 gap-1">
                {[2, 4, 6, 8, 10].map((n) => (
                  <button
                    key={n}
                    type="button"
                    disabled={revealing}
                    onClick={() => {
                      const all = shuffle(
                        Array.from({ length: POOL }, (_, i) => i + 1),
                      );
                      setPicks(all.slice(0, n).sort((a, b) => a - b));
                      setDrawn([]);
                      setLastResult(null);
                      sfx.click();
                    }}
                    className={cn(
                      "num rounded-lg border py-1.5 text-[11px] font-bold",
                      picks.length === n
                        ? "border-accent/45 bg-accent/12 text-accent"
                        : "border-white/[0.07] bg-white/[0.03] text-white/45 hover:text-white",
                    )}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </Field>
            {drawn.length > 0 && (
              <div className="rounded-lg border border-white/[0.06] bg-black/25 px-2.5 py-2">
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="text-white/35">Попаданий</span>
                  <span className="num font-bold text-white/80">
                    {hitCount}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[11.5px]">
                  <span className="text-white/35">Текущий множитель</span>
                  <span className="num font-bold text-jade-300">
                    {formatMultiplier(nextMultiplier)}
                  </span>
                </div>
              </div>
            )}
          </BetPanel>
        </>
      }
    >
      <div className="px-0 py-2 sm:px-2">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/30">
              Выберите числа
            </p>
            <p className="text-[12px] text-white/45">
              {picks.length === 0
                ? "Кликните по числам на поле"
                : `${picks.length} выбрано · ${DRAWS} чисел в розыгрыше`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="chip">RTP ≤ 97.5%</span>
            <span className="chip">
              Хиты{" "}
              <span className="num ml-1 font-bold text-jade-300">
                {hitCount}
              </span>
            </span>
            {lastResult && (
              <span
                className={cn(
                  "chip",
                  lastResult.payout > 0
                    ? "border-jade-400/30 bg-jade-400/10 text-jade-300"
                    : "border-white/10 text-white/40",
                )}
              >
                {lastResult.payout > 0
                  ? `+${formatCoins(lastResult.payout)}`
                  : "—"}
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-8 gap-1.5 sm:gap-2">
          {Array.from({ length: POOL }, (_, i) => i + 1).map((n) => {
            const picked = picks.includes(n);
            const isDrawn = drawn.includes(n);
            const isHit = picked && isDrawn;
            return (
              <motion.button
                key={n}
                type="button"
                onClick={() => togglePick(n)}
                disabled={revealing}
                whileTap={{ scale: 0.94 }}
                animate={isDrawn ? { scale: [1, 1.12, 1] } : {}}
                transition={{ duration: 0.28 }}
                className={cn(
                  "keno-cell num relative grid aspect-square place-items-center rounded-lg border text-[10.5px] font-bold min-[400px]:text-[12px] sm:text-[13.5px]",
                  isHit
                    ? "border-jade-300/70 bg-jade-grad text-[#04120c] shadow-[0_0_18px_-4px_rgba(0,229,138,0.8)]"
                    : isDrawn
                      ? "border-orchid-400/50 bg-orchid-500/25 text-orchid-200"
                      : picked
                        ? "border-accent/50 bg-accent/12 text-accent"
                        : "border-white/[0.07] bg-white/[0.03] text-white/45 hover:border-white/20 hover:bg-white/[0.06] hover:text-white",
                )}
                aria-pressed={picked}
                aria-label={`Число ${n}`}
              >
                {n}
                {isHit && (
                  <motion.span
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="absolute -right-0.5 -top-0.5 grid h-3.5 w-3.5 place-items-center rounded-full bg-gold-400 text-[8px] font-black text-[#2a1e08]"
                  >
                    ✓
                  </motion.span>
                )}
              </motion.button>
            );
          })}
        </div>

        <AnimatePresence>
          {lastResult && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className={cn(
                "mt-3 flex items-center justify-between rounded-xl border px-3.5 py-2.5",
                lastResult.payout > 0
                  ? "border-jade-400/30 bg-jade-500/10"
                  : "border-white/[0.07] bg-black/25",
              )}
            >
              <div>
                <p
                  className={cn(
                    "text-[12.5px] font-bold",
                    lastResult.payout > 0 ? "text-jade-300" : "text-white/55",
                  )}
                >
                  {lastResult.hits} из {lastResult.picks.length} ·{" "}
                  {formatMultiplier(lastResult.multiplier)}
                </p>
                <p className="text-[10.5px] text-white/30">
                  Выпало:{" "}
                  {lastResult.drawn
                    .slice()
                    .sort((a, b) => a - b)
                    .join(" · ")}
                </p>
              </div>
              <span
                className={cn(
                  "num font-display text-xl font-extrabold",
                  lastResult.payout > 0 ? "text-jade-300" : "text-white/30",
                )}
              >
                {lastResult.payout > 0
                  ? `+${formatCoins(lastResult.payout)}`
                  : `−${formatCoins(stake)}`}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </GameShell>
  );
}

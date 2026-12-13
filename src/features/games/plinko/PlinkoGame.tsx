import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GameShell } from "../GameShell";
import { BetPanel, Field, OptionRow, useStakeBounds } from "../BetPanel";
import { PlinkoCanvas, type FallingBall } from "./PlinkoCanvas";
import { GAMES_BY_ID } from "@/data/games";
import { useStore } from "@/store/store";
import { randomBetween, randomInt, uid } from "@/lib/rng";
import { cn, formatCoins, formatMultiplier } from "@/lib/format";
import { sfx } from "@/lib/sound";
import { AmountInput } from "@/components/ui";
import { Play, RotateCcw } from "lucide-react";

type Difficulty = "low" | "medium" | "high";

/** Опубликованные таблицы множителей Plinko (RTP ≈ 99%). */
const TABLES: Record<Difficulty, Record<number, number[]>> = {
  low: {
    8: [5.6, 2.1, 1.1, 1, 0.5, 1, 1.1, 2.1, 5.6],
    12: [10, 3, 1.6, 1.4, 1.1, 1, 0.5, 1, 1.1, 1.4, 1.6, 3, 10],
    16: [16, 9, 2, 1.4, 1.4, 1.2, 1.1, 1, 0.5, 1, 1.1, 1.2, 1.4, 1.4, 2, 9, 16],
  },
  medium: {
    8: [13, 3, 1.3, 0.7, 0.4, 0.7, 1.3, 3, 13],
    12: [33, 11, 4, 2, 1.1, 0.6, 0.3, 0.6, 1.1, 2, 4, 11, 33],
    16: [110, 41, 10, 5, 3, 1.5, 1, 0.5, 0.3, 0.5, 1, 1.5, 3, 5, 10, 41, 110],
  },
  high: {
    8: [29, 4, 1.5, 0.3, 0.2, 0.3, 1.5, 4, 29],
    12: [170, 24, 8.1, 2, 0.7, 0.2, 0.2, 0.2, 0.7, 2, 8.1, 24, 170],
    16: [
      1000, 130, 26, 9, 4, 2, 0.2, 0.2, 0.2, 0.2, 0.2, 2, 4, 9, 26, 130, 1000,
    ],
  },
};

interface RoundResult {
  bucket: number;
  multiplier: number;
  payout: number;
  id: string;
}

export function PlinkoGame() {
  const game = GAMES_BY_ID.plinko;
  const { min, max } = useStakeBounds(game);
  const balance = useStore((s) => s.balance);
  const startBet = useStore((s) => s.startBet);
  const finishBet = useStore((s) => s.finishBet);
  const refundBet = useStore((s) => s.refundBet);
  const pushToast = useStore((s) => s.pushToast);

  const [stake, setStake] = useState(100);
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [rows, setRows] = useState(12);
  const [ballCount, setBallCount] = useState(1);
  const [balls, setBalls] = useState<FallingBall[]>([]);
  const [results, setResults] = useState<RoundResult[]>([]);
  const [running, setRunning] = useState(false);
  const [auto, setAuto] = useState(0);
  const [lastRound, setLastRound] = useState<{
    payout: number;
    multiplier: number;
    stake: number;
  } | null>(null);

  const failsafeRef = useRef<number>(0);
  const autoTimerRef = useRef<number>(0);
  const autoRef = useRef(0);
  const runningRef = useRef(false);
  const stakeRef = useRef(stake);
  stakeRef.current = stake;
  const ballCountRef = useRef(ballCount);
  ballCountRef.current = ballCount;
  const difficultyRef = useRef(difficulty);
  difficultyRef.current = difficulty;
  const rowsRef = useRef(rows);
  rowsRef.current = rows;
  const playRef = useRef<() => void>(() => {});
  const activeBet = useRef<{
    betId: string;
    total: number;
    unitStake: number;
    multipliers: number[];
    difficulty: Difficulty;
    rows: number;
    payout: number;
    landed: number;
    count: number;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (failsafeRef.current) window.clearTimeout(failsafeRef.current);
      if (autoTimerRef.current) window.clearTimeout(autoTimerRef.current);
      autoRef.current = 0;
      if (activeBet.current) {
        useStore.getState().refundBet(activeBet.current.betId);
        activeBet.current = null;
      }
    };
  }, []);

  const multipliers = useMemo(
    () => TABLES[difficulty][rows],
    [difficulty, rows],
  );
  const stakeTotal = stake * ballCount;
  const insufficient = stakeTotal > balance;

  const onLand = useCallback(
    (ballId: string, bucket: number) => {
      const round = activeBet.current;
      if (!round) return;
      const m = round.multipliers[bucket] ?? 0;
      const payout = round.unitStake * m;
      round.payout += payout;
      round.landed += 1;

      setBalls((prev) => prev.filter((b) => b.id !== ballId));
      setResults((prev) =>
        [{ bucket, multiplier: m, payout, id: ballId }, ...prev].slice(0, 24),
      );

      if (m >= 2) {
        sfx.win();
      } else if (m < 1) {
        sfx.tick();
      } else {
        sfx.coin();
      }

      if (round.landed >= round.count) {
        if (failsafeRef.current) {
          window.clearTimeout(failsafeRef.current);
          failsafeRef.current = 0;
        }
        const total = Math.round(round.payout * 100) / 100;
        const mult = total / round.total;
        finishBet(round.betId, {
          payout: total,
          multiplier: mult,
          meta: {
            balls: round.count,
            difficulty: round.difficulty,
            rows: round.rows,
          },
        });
        setLastRound({ payout: total, multiplier: mult, stake: round.total });
        if (total > round.total * 1.001) {
          if (mult >= 5) sfx.bigWin();
          pushToast({
            title: mult >= 5 ? "Крупный занос!" : "Победа",
            description: `${round.count} шар(ов) · ${formatMultiplier(mult)} · +${formatCoins(total - round.total)}`,
            variant: "win",
            amount: total,
          });
        } else if (total < round.total * 0.999) {
          sfx.lose();
        } else {
          sfx.coin();
        }
        activeBet.current = null;
        runningRef.current = false;
        setRunning(false);

        if (autoRef.current > 0) {
          autoRef.current -= 1;
          setAuto(autoRef.current);
          if (autoRef.current > 0) {
            autoTimerRef.current = window.setTimeout(() => {
              autoTimerRef.current = 0;
              const needed = stakeRef.current * ballCountRef.current;
              if (useStore.getState().balance >= needed) {
                playRef.current();
              } else {
                autoRef.current = 0;
                setAuto(0);
                pushToast({
                  title: "Авто-ставка остановлена: недостаточно монет",
                  variant: "lose",
                });
              }
            }, 340);
          }
        }
      }
    },
    [finishBet, pushToast],
  );

  const play = () => {
    if (runningRef.current) return;
    const roundUnitStake = stakeRef.current;
    const roundBallCount = ballCountRef.current;
    const roundDifficulty = difficultyRef.current;
    const roundRows = rowsRef.current;
    const roundMultipliers = TABLES[roundDifficulty][roundRows];
    const roundStakeTotal = roundUnitStake * roundBallCount;

    if (roundStakeTotal > useStore.getState().balance) {
      autoRef.current = 0;
      setAuto(0);
      pushToast({
        title: "Недостаточно монет",
        description: "Пополните баланс",
        variant: "lose",
      });
      sfx.error();
      return;
    }
    const res = startBet(game.id, roundStakeTotal);
    if (!res.ok || !res.betId) {
      autoRef.current = 0;
      setAuto(0);
      sfx.error();
      return;
    }
    sfx.bet();
    const betId = res.betId;
    activeBet.current = {
      betId,
      total: roundStakeTotal,
      unitStake: roundUnitStake,
      multipliers: roundMultipliers,
      difficulty: roundDifficulty,
      rows: roundRows,
      payout: 0,
      landed: 0,
      count: roundBallCount,
    };
    runningRef.current = true;
    setRunning(true);
    setLastRound(null);

    const now = performance.now();
    const newBalls: FallingBall[] = Array.from({ length: roundBallCount }).map(
      (_, i) => {
        const steps = Array.from(
          { length: roundRows },
          () => (randomInt(2) ? 1 : 0) as 0 | 1,
        );
        const bucket = steps.reduce<number>((sum, s) => sum + s, 0);
        return {
          id: uid("ball_"),
          bucket,
          steps,
          startedAt: now + i * 110,
          duration: 1120 + roundRows * 30 + randomBetween(0, 120),
        };
      },
    );
    setBalls((prev) => [...prev, ...newBalls]);

    if (failsafeRef.current) window.clearTimeout(failsafeRef.current);
    failsafeRef.current = window.setTimeout(() => {
      failsafeRef.current = 0;
      if (activeBet.current?.betId === betId) {
        refundBet(betId);
        activeBet.current = null;
        runningRef.current = false;
        autoRef.current = 0;
        setAuto(0);
        setBalls([]);
        setRunning(false);
      }
    }, 12000);
  };
  playRef.current = play;

  const startAuto = (count: number) => {
    if (runningRef.current || insufficient) return;
    if (autoTimerRef.current) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = 0;
    }
    autoRef.current = count;
    setAuto(count);
    playRef.current();
  };

  const stopAuto = () => {
    if (autoTimerRef.current) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = 0;
    }
    autoRef.current = 0;
    setAuto(0);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat) return;
      const el = e.target as HTMLElement | null;
      if (
        el instanceof HTMLInputElement ||
        el instanceof HTMLTextAreaElement ||
        el instanceof HTMLSelectElement ||
        el?.isContentEditable
      ) {
        return;
      }
      if (document.querySelector('[role="dialog"]')) return;
      e.preventDefault();
      if (!runningRef.current && autoRef.current === 0) {
        playRef.current();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const historyChips = results.slice(0, 14);

  return (
    <GameShell
      game={game}
      history={
        <div className="flex flex-wrap gap-1.5">
          {historyChips.length === 0 && (
            <span className="px-1 py-2 text-[12px] text-white/30">
              Сделайте первую ставку
            </span>
          )}
          {historyChips.map((r) => (
            <span
              key={r.id}
              className={cn(
                "num rounded-md border px-2 py-1 text-[11px] font-bold",
                r.multiplier >= 2
                  ? "border-gold-400/30 bg-gold-400/10 text-gold-300"
                  : r.multiplier >= 1
                    ? "border-jade-400/25 bg-jade-400/10 text-jade-300"
                    : "border-white/10 bg-white/[0.03] text-white/40",
              )}
            >
              {formatMultiplier(r.multiplier)}
            </span>
          ))}
        </div>
      }
      info={
        <>
          <p>
            Выберите сложность и количество рядов. Шар падает сверху,
            отскакивает от штырьков и попадает в одну из корзин с множителем
            внизу.
          </p>
          <p>
            Количество «шагов вправо» определяется биномиальным распределением
            на криптографически стойком ГСЧ — это в точности соответствует
            опубликованным вероятностям и RTP 99%.
          </p>
          <div className="rounded-xl border border-white/[0.07] bg-black/25 p-3">
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-white/35">
              Таблица множителей · {rows} рядов
            </p>
            <div className="flex flex-wrap gap-1">
              {multipliers.map((m, i) => (
                <span
                  key={i}
                  className="num rounded bg-white/[0.05] px-1.5 py-0.5 text-[10.5px] text-white/60"
                >
                  {formatMultiplier(m)}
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
            disabled={insufficient || running}
            locked={running || auto > 0}
            footer={
              <>
                <div className="mb-2 grid grid-cols-2 gap-2">
                  <div className="rounded-lg border border-white/[0.08] bg-[#13151F] px-2.5 py-2">
                    <p className="text-[10px] uppercase tracking-wider text-[#8F96B2]">
                      Ставка за раунд
                    </p>
                    <p className="num text-[13px] font-bold text-white">
                      {formatCoins(stakeTotal)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-white/[0.08] bg-[#13151F] px-2.5 py-2">
                    <p className="text-[10px] uppercase tracking-wider text-[#8F96B2]">
                      Макс. выигрыш
                    </p>
                    <p className="num text-[13px] font-bold text-[#FFA200]">
                      {formatCoins(
                        stake * Math.max(...multipliers) * ballCount,
                      )}
                    </p>
                  </div>
                </div>
                {auto > 0 ? (
                  <button
                    type="button"
                    onClick={stopAuto}
                    className="btn-danger tap w-full py-3.5 text-[15px] sm:py-3"
                  >
                    Остановить авто ({auto})
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={play}
                    disabled={running || insufficient}
                    className="btn-primary tap w-full py-3.5 text-[15px] sm:py-3"
                  >
                    {running ? (
                      <>Шары в полёте…</>
                    ) : (
                      <>
                        <Play size={16} fill="currentColor" /> Играть ·{" "}
                        {formatCoins(stakeTotal)}
                      </>
                    )}
                  </button>
                )}
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {[10, 25, 50].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => startAuto(n)}
                      disabled={running || insufficient || auto > 0}
                      className="tap btn-soft h-9 py-2 text-[12px]"
                    >
                      Авто {n}
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 hidden text-center text-[10px] text-white/30 sm:block">
                  Пробел — быстрый запуск
                </p>
              </>
            }
          >
            <Field
              label="Сложность"
              hint="Выше сложность — выше крайние множители и риск"
            >
              <OptionRow
                options={[
                  { value: "low" as Difficulty, label: "Низкая" },
                  { value: "medium" as Difficulty, label: "Средняя" },
                  { value: "high" as Difficulty, label: "Высокая" },
                ]}
                value={difficulty}
                onChange={setDifficulty}
                disabled={running || auto > 0}
              />
            </Field>
            <Field label="Ряды штырьков">
              <OptionRow
                options={[
                  { value: 8, label: "8" },
                  { value: 12, label: "12" },
                  { value: 16, label: "16" },
                ]}
                value={rows}
                onChange={(v) => setRows(v)}
                disabled={running || auto > 0}
              />
            </Field>
            <Field
              label="Количество шаров"
              right={
                <span className="num text-[11px] text-white/35">
                  {ballCount}
                </span>
              }
            >
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={1}
                  value={ballCount}
                  disabled={running || auto > 0}
                  onChange={(e) => setBallCount(Number(e.target.value))}
                  className="w-full"
                  aria-label="Количество шаров"
                />
                <div className="w-[76px]">
                  <AmountInput
                    value={ballCount}
                    onChange={(v) =>
                      setBallCount(Math.max(1, Math.min(10, Math.round(v))))
                    }
                    min={1}
                    max={10}
                    step={1}
                    suffix="шт"
                    disabled={running || auto > 0}
                  />
                </div>
              </div>
            </Field>
          </BetPanel>

          <AnimatePresence>
            {lastRound && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={cn(
                  "surface border p-4",
                  lastRound.payout > lastRound.stake
                    ? "border-jade-400/25"
                    : "border-white/[0.06]",
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-white/35">
                    Результат раунда
                  </span>
                  <span className="num text-[11px] text-white/35">
                    {formatMultiplier(lastRound.multiplier)}
                  </span>
                </div>
                <p
                  className={cn(
                    "num mt-1 font-display text-2xl font-extrabold",
                    lastRound.payout > lastRound.stake
                      ? "text-jade-300"
                      : "text-white/50",
                  )}
                >
                  {lastRound.payout > lastRound.stake ? "+" : ""}
                  {formatCoins(lastRound.payout - lastRound.stake)}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      }
    >
      <PlinkoCanvas
        rows={rows}
        buckets={multipliers.length}
        multipliers={multipliers}
        balls={balls}
        onLand={onLand}
        accent="#10D981"
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[#8F96B2]">
        <span className="flex items-center gap-1.5">
          <RotateCcw size={11} className="text-[#10D981]" /> RTP 99% · CSPRNG ·
          биномиальная сетка
        </span>
        <span className="num text-[#8F96B2]">
          Мин {formatCoins(min)} · Макс {formatCoins(max)} · в раунде{" "}
          {formatCoins(stakeTotal)}
        </span>
      </div>
    </GameShell>
  );
}

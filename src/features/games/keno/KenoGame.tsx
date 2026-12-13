import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GameShell } from "../GameShell";
import { BetPanel, Field } from "../BetPanel";
import { GAMES_BY_ID } from "@/data/games";
import { useStore } from "@/store/store";
import { shuffle } from "@/lib/rng";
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
  stake: number;
  multiplier: number;
  payout: number;
}

export function KenoGame() {
  const game = GAMES_BY_ID.keno;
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
  const [auto, setAuto] = useState(0);
  const [lastResult, setLastResult] = useState<Round | null>(null);
  const [history, setHistory] = useState<Round[]>([]);

  const timerRef = useRef<number>(0);
  const autoTimerRef = useRef<number>(0);
  const activeBetRef = useRef<string | null>(null);
  const autoRef = useRef(0);
  const revealingRef = useRef(false);
  const stakeRef = useRef(stake);
  stakeRef.current = stake;
  const picksRef = useRef(picks);
  picksRef.current = picks;
  const playRef = useRef<() => void>(() => {});

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (autoTimerRef.current) window.clearTimeout(autoTimerRef.current);
      autoRef.current = 0;
      if (activeBetRef.current) {
        useStore.getState().refundBet(activeBetRef.current);
        activeBetRef.current = null;
      }
    };
  }, []);

  const paytable = PAYTABLE[picks.length] ?? [];
  const maxPayout = useMemo(
    () => Math.max(...(paytable.length ? paytable : [1])) * stake,
    [paytable, stake],
  );

  const togglePick = (n: number) => {
    if (revealing || auto > 0) return;
    sfx.click();
    setPicks((p) => {
      if (p.includes(n)) return p.filter((x) => x !== n);
      if (p.length >= 10) return p;
      return [...p, n];
    });
  };

  const randomPicks = () => {
    if (revealing || auto > 0) return;
    const count = Math.max(1, Math.min(10, picks.length || 5));
    const all = shuffle(Array.from({ length: POOL }, (_, i) => i + 1));
    setPicks(all.slice(0, count).sort((a, b) => a - b));
    sfx.coin();
  };

  const play = () => {
    const roundPicks = [...picksRef.current];
    if (revealingRef.current || roundPicks.length === 0) return;
    const roundStake = stakeRef.current;
    if (roundStake > useStore.getState().balance) {
      autoRef.current = 0;
      setAuto(0);
      pushToast({ title: "Недостаточно монет", variant: "lose" });
      sfx.error();
      return;
    }
    const res = startBet(game.id, roundStake);
    if (!res.ok || !res.betId) {
      autoRef.current = 0;
      setAuto(0);
      return;
    }
    const betId = res.betId;
    const roundPaytable = PAYTABLE[roundPicks.length] ?? [];

    activeBetRef.current = betId;
    revealingRef.current = true;
    setRevealing(true);
    setLastResult(null);
    setDrawn([]);
    sfx.bet();

    const all = shuffle(Array.from({ length: POOL }, (_, i) => i + 1));
    const result = all.slice(0, DRAWS);
    const hits = roundPicks.filter((p) => result.includes(p)).length;
    const multiplier = roundPaytable[hits] ?? 0;
    const payout = Math.round(roundStake * multiplier * 100) / 100;

    let i = 0;
    const reveal = () => {
      if (i >= result.length) {
        timerRef.current = 0;
        activeBetRef.current = null;
        revealingRef.current = false;
        setRevealing(false);
        finishBet(betId, {
          payout,
          multiplier: multiplier || 0,
          meta: { picks: roundPicks.length, hits },
        });
        const round: Round = {
          id: betId,
          picks: roundPicks,
          drawn: result,
          hits,
          stake: roundStake,
          multiplier,
          payout,
        };
        setLastResult(round);
        setHistory((h) => [round, ...h].slice(0, 20));
        if (payout > 0) {
          if (multiplier >= 10) sfx.jackpot();
          else sfx.bigWin();
          pushToast({
            title: `${hits} ${hits === 1 ? "попадание" : "попаданий"} из ${roundPicks.length}`,
            description: `${formatMultiplier(multiplier)} · +${formatCoins(payout)}`,
            variant: "win",
            amount: payout,
          });
        } else {
          sfx.lose();
        }

        if (autoRef.current > 0) {
          autoRef.current -= 1;
          setAuto(autoRef.current);
          if (autoRef.current > 0) {
            autoTimerRef.current = window.setTimeout(() => {
              autoTimerRef.current = 0;
              if (
                picksRef.current.length > 0 &&
                useStore.getState().balance >= stakeRef.current
              ) {
                playRef.current();
              } else {
                autoRef.current = 0;
                setAuto(0);
                pushToast({
                  title: "Авто-ставка остановлена",
                  variant: "lose",
                });
              }
            }, 380);
          }
        }
        return;
      }
      setDrawn((d) => [...d, result[i]]);
      sfx.tick();
      i++;
      timerRef.current = window.setTimeout(reveal, 165);
    };
    timerRef.current = window.setTimeout(reveal, 200);
  };
  playRef.current = play;

  const startAuto = (count: number) => {
    if (revealingRef.current || picks.length === 0 || stake > balance) return;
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
      if (
        !revealingRef.current &&
        autoRef.current === 0 &&
        picksRef.current.length > 0
      ) {
        playRef.current();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const clear = () => {
    if (revealing || auto > 0) return;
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
                  ? "border-jade-400/35 bg-jade-400/10 text-jade-300"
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
            Выберите от 1 до 10 чисел из 40. Розыгрыш открывает 10 шаров. Чем
            больше попаданий — тем выше множитель по таблице выплат (RTP ≈
            96.2–97.5% в зависимости от числа выбранных ячеек).
          </p>
          <div className="rounded-xl border border-gold-400/15 bg-black/30 p-3">
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-gold-300/65">
              Таблица выплат · выбрано {picks.length || "—"}
            </p>
            <div className="flex flex-wrap gap-1">
              {(paytable.length ? paytable : [0, 1]).map((m, hits) => (
                <span
                  key={hits}
                  className={cn(
                    "num rounded px-1.5 py-0.5 text-[10.5px] font-semibold",
                    hitCount === hits && drawn.length > 0
                      ? "bg-jade-400/20 text-jade-300"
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
            locked={revealing || auto > 0}
            disabled={stake > balance || revealing}
            footer={
              <>
                <div className="mb-2 grid grid-cols-2 divide-x divide-gold-400/15 border-y border-gold-400/15 py-2">
                  <div className="pr-2.5">
                    <p className="text-[10px] uppercase tracking-wider text-white/35">
                      Выбрано
                    </p>
                    <p className="num text-[13px] font-bold text-white">
                      {picks.length} / 10
                    </p>
                  </div>
                  <div className="pl-2.5">
                    <p className="text-[10px] uppercase tracking-wider text-white/35">
                      Макс. выигрыш
                    </p>
                    <p className="num text-[13px] font-bold text-gold-300">
                      {formatCoins(maxPayout)}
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
                    disabled={revealing || picks.length === 0 || stake > balance}
                    className="btn-primary tap w-full py-3.5 text-[15px] sm:py-3"
                  >
                    {revealing ? (
                      "Розыгрыш…"
                    ) : (
                      <>
                        <Sparkles size={16} /> Играть · {formatCoins(stake)}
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
                      disabled={
                        revealing || picks.length === 0 || stake > balance || auto > 0
                      }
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
            <Field label="Быстрый выбор">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={revealing || auto > 0}
                  onClick={randomPicks}
                  className="tap btn-soft py-2 text-[11.5px]"
                >
                  <Wand2 size={13} /> Случайно
                </button>
                <button
                  type="button"
                  disabled={revealing || auto > 0}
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
                    disabled={revealing || auto > 0}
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
                      "tap h-9 num rounded-lg border text-[11px] font-bold",
                      picks.length === n
                        ? "border-gold-400/60 bg-gold-400/15 text-gold-200"
                        : "border-white/[0.08] bg-white/[0.03] text-white/45 hover:text-white",
                    )}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </Field>
            {drawn.length > 0 && (
              <div className="border-t border-gold-400/15 pt-2.5 text-[11.5px]">
                <div className="flex items-center justify-between">
                  <span className="text-white/35">Попаданий</span>
                  <span className="num font-bold text-white/85">
                    {hitCount}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between">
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
      <div className="rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#1B1E2B] via-[#13151F] to-[#0D0F17] p-2.5 sm:p-5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 sm:mb-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FFA200] sm:text-[10.5px]">
              LUMEN CASINO · KENO 1–40
            </p>
            <p className="text-[11.5px] text-white/60 sm:text-[12.5px]">
              {picks.length === 0
                ? "Выберите от 1 до 10 шаров на поле"
                : `${picks.length} выбрано · ${DRAWS} шаров в розыгрыше`}
            </p>
          </div>
          <div className="flex items-center gap-3 text-[12px]">
            <span className="text-white/50">
              Попадания:{" "}
              <strong className="num text-[#10D981]">{hitCount}</strong>
            </span>
            {lastResult && (
              <strong
                className={cn(
                  "num",
                  lastResult.payout > 0 ? "text-[#FFA200]" : "text-white/45",
                )}
              >
                {lastResult.payout > 0
                  ? `+${formatCoins(lastResult.payout)}`
                  : "Без выигрыша"}
              </strong>
            )}
          </div>
        </div>

        {/* Live Drawn Spheres Tray */}
        <div className="mb-2 rounded-xl border border-white/[0.08] bg-[#0D0F17] px-2.5 py-1.5 sm:mb-3 sm:px-3 sm:py-2.5">
          <div className="mb-1 flex items-center justify-between text-[9.5px] font-bold uppercase tracking-[0.18em] text-[#FFA200]/75 sm:mb-1.5 sm:text-[10px]">
            <span>Лоток выпавших шаров</span>
            <span className="num text-white/45">{drawn.length} / {DRAWS}</span>
          </div>
          <div className="grid grid-cols-10 gap-1 sm:gap-1.5">
            {Array.from({ length: DRAWS }, (_, idx) => {
              const ball = drawn[idx];
              const isHit = ball !== undefined && picks.includes(ball);
              return (
                <div
                  key={idx}
                  className="grid aspect-square place-items-center"
                >
                  {ball !== undefined ? (
                    <motion.span
                      initial={{ scale: 0.4, opacity: 0, y: -6 }}
                      animate={{ scale: 1, opacity: 1, y: 0 }}
                      transition={{ type: "spring", stiffness: 360, damping: 20 }}
                      className={cn(
                        "num grid h-full w-full max-w-[30px] place-items-center rounded-full border text-[10.5px] font-extrabold shadow-inner",
                        isHit
                          ? "border-[#10D981] text-[#041810]"
                          : "border-[#FFA200]/45 text-white",
                      )}
                      style={{
                        background: isHit
                          ? "radial-gradient(circle at 32% 28%, #9BF6D1, #10D981 58%, #047857 100%)"
                          : "radial-gradient(circle at 32% 28%, #343A4F, #202434 65%, #12141E 100%)",
                      }}
                    >
                      {ball}
                    </motion.span>
                  ) : (
                    <span className="h-5 w-5 rounded-full border border-white/[0.08] bg-[#171A26]" />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 1-40 Casino Board */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#0D0F17] p-1.5 sm:p-3.5">
          <div className="grid grid-cols-8 gap-1 sm:gap-2">
            {Array.from({ length: POOL }, (_, i) => i + 1).map((n) => {
              const picked = picks.includes(n);
              const isDrawn = drawn.includes(n);
              const isHit = picked && isDrawn;
              return (
                <motion.button
                  key={n}
                  type="button"
                  onClick={() => togglePick(n)}
                  disabled={revealing || auto > 0}
                  whileTap={{ scale: 0.92 }}
                  animate={isDrawn ? { scale: [1, 1.12, 1] } : {}}
                  transition={{ duration: 0.28 }}
                  className={cn(
                    "tap keno-cell num relative grid aspect-square place-items-center rounded-xl border text-[12px] font-extrabold sm:text-[13.5px]",
                    isHit
                      ? "border-[#10D981] bg-[#10D981] text-[#04140D] shadow-[0_0_20px_-2px_rgba(16,217,129,0.75)]"
                      : isDrawn
                        ? "border-indigo-400/65 bg-[#2A3052] text-indigo-100 shadow-[0_0_14px_-4px_rgba(129,140,248,0.5)]"
                        : picked
                          ? "border-[#FFA200] bg-[#FFA200] text-[#1A1102] shadow-[0_0_14px_-4px_rgba(255,162,0,0.65)]"
                          : "border-white/[0.08] bg-[#1B1E2B] text-white/65 hover:border-[#FFA200]/45 hover:text-white",
                  )}
                  aria-pressed={picked}
                  aria-label={`Число ${n}`}
                >
                  {n}
                  {isHit && (
                    <motion.span
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="absolute -right-0.5 -top-0.5 grid h-3.5 w-3.5 place-items-center rounded-full border border-[#04140D]/30 bg-[#FFA200] text-[8px] font-black text-[#1A1102]"
                    >
                      ✓
                    </motion.span>
                  )}
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Коэффициенты выплат для текущего выбора */}
        {paytable.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {paytable.map((mult, h) => {
              if (mult <= 0 && h < paytable.length - 1 && picks.length > 4)
                return null;
              const isCurrent = hitCount === h && drawn.length > 0;
              return (
                <span
                  key={h}
                  className={cn(
                    "num rounded-lg border px-2 py-1 text-[10.5px] font-bold transition-colors",
                    isCurrent
                      ? "border-[#10D981]/60 bg-[#10D981]/15 text-[#10D981]"
                      : "border-white/[0.08] bg-[#1B1E2B] text-white/60",
                  )}
                >
                  {h}× · {formatMultiplier(mult)}
                </span>
              );
            })}
          </div>
        )}

        <AnimatePresence>
          {lastResult && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className={cn(
                "mt-3 flex items-center justify-between rounded-xl border px-3.5 py-2.5",
                lastResult.payout > 0
                  ? "border-jade-400/35 bg-jade-500/10"
                  : "border-gold-400/15 bg-black/35",
              )}
            >
              <div>
                <p
                  className={cn(
                    "text-[12.5px] font-bold",
                    lastResult.payout > 0 ? "text-jade-300" : "text-white/60",
                  )}
                >
                  {lastResult.hits} из {lastResult.picks.length} ·{" "}
                  {formatMultiplier(lastResult.multiplier)}
                </p>
                <p className="text-[10.5px] text-white/35">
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
                  lastResult.payout > 0 ? "text-jade-300" : "text-white/35",
                )}
              >
                {lastResult.payout > 0
                  ? `+${formatCoins(lastResult.payout)}`
                  : `−${formatCoins(lastResult.stake)}`}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </GameShell>
  );
}

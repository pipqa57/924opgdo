import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GameShell } from "../GameShell";
import { BetPanel, Field } from "../BetPanel";
import { GAMES_BY_ID } from "@/data/games";
import { useStore } from "@/store/store";
import { randomInt, shuffle } from "@/lib/rng";
import { cn, formatCoins, formatMultiplier } from "@/lib/format";
import { sfx } from "@/lib/sound";
import { Gem, HandCoins, RotateCcw, Shuffle } from "lucide-react";

const SIZE = 5;
const CELLS = SIZE * SIZE;
const HOUSE = 0.99;

export function minesMultiplier(mines: number, opened: number) {
  if (opened === 0) return 1;
  const safe = CELLS - mines;
  let p = 1;
  for (let i = 0; i < opened; i++) {
    p *= (safe - i) / (CELLS - i);
  }
  return Math.floor((HOUSE / p) * 100) / 100;
}

/** Граничный SVG-изумруд для безопасных клеток. */
function VaultGemIcon() {
  return (
    <svg viewBox="0 0 36 36" className="h-7 w-7 drop-shadow-[0_0_10px_rgba(0,229,138,0.65)]" aria-hidden="true">
      <polygon points="10,5 26,5 32,14 18,32 4,14" fill="#00C97A" stroke="#B9FFE3" strokeWidth="1.2" />
      <polygon points="10,5 26,5 22,14 14,14" fill="#7BF0C0" opacity="0.85" />
      <polygon points="14,14 22,14 18,32" fill="#009D61" />
      <polygon points="4,14 14,14 18,32" fill="#00E58A" opacity="0.7" />
    </svg>
  );
}

/** Латунный детонатор мины. */
function VaultMineIcon({ exploded }: { exploded: boolean }) {
  return (
    <svg viewBox="0 0 36 36" className={cn("h-7 w-7", exploded && "drop-shadow-[0_0_12px_rgba(244,63,94,0.85)]")} aria-hidden="true">
      <circle cx="18" cy="19" r="9" fill={exploded ? "#FB7185" : "#9F1239"} stroke="#FBF0D1" strokeWidth="1" />
      <path d="M18 6 V11 M18 27 V32 M5 19 H10 M26 19 H31 M9 10 L12 13 M24 25 L27 28 M27 10 L24 13 M12 25 L9 28" stroke="#E5BF73" strokeWidth="2" strokeLinecap="round" />
      <circle cx="15" cy="16" r="2.5" fill="#FFFDF5" opacity="0.6" />
    </svg>
  );
}

export function MinesGame() {
  const game = GAMES_BY_ID.mines;
  const balance = useStore((s) => s.balance);
  const startBet = useStore((s) => s.startBet);
  const finishBet = useStore((s) => s.finishBet);
  const pushToast = useStore((s) => s.pushToast);

  const [stake, setStake] = useState(100);
  const [mines, setMines] = useState(3);
  const [active, setActive] = useState(false);
  const [mineMap, setMineMap] = useState<Set<number>>(new Set());
  const [opened, setOpened] = useState<number[]>([]);
  const [betId, setBetId] = useState<string | null>(null);
  const [exploded, setExploded] = useState<number | null>(null);
  const [cashedOut, setCashedOut] = useState<number | null>(null);
  const [revealAll, setRevealAll] = useState(false);

  const activeBetRef = useRef<{ betId: string; active: boolean }>({
    betId: "",
    active: false,
  });
  const roundStakeRef = useRef(stake);

  useEffect(() => {
    return () => {
      if (activeBetRef.current.active && activeBetRef.current.betId) {
        useStore.getState().refundBet(activeBetRef.current.betId);
        activeBetRef.current = { betId: "", active: false };
      }
    };
  }, []);

  const mock =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("mock") === "1";
  const mockOpened = useMemo(() => (mock ? [0, 1, 5, 6, 12, 18] : []), [mock]);
  const mockMines = useMemo(
    () => (mock ? new Set([3, 7, 9, 14, 21]) : new Set<number>()),
    [mock],
  );
  const openedShown = opened.length || !mock ? opened : mockOpened;

  const currentMultiplier = useMemo(
    () => minesMultiplier(mines, opened.length),
    [mines, opened.length],
  );
  const nextMultiplier = useMemo(
    () => minesMultiplier(mines, opened.length + 1),
    [mines, opened.length],
  );
  const upcomingSteps = useMemo(
    () =>
      Array.from({ length: 4 }, (_, idx) => {
        const step = opened.length + idx + 1;
        if (step > CELLS - mines) return null;
        return { step, mult: minesMultiplier(mines, step) };
      }).filter(Boolean) as { step: number; mult: number }[],
    [mines, opened.length],
  );

  const activeStake = active ? roundStakeRef.current : stake;
  const cashValue = Math.round(activeStake * currentMultiplier * 100) / 100;
  const shownMultiplier = minesMultiplier(mines, openedShown.length);
  const shownCash = Math.round(activeStake * shownMultiplier * 100) / 100;
  const safeLeft = CELLS - mines - opened.length;

  const start = () => {
    if (active) return;
    if (stake > balance) {
      pushToast({ title: "Недостаточно монет", variant: "lose" });
      sfx.error();
      return;
    }
    const res = startBet(game.id, stake);
    if (!res.ok || !res.betId) return;
    roundStakeRef.current = stake;
    const positions = shuffle(Array.from({ length: CELLS }, (_, i) => i));
    setMineMap(new Set(positions.slice(0, mines)));
    setOpened([]);
    setExploded(null);
    setCashedOut(null);
    setRevealAll(false);
    setBetId(res.betId);
    setActive(true);
    activeBetRef.current = { betId: res.betId, active: true };
    sfx.bet();
  };

  const openCell = (index: number) => {
    if (!active || opened.includes(index) || exploded !== null || !betId)
      return;
    const roundStake = roundStakeRef.current;
    if (mineMap.has(index)) {
      setExploded(index);
      setActive(false);
      setRevealAll(true);
      activeBetRef.current = { betId: "", active: false };
      finishBet(betId, {
        payout: 0,
        multiplier: 0,
        meta: { mines, opened: opened.length },
      });
      sfx.explosion();
      pushToast({
        title: "Мина!",
        description: `Потеряно ${formatCoins(roundStake)} · открыто ${opened.length}`,
        variant: "lose",
      });
      return;
    }
    const next = [...opened, index];
    setOpened(next);
    sfx.reveal();
    if (next.length === CELLS - mines) {
      const m = minesMultiplier(mines, next.length);
      const payout = Math.round(roundStake * m * 100) / 100;
      activeBetRef.current = { betId: "", active: false };
      finishBet(betId, {
        payout,
        multiplier: m,
        meta: { mines, opened: next.length },
      });
      setActive(false);
      setRevealAll(true);
      setCashedOut(payout);
      sfx.jackpot();
      pushToast({
        title: "Идеальная игра!",
        description: `Все безопасные клетки открыты — ${formatMultiplier(m)}`,
        variant: "win",
        amount: payout,
      });
      return;
    }
    if (next.length >= 4) sfx.coin();
  };

  const openRandom = () => {
    if (!active) return;
    const remaining = Array.from({ length: CELLS }, (_, i) => i).filter(
      (i) => !opened.includes(i),
    );
    if (!remaining.length) return;
    openCell(remaining[randomInt(remaining.length)]);
  };

  const cashOut = () => {
    if (!active || !betId || opened.length === 0) return;
    const m = currentMultiplier;
    const payout = Math.round(roundStakeRef.current * m * 100) / 100;
    activeBetRef.current = { betId: "", active: false };
    finishBet(betId, {
      payout,
      multiplier: m,
      meta: { mines, opened: opened.length },
    });
    setActive(false);
    setCashedOut(payout);
    setRevealAll(true);
    sfx.cashout();
    pushToast({
      title: `Забрано на ${formatMultiplier(m)}`,
      description: `Выигрыш ${formatCoins(payout)}`,
      variant: "win",
      amount: payout,
    });
  };

  return (
    <GameShell
      game={game}
      history={
        <div className="flex flex-wrap gap-2 text-[12px] text-white/55">
          <span>Сейф 5×5</span>
          <span>· {mines} мин</span>
          <span>· {CELLS - mines} изумрудов</span>
          <span className="text-jade-300">· RTP 99%</span>
        </div>
      }
      info={
        <>
          <p>
            На поле 5×5 спрятано выбранное количество мин. Каждая безопасная
            клетка повышает множитель по гипергеометрической формуле: множитель
            = 0.99 / P(все открытые клетки безопасны).
          </p>
          <p>
            Забрать выигрыш можно после любого открытия. Попадание на мину
            обнуляет ставку.
          </p>
        </>
      }
      side={
        <>
          <BetPanel
            game={game}
            stake={stake}
            onStake={setStake}
            locked={active}
            disabled={stake > balance || active}
            title={active ? "Раунд идёт" : "Ставка"}
            footer={
              active ? (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={cashOut}
                    disabled={opened.length === 0}
                    className="btn-emerald tap w-full py-3.5 text-[15px]"
                  >
                    <HandCoins size={17} /> Забрать {formatCoins(cashValue)}
                  </button>
                  <button
                    type="button"
                    onClick={openRandom}
                    className="btn-ghost tap w-full py-2.5 text-[12.5px]"
                  >
                    <Shuffle size={14} /> Случайная клетка
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={start}
                  disabled={stake > balance}
                  className="btn-primary tap w-full py-3.5 text-[15px] sm:py-3"
                >
                  {cashedOut !== null || exploded !== null ? (
                    <>
                      <RotateCcw size={16} /> Новый раунд
                    </>
                  ) : (
                    <>
                      <Gem size={16} /> Начать игру
                    </>
                  )}
                </button>
              )
            }
          >
            <Field
              label="Количество мин"
              right={
                <span className="num text-[11px] font-bold text-ruby-400">
                  {mines}
                </span>
              }
            >
              <input
                type="range"
                min={1}
                max={24}
                step={1}
                value={mines}
                disabled={active}
                onChange={(e) => setMines(Number(e.target.value))}
                className="w-full"
                aria-label="Количество мин"
              />
              <div className="mt-1.5 grid grid-cols-6 gap-1">
                {[1, 3, 5, 10, 15, 24].map((m) => (
                  <button
                    key={m}
                    type="button"
                    disabled={active}
                    onClick={() => {
                      setMines(m);
                      sfx.click();
                    }}
                    className={cn(
                      "tap num h-9 rounded-md border text-[11px] font-bold disabled:opacity-40",
                      mines === m
                        ? "border-ruby-400/55 bg-ruby-500/15 text-ruby-300"
                        : "border-white/[0.08] bg-white/[0.03] text-white/55 hover:text-gold-100",
                    )}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </Field>

            <div className="grid grid-cols-2 divide-x divide-gold-400/15 border-y border-gold-400/15 py-2">
              <div className="pr-2">
                <p className="text-[10px] uppercase tracking-wider text-white/35">
                  Текущий
                </p>
                <p className="num text-[13px] font-bold text-jade-300">
                  {formatMultiplier(currentMultiplier)}
                </p>
              </div>
              <div className="pl-3">
                <p className="text-[10px] uppercase tracking-wider text-white/35">
                  Следующий
                </p>
                <p className="num text-[13px] font-bold text-gold-300">
                  {formatMultiplier(nextMultiplier)}
                </p>
              </div>
            </div>
          </BetPanel>

          <div className="surface p-4 text-[12px]">
            <div className="flex items-center justify-between">
              <span className="text-white/40">Ставка</span>
              <span className="num font-bold text-[#FFA200]">
                {formatCoins(activeStake)}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between">
              <span className="text-white/40">К выплате</span>
              <span className="num font-bold text-jade-300">
                {formatCoins(cashValue)}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between">
              <span className="text-white/40">Безопасных клеток</span>
              <span className="num font-bold text-white/85">
                {Math.max(0, safeLeft)}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between">
              <span className="text-white/40">Открыто</span>
              <span className="num font-bold text-white/85">
                {opened.length}
              </span>
            </div>
          </div>
        </>
      }
    >
      <div className="mx-auto max-w-[520px] px-0 py-0.5 sm:py-2">
        <div className="mb-1.5 flex items-center justify-between px-1 sm:mb-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-gold-300/60 sm:text-[11px]">
              Множитель
            </p>
            <p className="num font-display text-2xl font-extrabold text-jade-300 sm:text-3xl">
              {formatMultiplier(
                opened.length ? currentMultiplier : shownMultiplier,
              )}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-gold-300/60 sm:text-[11px]">
              Выплата
            </p>
            <p className="num font-display text-2xl font-extrabold text-gold-200 sm:text-3xl">
              {formatCoins(opened.length ? cashValue : shownCash)}
            </p>
          </div>
        </div>

        {/* Линия следующих шагов */}
        <div className="mb-2 grid grid-cols-4 divide-x divide-gold-400/15 border-y border-gold-400/15 py-1 text-center sm:mb-3 sm:py-1.5">
          {upcomingSteps.map((s, idx) => (
            <div key={s.step} className="px-1">
              <p className="text-[9.5px] uppercase tracking-wider text-white/35">
                Шаг {s.step}
              </p>
              <p
                className={cn(
                  "num text-[11.5px] font-bold sm:text-[12px]",
                  idx === 0 ? "text-gold-200" : "text-white/65",
                )}
              >
                {formatMultiplier(s.mult)}
              </p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#1B1E2B] to-[#13151F] p-1.5 sm:p-3.5">
          <div className="grid grid-cols-5 gap-1.5 min-[360px]:gap-1.5 sm:gap-2.5">
            {Array.from({ length: CELLS }).map((_, i) => {
              const isOpened = openedShown.includes(i);
              const isMine = mineMap.has(i) || mockMines.has(i);
              const isExploded = exploded === i;
              const showMine = revealAll && isMine;
              const showGem = isOpened;
              return (
                <motion.button
                  key={i}
                  type="button"
                  disabled={!active || isOpened}
                  onClick={() => openCell(i)}
                  whileHover={
                    active && !isOpened ? { scale: 1.04, y: -2 } : undefined
                  }
                  whileTap={active && !isOpened ? { scale: 0.96 } : undefined}
                  animate={isExploded ? { scale: [1, 1.12, 0.98] } : {}}
                  className={cn(
                    "tap mines-tile relative grid aspect-square place-items-center rounded-xl border transition-colors",
                    showGem
                      ? "border-[#10D981]/70 bg-gradient-to-br from-[#10D981]/25 to-[#065F46]/30 shadow-[0_0_22px_-6px_rgba(16,217,129,0.5)]"
                      : showMine
                        ? isExploded
                          ? "border-rose-400/80 bg-gradient-to-br from-rose-500/45 to-rose-800/35 shadow-[0_0_24px_-6px_rgba(244,63,94,0.75)]"
                          : "border-rose-400/35 bg-rose-500/12 opacity-80"
                        : active
                          ? "border-white/[0.12] bg-[#232738] text-white/35 hover:border-[#FFA200]/55 hover:bg-[#2A2F42]"
                          : "border-white/[0.08] bg-[#181B28] text-white/25",
                    active && !isOpened && "cursor-pointer",
                  )}
                  aria-label={`Клетка ${i + 1}`}
                >
                  <AnimatePresence mode="wait">
                    {showGem && (
                      <motion.span
                        key="gem"
                        initial={{ scale: 0, rotate: -30, opacity: 0 }}
                        animate={{ scale: 1, rotate: 0, opacity: 1 }}
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 20,
                        }}
                        className="grid place-items-center"
                      >
                        <VaultGemIcon />
                      </motion.span>
                    )}
                    {showMine && (
                      <motion.span
                        key="mine"
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{
                          type: "spring",
                          stiffness: 500,
                          damping: 16,
                        }}
                        className="grid place-items-center"
                      >
                        <VaultMineIcon exploded={isExploded} />
                      </motion.span>
                    )}
                    {!showGem && !showMine && (
                      <motion.span
                        key="closed"
                        className="num text-[11px] font-bold text-gold-300/25"
                      >
                        {i + 1}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>
              );
            })}
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-gold-400/15 px-1 pt-2.5 text-[11.5px] text-white/50">
          <span>
            {active
              ? `Открыто ${opened.length} · следующая даст ${formatMultiplier(nextMultiplier)}`
              : cashedOut !== null
                ? `Забрано ${formatCoins(cashedOut)}`
                : exploded !== null
                  ? "Мина сработала — осмотрите поле и начните заново"
                  : "Выберите количество мин и откройте безопасные ячейки"}
          </span>
          <span className="num font-bold text-gold-300">
            {formatMultiplier(currentMultiplier)}
          </span>
        </div>
      </div>
    </GameShell>
  );
}

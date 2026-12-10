import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GameShell } from "../GameShell";
import { BetPanel, Field, OptionRow, useStakeBounds } from "../BetPanel";
import { GAMES_BY_ID } from "@/data/games";
import { useStore } from "@/store/store";
import { shuffle } from "@/lib/rng";
import { cn, formatCoins, formatMultiplier } from "@/lib/format";
import { sfx } from "@/lib/sound";
import { Bomb, Gem, HandCoins, RotateCcw } from "lucide-react";

const SIZE = 5;
const CELLS = SIZE * SIZE;
const HOUSE = 0.99;

function comb(n: number, k: number) {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1);
  return r;
}

/** Множитель после k безопасных открытий при m минах — честная гипергеометрия. */
export function minesMultiplier(mines: number, opened: number) {
  if (opened === 0) return 1;
  const safe = CELLS - mines;
  let p = 1;
  for (let i = 0; i < opened; i++) {
    p *= (safe - i) / (CELLS - i);
  }
  return Math.floor((HOUSE / p) * 100) / 100;
}

export function MinesGame() {
  const game = GAMES_BY_ID.mines;
  const { max } = useStakeBounds(game);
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

  // ?mock=1 — витрина: показываем открытые клетки без списания ставки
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
  const cashValue = Math.round(stake * currentMultiplier * 100) / 100;
  const shownMultiplier = minesMultiplier(mines, openedShown.length);
  const shownCash = Math.round(stake * shownMultiplier * 100) / 100;
  const safeLeft = CELLS - mines - opened.length;

  const reset = () => {
    setActive(false);
    setOpened([]);
    setMineMap(new Set());
    setExploded(null);
    setCashedOut(null);
    setBetId(null);
    setRevealAll(false);
  };

  const start = () => {
    if (active) return;
    if (stake > balance) {
      pushToast({ title: "Недостаточно монет", variant: "lose" });
      sfx.error();
      return;
    }
    const res = startBet(game.id, stake);
    if (!res.ok || !res.betId) return;
    const positions = shuffle(Array.from({ length: CELLS }, (_, i) => i));
    setMineMap(new Set(positions.slice(0, mines)));
    setOpened([]);
    setExploded(null);
    setCashedOut(null);
    setRevealAll(false);
    setBetId(res.betId);
    setActive(true);
    sfx.bet();
  };

  const openCell = (index: number) => {
    if (!active || opened.includes(index) || exploded !== null || !betId)
      return;
    if (mineMap.has(index)) {
      setExploded(index);
      setActive(false);
      setRevealAll(true);
      finishBet(betId, {
        payout: 0,
        multiplier: 0,
        meta: { mines, opened: opened.length },
      });
      sfx.explosion();
      pushToast({
        title: "Мина!",
        description: `Потеряно ${formatCoins(stake)} · открыто ${opened.length}`,
        variant: "lose",
      });
      window.setTimeout(reset, 2400);
      return;
    }
    const next = [...opened, index];
    setOpened(next);
    sfx.reveal();
    if (next.length === CELLS - mines) {
      // все безопасные клетки открыты — автовыплата максимума
      const m = minesMultiplier(mines, next.length);
      const payout = Math.round(stake * m * 100) / 100;
      finishBet(betId, {
        payout,
        multiplier: m,
        meta: { mines, opened: next.length },
      });
      setActive(false);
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

  const cashOut = () => {
    if (!active || !betId || opened.length === 0) return;
    const m = currentMultiplier;
    const payout = Math.round(stake * m * 100) / 100;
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
        <div className="flex flex-wrap gap-1.5">
          <span className="chip">Поле 5×5</span>
          <span className="chip">{mines} мин</span>
          <span className="chip">{CELLS - mines} безопасных</span>
          <span className="chip">RTP 99%</span>
        </div>
      }
      info={
        <>
          <p>
            На поле 5×5 спрятано выбранное количество мин. Каждая безопасная
            клетка повышает множитель по точной гипергеометрической формуле:
            множитель = 0.99 / P(все открытые клетки безопасны).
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
            disabled={stake > balance}
            title={active ? "Раунд идёт" : "Ставка"}
            footer={
              active ? (
                <button
                  type="button"
                  onClick={cashOut}
                  disabled={opened.length === 0}
                  className="btn-gold w-full py-3.5 text-[15px]"
                >
                  <HandCoins size={17} /> Забрать {formatCoins(cashValue)}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={start}
                  disabled={stake > balance}
                  className="btn-primary tap w-full text-[15px] py-3.5 sm:py-3"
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
              <div className="mt-1 grid grid-cols-6 gap-1">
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
                      "num rounded-md border py-1 text-[10.5px] font-bold disabled:opacity-40",
                      mines === m
                        ? "border-ruby-400/45 bg-ruby-500/12 text-ruby-400"
                        : "border-white/[0.07] bg-white/[0.03] text-white/45 hover:text-white",
                    )}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </Field>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-white/[0.06] bg-black/25 px-2.5 py-2">
                <p className="text-[10px] uppercase tracking-wider text-white/30">
                  Текущий
                </p>
                <p className="num text-[13px] font-bold text-accent">
                  {formatMultiplier(currentMultiplier)}
                </p>
              </div>
              <div className="rounded-lg border border-white/[0.06] bg-black/25 px-2.5 py-2">
                <p className="text-[10px] uppercase tracking-wider text-white/30">
                  Следующий
                </p>
                <p className="num text-[13px] font-bold text-gold-300">
                  {formatMultiplier(nextMultiplier)}
                </p>
              </div>
            </div>
          </BetPanel>

          <div className="surface p-4">
            <div className="flex items-center justify-between text-[12px]">
              <span className="text-white/35">Ставка</span>
              <span className="num font-bold text-white/80">
                {formatCoins(stake)}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[12px]">
              <span className="text-white/35">К выплате</span>
              <span className="num font-bold text-jade-300">
                {formatCoins(cashValue)}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[12px]">
              <span className="text-white/35">Безопасных клеток</span>
              <span className="num font-bold text-white/80">
                {Math.max(0, safeLeft)}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[12px]">
              <span className="text-white/35">Открыто</span>
              <span className="num font-bold text-white/80">
                {opened.length}
              </span>
            </div>
          </div>
        </>
      }
    >
      <div className="mx-auto max-w-[520px] px-0 py-2">
        <div className="mb-3 flex items-center justify-between px-1">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/30">
              Множитель
            </p>
            <p className="num font-display text-3xl font-extrabold text-accent">
              {formatMultiplier(
                opened.length ? currentMultiplier : shownMultiplier,
              )}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/30">
              Выплата
            </p>
            <p className="num font-display text-3xl font-extrabold text-gold-300">
              {formatCoins(opened.length ? cashValue : shownCash)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-5 gap-1.5 min-[360px]:gap-2 sm:gap-2.5">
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
                  "mines-tile relative grid aspect-square place-items-center rounded-xl border text-xl transition-colors",
                  showGem
                    ? "border-jade-400/45 bg-gradient-to-br from-jade-500/25 to-jade-700/15"
                    : showMine
                      ? isExploded
                        ? "border-ruby-400/60 bg-gradient-to-br from-ruby-500/40 to-ruby-700/25"
                        : "border-ruby-400/25 bg-ruby-500/10"
                      : "border-white/[0.08] text-white/15",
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
                      <Gem
                        size={26}
                        className="text-jade-300 drop-shadow-[0_0_10px_rgba(0,229,138,0.6)]"
                      />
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
                      <Bomb
                        size={26}
                        className={
                          isExploded ? "text-ruby-300" : "text-ruby-400/70"
                        }
                      />
                    </motion.span>
                  )}
                  {!showGem && !showMine && (
                    <motion.span
                      key="closed"
                      className="text-[11px] font-bold text-white/15"
                    >
                      {i + 1}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            );
          })}
        </div>

        <div className="mt-3 flex items-center justify-between rounded-xl border border-white/[0.06] bg-black/30 px-3 py-2">
          <span className="text-[11px] text-white/35">
            {active
              ? `Открыто ${opened.length} · следующая клетка даст ${formatMultiplier(nextMultiplier)}`
              : cashedOut !== null
                ? `Забрано ${formatCoins(cashedOut)}`
                : exploded !== null
                  ? "Мина сработала"
                  : "Выберите количество мин и начните игру"}
          </span>
          <span className="num text-[11px] font-bold text-white/50">
            {formatMultiplier(currentMultiplier)}
          </span>
        </div>
      </div>
    </GameShell>
  );
}

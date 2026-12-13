import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GameShell } from "../GameShell";
import { BetPanel, Field, OptionRow, useStakeBounds } from "../BetPanel";
import { GAMES_BY_ID } from "@/data/games";
import { useStore } from "@/store/store";
import { randomFloat } from "@/lib/rng";
import { cn, formatCoins, formatMultiplier } from "@/lib/format";
import { sfx } from "@/lib/sound";
import { Dices, TrendingUp, TrendingDown } from "lucide-react";

type Mode = "under" | "over";

interface Roll {
  id: string;
  value: number;
  target: number;
  stake: number;
  mode: Mode;
  win: boolean;
}

const RTP = 0.99;

const PIP_MAP: Record<number, [number, number][]> = {
  1: [[28, 28]],
  2: [
    [16, 16],
    [40, 40],
  ],
  3: [
    [16, 16],
    [28, 28],
    [40, 40],
  ],
  4: [
    [16, 16],
    [40, 16],
    [16, 40],
    [40, 40],
  ],
  5: [
    [16, 16],
    [40, 16],
    [28, 28],
    [16, 40],
    [40, 40],
  ],
  6: [
    [16, 14],
    [40, 14],
    [16, 28],
    [40, 28],
    [16, 42],
    [40, 42],
  ],
};

function DieFace({
  pips,
  dark,
  rolling,
}: {
  pips: number;
  dark?: boolean;
  rolling: boolean;
}) {
  const coords = PIP_MAP[Math.min(6, Math.max(1, pips))];
  return (
    <motion.div
      animate={
        rolling
          ? { rotate: [0, -18, 18, -10, 0], scale: [1, 1.08, 0.94, 1.04, 1] }
          : { rotate: dark ? 6 : -6, scale: 1 }
      }
      transition={
        rolling
          ? { duration: 0.35, repeat: Infinity }
          : { type: "spring", stiffness: 300, damping: 20 }
      }
      className="h-14 w-14 sm:h-16 sm:w-16"
    >
      <svg viewBox="0 0 56 56" className="h-full w-full drop-shadow-xl" aria-hidden="true">
        <rect
          x="2"
          y="2"
          width="52"
          height="52"
          rx="12"
          fill={dark ? "#1B1E2B" : "#FFF8EA"}
          stroke="#FFA200"
          strokeWidth="1.8"
        />
        {coords.map(([cx, cy], idx) => (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r="4.2"
            fill={dark ? "#FBF0D1" : "#1A1308"}
          />
        ))}
      </svg>
    </motion.div>
  );
}

export function DiceGame() {
  const game = GAMES_BY_ID.dice;
  const { max } = useStakeBounds(game);
  const balance = useStore((s) => s.balance);
  const startBet = useStore((s) => s.startBet);
  const finishBet = useStore((s) => s.finishBet);
  const pushToast = useStore((s) => s.pushToast);

  const [stake, setStake] = useState(100);
  const [mode, setMode] = useState<Mode>("under");
  const [target, setTarget] = useState(50);
  const [targetInput, setTargetInput] = useState("50.00");
  const [rolling, setRolling] = useState(false);
  const [auto, setAuto] = useState(0);
  const mock =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("mock") === "1";
  const [value, setValue] = useState(mock ? 23.47 : 50);
  const [last, setLast] = useState<Roll | null>(null);
  const [history, setHistory] = useState<Roll[]>([]);
  const [payout, setPayout] = useState(0);

  const rafRef = useRef(0);
  const autoTimerRef = useRef(0);
  const activeBetRef = useRef<string | null>(null);
  const autoRef = useRef(0);
  const rollingRef = useRef(false);
  const stakeRef = useRef(stake);
  stakeRef.current = stake;
  const valueRef = useRef(value);
  valueRef.current = value;
  const targetRef = useRef(target);
  targetRef.current = target;
  const modeRef = useRef(mode);
  modeRef.current = mode;

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (autoTimerRef.current) window.clearTimeout(autoTimerRef.current);
      autoRef.current = 0;
      if (activeBetRef.current) {
        useStore.getState().refundBet(activeBetRef.current);
        activeBetRef.current = null;
      }
    };
  }, []);

  const winChance = useMemo(
    () => (mode === "under" ? target : 100 - target),
    [mode, target],
  );
  const multiplier = useMemo(() => {
    const chance = winChance / 100;
    if (chance <= 0) return 0;
    return Math.max(1.01, Math.floor((RTP / chance) * 1000) / 1000);
  }, [winChance]);
  const potential = Math.round(stake * multiplier * 100) / 100;

  const applyTarget = (v: number) => {
    const clamped = Math.min(98, Math.max(2, Math.round(v * 2) / 2));
    setTarget(clamped);
    setTargetInput(clamped.toFixed(2));
  };

  const flip = () => {
    const flipped = 100 - target;
    setMode((m) => (m === "under" ? "over" : "under"));
    setTarget(flipped);
    setTargetInput(flipped.toFixed(2));
    sfx.click();
  };

  const rollRef = useRef<() => void>(() => {});

  const roll = () => {
    if (rollingRef.current) return;
    const roundStake = stakeRef.current;
    const currentBalance = useStore.getState().balance;
    if (roundStake > currentBalance) {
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
    const roundTarget = targetRef.current;
    const roundMode = modeRef.current;
    const roundChance = roundMode === "under" ? roundTarget : 100 - roundTarget;
    const roundMultiplier =
      roundChance <= 0
        ? 0
        : Math.max(1.01, Math.floor((RTP / (roundChance / 100)) * 1000) / 1000);
    const roundPotential = Math.round(roundStake * roundMultiplier * 100) / 100;
    activeBetRef.current = betId;
    rollingRef.current = true;
    setRolling(true);
    setPayout(0);
    sfx.bet();

    const result = Math.round(randomFloat() * 10000) / 100;
    const win = roundMode === "under" ? result < roundTarget : result > roundTarget;
    const startValue = valueRef.current;
    const start = performance.now();
    const duration = 680;

    const animate = () => {
      const t = Math.min(1, (performance.now() - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(startValue + (result - startValue) * eased);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(animate);
        return;
      }
      rafRef.current = 0;
      activeBetRef.current = null;
      rollingRef.current = false;
      setValue(result);
      setRolling(false);
      const winAmount = win ? roundPotential : 0;
      finishBet(betId, {
        payout: winAmount,
        multiplier: win ? roundMultiplier : 0,
        meta: { target: roundTarget, mode: roundMode, result },
      });
      const entry: Roll = {
        id: betId,
        value: result,
        target: roundTarget,
        stake: roundStake,
        mode: roundMode,
        win,
      };
      setLast(entry);
      setHistory((h) => [entry, ...h].slice(0, 24));
      setPayout(winAmount);
      if (win) {
        if (roundMultiplier >= 5) sfx.bigWin();
        else sfx.win();
      } else {
        sfx.lose();
      }

      if (autoRef.current > 0) {
        autoRef.current -= 1;
        setAuto(autoRef.current);
        if (autoRef.current > 0) {
          autoTimerRef.current = window.setTimeout(() => {
            autoTimerRef.current = 0;
            if (useStore.getState().balance >= stakeRef.current) {
              rollRef.current();
            } else {
              autoRef.current = 0;
              setAuto(0);
              pushToast({
                title: "Авто-ставка остановлена: недостаточно монет",
                variant: "lose",
              });
            }
          }, 300);
        }
      }
    };
    rafRef.current = requestAnimationFrame(animate);
  };
  rollRef.current = roll;

  const startAuto = (count: number) => {
    if (rollingRef.current || stake > balance) return;
    if (autoTimerRef.current) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = 0;
    }
    autoRef.current = count;
    setAuto(count);
    rollRef.current();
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
      if (!rollingRef.current && autoRef.current === 0) {
        rollRef.current();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const dieA = (Math.floor(value) % 6) + 1;
  const dieB = (Math.floor(value * 100) % 6) + 1;

  const caliperRuler = (
    <div className="relative mt-3 h-14 overflow-hidden rounded-xl border border-white/[0.1] bg-[#0D0F17] sm:mt-5 sm:h-20">
      <div
        className="absolute inset-y-0 bg-rose-500/12 transition-all duration-150"
        style={
          mode === "under"
            ? { left: `${target}%`, width: `${100 - target}%` }
            : { left: 0, width: `${target}%` }
        }
      />
      <div
        className="absolute inset-y-0 bg-gradient-to-b from-[#10D981]/35 to-[#10D981]/10 transition-all duration-150"
        style={
          mode === "under"
            ? { left: 0, width: `${target}%` }
            : { left: `${target}%`, width: `${100 - target}%` }
        }
      />
      {Array.from({ length: 21 }).map((_, i) => (
        <div
          key={i}
          className={cn(
            "absolute top-0 w-px",
            i % 5 === 0 ? "h-5 bg-[#FFA200]/45" : "h-2.5 bg-white/15",
          )}
          style={{ left: `${i * 5}%` }}
        />
      ))}
      <div
        className="absolute inset-y-0 w-0.5 bg-white/80"
        style={{ left: `${target}%` }}
      >
        <div className="absolute -top-0.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 bg-white" />
      </div>
      <motion.div
        className="absolute inset-y-0 w-[3px] bg-[#FFA200] shadow-[0_0_14px_rgba(255,162,0,0.95)]"
        style={{ left: `calc(${value}% - 1.5px)` }}
      >
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-md border border-[#FFC04D] bg-gradient-to-b from-[#FFC04D] to-[#E68A00] px-2.5 py-0.5 text-[11px] font-black text-[#181004] shadow-lg">
          {value.toFixed(2)}
        </div>
      </motion.div>
      <div className="absolute inset-x-0 bottom-1.5 flex justify-between px-2.5 text-[10px] font-semibold text-white/45">
        <span>0</span>
        <span>25</span>
        <span>50</span>
        <span>75</span>
        <span>100</span>
      </div>
    </div>
  );

  return (
    <GameShell
      game={game}
      history={
        <div className="flex flex-wrap gap-1.5">
          {history.length === 0 && (
            <span className="px-1 py-2 text-[12px] text-white/35">
              История бросков появится здесь
            </span>
          )}
          {history.slice(0, 16).map((h) => (
            <span
              key={h.id}
              className={cn(
                "num rounded-md border px-2 py-1 text-[11px] font-bold",
                h.win
                  ? "border-jade-400/35 bg-jade-400/10 text-jade-300"
                  : "border-white/[0.08] bg-white/[0.03] text-white/40",
              )}
            >
              {h.value.toFixed(2)}
            </span>
          ))}
        </div>
      }
      info={
        <>
          <p>
            Выберите диапазон выигрыша: «меньше» или «больше» порога.
            Вероятность победы равна ширине выбранного диапазона, множитель
            рассчитывается как 99% / вероятность — RTP 99%.
          </p>
          <p>
            Результат — равномерное число от 0.00 до 100.00, полученное из
            CSPRNG с точностью до сотых.
          </p>
        </>
      }
      side={
        <>
          <BetPanel
            game={game}
            stake={stake}
            onStake={setStake}
            locked={rolling || auto > 0}
            disabled={stake > balance || rolling}
            footer={
              <>
                <div className="mb-2.5 grid grid-cols-2 divide-x divide-gold-400/15 border-y border-gold-400/15 py-2">
                  <div className="pr-2">
                    <p className="text-[10px] uppercase tracking-wider text-white/35">
                      Множитель
                    </p>
                    <p className="num text-[13px] font-bold text-jade-300">
                      {formatMultiplier(multiplier)}
                    </p>
                  </div>
                  <div className="pl-3">
                    <p className="text-[10px] uppercase tracking-wider text-white/35">
                      Потенциал
                    </p>
                    <p className="num text-[13px] font-bold text-gold-300">
                      {formatCoins(potential)}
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
                    onClick={roll}
                    disabled={rolling || stake > balance}
                    className="btn-primary tap w-full py-3.5 text-[15px] sm:py-3"
                  >
                    {rolling ? (
                      "Бросок…"
                    ) : (
                      <>
                        <Dices size={16} /> Бросить кости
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
                      disabled={rolling || stake > balance || auto > 0}
                      className="tap btn-soft h-9 py-2 text-[12px]"
                    >
                      Авто {n}
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 hidden text-center text-[10px] text-white/30 sm:block">
                  Пробел — быстрый бросок
                </p>
              </>
            }
          >
            <Field label="Режим">
              <OptionRow
                options={[
                  { value: "under" as Mode, label: "Меньше" },
                  { value: "over" as Mode, label: "Больше" },
                ]}
                value={mode}
                onChange={(m) => setMode(m)}
                disabled={rolling || auto > 0}
              />
            </Field>
            <Field
              label="Порог"
              right={
                <span className="num text-[12px] font-bold text-gold-200">
                  {target.toFixed(2)}
                </span>
              }
            >
              <div className="mb-1.5 flex h-2 overflow-hidden rounded-full bg-[#232738]">
                <div
                  className={cn(
                    "transition-all duration-150",
                    mode === "under" ? "bg-[#10D981]" : "bg-rose-500/75",
                  )}
                  style={{ width: `${target}%` }}
                />
                <div
                  className={cn(
                    "transition-all duration-150",
                    mode === "over" ? "bg-[#10D981]" : "bg-rose-500/75",
                  )}
                  style={{ width: `${100 - target}%` }}
                />
              </div>
              <input
                type="range"
                min={2}
                max={98}
                step={0.5}
                value={target}
                disabled={rolling || auto > 0}
                onChange={(e) => applyTarget(Number(e.target.value))}
                className="w-full"
                aria-label="Порог выпадения"
              />
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  className="input num h-9 py-1.5 text-center"
                  inputMode="decimal"
                  disabled={rolling || auto > 0}
                  value={targetInput}
                  onChange={(e) => {
                    setTargetInput(e.target.value);
                    const v = Number(e.target.value.replace(",", "."));
                    if (Number.isFinite(v) && v >= 2 && v <= 98) {
                      setTarget(Math.round(v * 2) / 2);
                    }
                  }}
                  onBlur={() =>
                    applyTarget(Number(targetInput.replace(",", ".")) || 50)
                  }
                />
                <button
                  type="button"
                  onClick={flip}
                  disabled={rolling || auto > 0}
                  className="tap btn-soft h-9 shrink-0 px-3 text-[12px]"
                  title="Инвертировать"
                >
                  ⇄
                </button>
              </div>
            </Field>
            <div className="grid grid-cols-2 gap-2 text-[11.5px]">
              <div className="flex items-center gap-1.5 border-t border-gold-400/15 pt-2">
                {mode === "under" ? (
                  <TrendingDown size={13} className="text-jade-400" />
                ) : (
                  <TrendingUp size={13} className="text-jade-400" />
                )}
                <span className="text-white/40">Шанс</span>
                <span className="num ml-auto font-bold text-gold-100">
                  {winChance.toFixed(2)}%
                </span>
              </div>
              <div className="flex items-center gap-1.5 border-t border-gold-400/15 pt-2">
                <span className="text-white/40">RTP</span>
                <span className="num ml-auto font-bold text-gold-100">99%</span>
              </div>
            </div>
          </BetPanel>

          <AnimatePresence>
            {last && !rolling && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={cn(
                  "surface border p-4",
                  last.win ? "border-jade-400/35" : "border-white/[0.08]",
                )}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      "text-[12.5px] font-bold",
                      last.win ? "text-jade-300" : "text-white/55",
                    )}
                  >
                    {last.win ? "Победа" : "Поражение"}
                  </span>
                  <span
                    className={cn(
                      "num font-display text-lg font-extrabold",
                      last.win ? "text-jade-300" : "text-white/40",
                    )}
                  >
                    {last.win
                      ? `+${formatCoins(payout)}`
                      : `−${formatCoins(last.stake)}`}
                  </span>
                </div>
                <p className="num mt-1 text-[11px] text-white/40">
                  Выпало {last.value.toFixed(2)} ·{" "}
                  {last.mode === "under" ? "меньше" : "больше"}{" "}
                  {last.target.toFixed(2)}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      }
    >
      <div className="flex min-h-[235px] flex-col justify-center rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#1B1E2B] via-[#13151F] to-[#0D0F17] px-3 py-3 sm:min-h-[370px] sm:px-6 sm:py-5">
        <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#FFA200] sm:text-[11px]">
              LUMEN CASINO · DICE
            </p>
            <div
              className={cn(
                "num mt-0.5 font-display text-[42px] font-extrabold leading-none tracking-tight sm:mt-1 sm:text-[66px]",
                rolling
                  ? "text-gold-100"
                  : last
                    ? last.win
                      ? "text-jade-300"
                      : "text-ruby-400"
                    : "text-gold-200/40",
              )}
            >
              {value.toFixed(2)}
            </div>
            <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-gold-300/75 sm:mt-1.5 sm:text-[11.5px]">
              {mode === "under"
                ? `Победа меньше ${target.toFixed(2)}`
                : `Победа больше ${target.toFixed(2)}`}
            </p>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <DieFace pips={dieA} rolling={rolling} />
            <DieFace pips={dieB} dark rolling={rolling} />
          </div>
        </div>

        {caliperRuler}

        <div className="mt-3 grid grid-cols-3 divide-x divide-gold-400/15 border-y border-gold-400/15 py-2 sm:mt-5 sm:py-3">
          {[
            { label: "Ставка", value: formatCoins(stake) },
            { label: "Множитель", value: formatMultiplier(multiplier) },
            { label: "Выплата", value: formatCoins(potential) },
          ].map((s, idx) => (
            <div key={s.label} className={idx > 0 ? "pl-4" : "pr-3"}>
              <p className="text-[10px] uppercase tracking-wider text-white/35">
                {s.label}
              </p>
              <p className="num mt-0.5 text-[14px] font-bold text-gold-100">
                {s.value}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-3 flex items-center justify-between text-[11px] text-white/40">
          <span>
            Теор. макс.:{" "}
            <span className="num font-bold text-gold-300">
              {formatCoins(max * 49.5)}
            </span>
          </span>
          <span className="hidden sm:inline">Дом. преимущество 1%</span>
        </div>
      </div>
    </GameShell>
  );
}

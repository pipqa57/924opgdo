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
          fill={dark ? "#17131D" : "#FAF3E3"}
          stroke="#E5BF73"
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
  const mock =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("mock") === "1";
  const [value, setValue] = useState(mock ? 23.47 : 50);
  const [last, setLast] = useState<Roll | null>(null);
  const [history, setHistory] = useState<Roll[]>([]);
  const [payout, setPayout] = useState(0);

  const rafRef = useRef(0);
  const activeBetRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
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

  const roll = () => {
    if (rolling) return;
    if (stake > balance) {
      pushToast({ title: "Недостаточно монет", variant: "lose" });
      sfx.error();
      return;
    }
    const res = startBet(game.id, stake);
    if (!res.ok || !res.betId) return;
    const betId = res.betId;
    const roundStake = stake;
    const roundPotential = Math.round(roundStake * multiplier * 100) / 100;
    activeBetRef.current = betId;
    setRolling(true);
    setPayout(0);
    sfx.bet();

    const result = Math.round(randomFloat() * 10000) / 100;
    const win = mode === "under" ? result < target : result > target;
    const startValue = value;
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
      setValue(result);
      setRolling(false);
      const winAmount = win ? roundPotential : 0;
      finishBet(betId, {
        payout: winAmount,
        multiplier: win ? multiplier : 0,
        meta: { target, mode, result },
      });
      const entry: Roll = { id: betId, value: result, target, mode, win };
      setLast(entry);
      setHistory((h) => [entry, ...h].slice(0, 24));
      setPayout(winAmount);
      if (win) {
        if (multiplier >= 5) sfx.bigWin();
        else sfx.win();
      } else {
        sfx.lose();
      }
    };
    rafRef.current = requestAnimationFrame(animate);
  };

  const dieA = (Math.floor(value) % 6) + 1;
  const dieB = (Math.floor(value * 100) % 6) + 1;

  const caliperRuler = (
    <div className="relative mt-5 h-20 overflow-hidden rounded-xl border border-gold-400/25 bg-black/55">
      <div
        className="absolute inset-y-0 bg-gradient-to-b from-jade-500/30 to-jade-700/15 transition-all duration-150"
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
            i % 5 === 0 ? "h-5 bg-gold-300/40" : "h-2.5 bg-white/15",
          )}
          style={{ left: `${i * 5}%` }}
        />
      ))}
      <div
        className="absolute inset-y-0 w-0.5 bg-gold-200/85"
        style={{ left: `${target}%` }}
      >
        <div className="absolute -top-0.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 bg-gold-200" />
      </div>
      <motion.div
        className="absolute inset-y-0 w-[3px] bg-gold-400 shadow-[0_0_14px_rgba(229,191,115,0.95)]"
        style={{ left: `calc(${value}% - 1.5px)` }}
      >
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-md border border-gold-200 bg-gold-grad px-2.5 py-0.5 text-[11px] font-black text-[#181004] shadow-lg">
          {value.toFixed(2)}
        </div>
      </motion.div>
      <div className="absolute inset-x-0 bottom-1.5 flex justify-between px-2.5 text-[10px] font-semibold text-gold-300/45">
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
                disabled={rolling}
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
              <input
                type="range"
                min={2}
                max={98}
                step={0.5}
                value={target}
                disabled={rolling}
                onChange={(e) => applyTarget(Number(e.target.value))}
                className="w-full"
                aria-label="Порог выпадения"
              />
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  className="input num h-9 py-1.5 text-center"
                  inputMode="decimal"
                  disabled={rolling}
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
                  disabled={rolling}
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
                      : `−${formatCoins(stake)}`}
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
      <div className="flex min-h-[370px] flex-col justify-center px-2 py-5 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold-300/60">
              Результат броска
            </p>
            <div
              className={cn(
                "num mt-1 font-display text-[52px] font-extrabold leading-none tracking-tight sm:text-[66px]",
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
            <p className="mt-1.5 text-[11.5px] font-semibold uppercase tracking-wider text-gold-300/75">
              {mode === "under"
                ? `Победа меньше ${target.toFixed(2)}`
                : `Победа больше ${target.toFixed(2)}`}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <DieFace pips={dieA} rolling={rolling} />
            <DieFace pips={dieB} dark rolling={rolling} />
          </div>
        </div>

        {caliperRuler}

        <div className="mt-5 grid grid-cols-3 divide-x divide-gold-400/15 border-y border-gold-400/15 py-3">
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

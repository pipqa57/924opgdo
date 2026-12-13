import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GameShell } from "../GameShell";
import { BetPanel, Field } from "../BetPanel";
import { GAMES_BY_ID } from "@/data/games";
import { useStore } from "@/store/store";
import { randomBetween, randomInt } from "@/lib/rng";
import { cn, formatCoins, formatMultiplier } from "@/lib/format";
import { sfx } from "@/lib/sound";
import { RotateCw } from "lucide-react";

type Risk = "low" | "medium" | "high";

export const SEGMENTS: Record<Risk, number[]> = {
  low: [
    0.6, 0.8, 1, 1, 0.8, 0.6, 0.6, 0.8, 1, 1.2, 1.5, 1.5, 1.2, 1, 0.8, 0.6, 0.6,
    0.8, 1, 1.2, 1.5, 0.4, 0.4, 1.5, 1.2, 1, 0.8, 0.6, 0.6, 0.8, 1, 1.2, 1.5,
    0.4, 0.4, 1.5, 1.2, 1, 0.8, 0.6, 0.6, 0.8, 1, 1.2, 1.5, 0.4, 2, 2, 0.4, 1.5,
    1.2, 1, 0.8, 0.6,
  ],
  medium: [
    1.1, 1.1, 0.8, 0.8, 1.1, 1.1, 0.8, 0.8, 1.1, 0.4, 0.4, 1.1, 0.8, 0.8, 1.1,
    0.4, 0.4, 1.1, 0.8, 0, 0, 0.8, 1.1, 0.4, 1.5, 1.5, 0.4, 1.1, 0.8, 0, 0, 0.8,
    1.1, 0.4, 1.5, 1.5, 0.4, 1.1, 0.8, 0, 0, 0.8, 1.1, 0.4, 1.5, 2.5, 4, 4, 2.5,
    1.5, 0.4, 1.1, 0.8, 0,
  ],
  high: [
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 2, 5, 5, 2, 0,
    1, 0.5, 10, 25,
  ],
};

const COLORS: Record<Risk, string[]> = {
  low: ["#10D981", "#0C7A4C"],
  medium: ["#FFA200", "#B56200"],
  high: ["#9F88FF", "#5B3CC4"],
};

function buildSegments(risk: Risk) {
  return SEGMENTS[risk];
}

export function WheelGame() {
  const game = GAMES_BY_ID.wheel;
  const balance = useStore((s) => s.balance);
  const startBet = useStore((s) => s.startBet);
  const finishBet = useStore((s) => s.finishBet);
  const pushToast = useStore((s) => s.pushToast);

  const [stake, setStake] = useState(100);
  const [risk, setRisk] = useState<Risk>("medium");
  const mock =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("mock") === "1";
  const [angle, setAngle] = useState(mock ? 137 : 0);
  const [spinning, setSpinning] = useState(false);
  const [auto, setAuto] = useState(0);
  const [landedIndex, setLandedIndex] = useState<number | null>(null);
  const [last, setLast] = useState<{
    multiplier: number;
    payout: number;
    stake: number;
  } | null>(null);
  const [history, setHistory] = useState<{ id: string; m: number }[]>([]);
  const rotRef = useRef(0);
  const timerRef = useRef<number>(0);
  const autoTimerRef = useRef<number>(0);
  const activeBetRef = useRef<string | null>(null);
  const autoRef = useRef(0);
  const spinningRef = useRef(false);
  const stakeRef = useRef(stake);
  stakeRef.current = stake;
  const riskRef = useRef(risk);
  riskRef.current = risk;
  const spinRef = useRef<() => void>(() => {});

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

  const segments = useMemo(() => buildSegments(risk), [risk]);
  const segAngle = 360 / segments.length;
  const colors = COLORS[risk];

  const uniqueMultipliers = useMemo(
    () => Array.from(new Set(segments)).sort((a, b) => a - b),
    [segments],
  );

  const spin = () => {
    if (spinningRef.current) return;
    const roundStake = stakeRef.current;
    const roundRisk = riskRef.current;
    const roundSegments = buildSegments(roundRisk);
    const roundSegAngle = 360 / roundSegments.length;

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
    activeBetRef.current = betId;
    spinningRef.current = true;
    setSpinning(true);
    setLandedIndex(null);
    setLast(null);
    sfx.bet();
    sfx.whoosh();

    const index = randomInt(roundSegments.length);
    const multiplier = roundSegments[index];
    const center = index * roundSegAngle;
    const jitter = randomBetween(-0.42, 0.42) * roundSegAngle * 0.55;
    const turns = 6 + randomInt(3);
    const base = rotRef.current;
    const delta = ((360 - center) - (base % 360) + 360) % 360;
    const target = base + turns * 360 + delta + jitter;
    rotRef.current = target;
    setAngle(target);

    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = 0;
      activeBetRef.current = null;
      spinningRef.current = false;
      setSpinning(false);
      setLandedIndex(index);
      const payout = Math.round(roundStake * multiplier * 100) / 100;
      finishBet(betId, {
        payout,
        multiplier: multiplier || 0,
        meta: { risk: roundRisk, index },
      });
      setLast({ multiplier, payout, stake: roundStake });
      setHistory((h) => [{ id: betId, m: multiplier }, ...h].slice(0, 24));
      if (multiplier >= 3) sfx.jackpot();
      else if (multiplier > 0) sfx.win();
      else sfx.lose();
      if (multiplier > 0) {
        pushToast({
          title: `Колесо: ${formatMultiplier(multiplier)}`,
          description: `+${formatCoins(payout)}`,
          variant: "win",
          amount: payout,
        });
      }

      if (autoRef.current > 0) {
        autoRef.current -= 1;
        setAuto(autoRef.current);
        if (autoRef.current > 0) {
          autoTimerRef.current = window.setTimeout(() => {
            autoTimerRef.current = 0;
            if (useStore.getState().balance >= stakeRef.current) {
              spinRef.current();
            } else {
              autoRef.current = 0;
              setAuto(0);
              pushToast({
                title: "Авто-ставка остановлена: недостаточно монет",
                variant: "lose",
              });
            }
          }, 420);
        }
      }
    }, 5200);
  };
  spinRef.current = spin;

  const startAuto = (count: number) => {
    if (spinningRef.current || stake > balance) return;
    if (autoTimerRef.current) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = 0;
    }
    autoRef.current = count;
    setAuto(count);
    spinRef.current();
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
      if (!spinningRef.current && autoRef.current === 0) {
        spinRef.current();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const r = 148;
  const cx = 178;
  const cy = 178;
  const vb = "0 0 356 356";

  return (
    <GameShell
      game={game}
      history={
        <div className="flex flex-wrap gap-1.5">
          {history.length === 0 && (
            <span className="px-1 py-2 text-[12px] text-white/35">
              Прокрутите колесо
            </span>
          )}
          {history.slice(0, 18).map((h) => (
            <span
              key={h.id}
              className={cn(
                "num rounded-md border px-2 py-1 text-[11px] font-bold",
                h.m >= 3
                  ? "border-gold-400/45 bg-gold-400/15 text-gold-200"
                  : h.m > 0
                    ? "border-jade-400/30 bg-jade-400/10 text-jade-300"
                    : "border-white/[0.08] bg-white/[0.03] text-white/40",
              )}
            >
              {formatMultiplier(h.m)}
            </span>
          ))}
        </div>
      }
      info={
        <>
          <p>
            Колесо из 54 секторов. Каждый сектор равновероятен — множитель
            определяется геометрией колеса без скрытых весов. Указатель сверху
            фиксирует итоговый сектор.
          </p>
          <div className="border-t border-gold-400/15 pt-3">
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-gold-300/60">
              Множители ·{" "}
              {risk === "low"
                ? "низкий"
                : risk === "medium"
                  ? "средний"
                  : "высокий"}{" "}
              риск
            </p>
            <div className="flex flex-wrap gap-1.5">
              {uniqueMultipliers.map((m) => (
                <span
                  key={m}
                  className="num rounded bg-white/[0.05] px-2 py-0.5 text-[11px] text-white/70"
                >
                  {formatMultiplier(m)} ×{" "}
                  {segments.filter((s) => s === m).length}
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
            disabled={stake > balance || spinning}
            locked={spinning || auto > 0}
            footer={
              <>
                <div className="mb-2.5 grid grid-cols-2 divide-x divide-white/10 border-y border-white/10 py-2">
                  <div className="pr-2">
                    <p className="text-[10px] uppercase tracking-wider text-[#8F96B2]">
                      Шанс на 0×
                    </p>
                    <p className="num text-[13px] font-bold text-white">
                      {(
                        (segments.filter((s) => s === 0).length /
                          segments.length) *
                        100
                      ).toFixed(1)}
                      %
                    </p>
                  </div>
                  <div className="pl-3">
                    <p className="text-[10px] uppercase tracking-wider text-[#8F96B2]">
                      Макс.
                    </p>
                    <p className="num text-[13px] font-bold text-[#FFA200]">
                      {formatMultiplier(Math.max(...segments))}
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
                    onClick={spin}
                    disabled={spinning || stake > balance}
                    className="btn-primary tap w-full py-3.5 text-[15px] sm:py-3"
                  >
                    <RotateCw
                      size={17}
                      className={spinning ? "animate-spin" : ""}
                    />
                    {spinning ? "Крутится…" : `Крутить · ${formatCoins(stake)}`}
                  </button>
                )}
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {[10, 25, 50].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => startAuto(n)}
                      disabled={spinning || stake > balance || auto > 0}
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
            <Field label="Уровень риска">
              <div className="grid grid-cols-3 gap-1.5">
                {(["low", "medium", "high"] as Risk[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    disabled={spinning || auto > 0}
                    onClick={() => {
                      setRisk(k);
                      setLandedIndex(null);
                      sfx.click();
                    }}
                    className={cn(
                      "tap h-10 rounded-xl border text-[12px] font-bold active:scale-[0.98]",
                      risk === k
                        ? "border-[#FFA200] bg-[#FFA200] text-[#140D02] shadow-[0_4px_12px_-4px_rgba(255,162,0,0.65)]"
                        : "border-white/10 bg-[#232738] text-[#C5CCE2] hover:border-white/25 hover:text-white",
                    )}
                  >
                    {k === "low"
                      ? "Низкий"
                      : k === "medium"
                        ? "Средний"
                        : "Высокий"}
                  </button>
                ))}
              </div>
            </Field>
            <p className="text-[10.5px] leading-snug text-[#8F96B2]">
              Низкий риск: частые выплаты от 0.4× до 2.0×. Высокий: много
              пустых секторов, но шанс на 25×.
            </p>
          </BetPanel>

          <AnimatePresence>
            {last && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={cn(
                  "surface border p-4",
                  last.multiplier > 0
                    ? "border-[#10D981]/35"
                    : "border-white/10",
                )}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      "text-[12.5px] font-bold",
                      last.multiplier > 0 ? "text-[#10D981]" : "text-[#8F96B2]",
                    )}
                  >
                    {last.multiplier > 0
                      ? `Выпало ${formatMultiplier(last.multiplier)}`
                      : "Пустой сектор"}
                  </span>
                  <span
                    className={cn(
                      "num font-display text-lg font-extrabold",
                      last.multiplier > 0 ? "text-[#10D981]" : "text-[#8F96B2]",
                    )}
                  >
                    {last.multiplier > 0
                      ? `+${formatCoins(last.payout)}`
                      : `−${formatCoins(last.stake)}`}
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      }
    >
      <div className="flex flex-col items-center py-1.5 sm:py-4">
        <div className="relative aspect-square w-full max-w-[235px] sm:max-w-[340px]">
          <motion.div
            animate={
              spinning
                ? { rotate: [0, -14, -4, -18, 0] }
                : { rotate: 0 }
            }
            transition={
              spinning
                ? { duration: 0.24, repeat: Infinity, ease: "easeInOut" }
                : { type: "spring", stiffness: 320 }
            }
            style={{ transformOrigin: "50% 0%" }}
            className="absolute -top-1 left-1/2 z-20 -translate-x-1/2"
          >
            <svg width="28" height="36" viewBox="0 0 28 36" className="wheel-pointer">
              <circle cx="14" cy="6" r="5" fill="#FFF3D6" stroke="#B56200" strokeWidth="1.5" />
              <path d="M5 10 L14 34 L23 10 Z" fill="#FFA200" stroke="#FFF8EB" strokeWidth="1.2" />
            </svg>
          </motion.div>

          <svg
            viewBox={vb}
            className="h-full w-full"
            style={{
              transform: `rotate(${angle}deg)`,
              transition: spinning
                ? "transform 5.1s cubic-bezier(0.16, 0.84, 0.16, 1)"
                : "none",
            }}
          >
            <defs>
              <filter
                id="wheel-shadow"
                x="-30%"
                y="-30%"
                width="160%"
                height="160%"
              >
                <feDropShadow
                  dx="0"
                  dy="8"
                  stdDeviation="12"
                  floodColor="#000"
                  floodOpacity="0.8"
                />
              </filter>
              <linearGradient id="brass-bezel" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFE08C" />
                <stop offset="50%" stopColor="#FFA200" />
                <stop offset="100%" stopColor="#9A5000" />
              </linearGradient>
              <radialGradient id="wheel-center" cx="40%" cy="35%" r="70%">
                <stop offset="0%" stopColor="#262B3D" />
                <stop offset="100%" stopColor="#13151F" />
              </radialGradient>
            </defs>
            <g filter="url(#wheel-shadow)">
              <circle
                cx={cx}
                cy={cy}
                r={r + 22}
                fill="#161925"
                stroke="url(#brass-bezel)"
                strokeWidth="4.5"
              />
              {Array.from({ length: 24 }).map((_, i) => {
                const a = (i / 24) * Math.PI * 2;
                return (
                  <circle
                    key={i}
                    cx={cx + Math.cos(a) * (r + 14)}
                    cy={cy + Math.sin(a) * (r + 14)}
                    r="2.2"
                    fill={i % 2 === 0 ? "#FFA200" : "#FFF3D6"}
                    opacity="0.85"
                  />
                );
              })}

              {segments.map((m, i) => {
                const a0 = (i * segAngle - 90 - segAngle / 2) * (Math.PI / 180);
                const a1 =
                  ((i + 1) * segAngle - 90 - segAngle / 2) * (Math.PI / 180);
                const x0 = cx + Math.cos(a0) * r;
                const y0 = cy + Math.sin(a0) * r;
                const x1 = cx + Math.cos(a1) * r;
                const y1 = cy + Math.sin(a1) * r;
                const isZero = m === 0;
                const isHit = landedIndex === i;
                const base = isZero ? "#1D2130" : colors[i % 2];
                const mid = (i * segAngle - 90) * (Math.PI / 180);
                const tx = cx + Math.cos(mid) * r * 0.75;
                const ty = cy + Math.sin(mid) * r * 0.75;
                const px = cx + Math.cos(a0) * (r + 5);
                const py = cy + Math.sin(a0) * (r + 5);
                return (
                  <g key={i}>
                    <path
                      d={`M${cx} ${cy} L${x0} ${y0} A${r} ${r} 0 0 1 ${x1} ${y1} Z`}
                      fill={base}
                      stroke={isHit ? "#FFFFFF" : "#11131C"}
                      strokeWidth={isHit ? "2.4" : "1"}
                    />
                    <circle
                      cx={px}
                      cy={py}
                      r="1.6"
                      fill="#FFA200"
                      opacity="0.85"
                    />
                    <text
                      x={tx}
                      y={ty}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize={segAngle > 8 ? 10 : 8.5}
                      fontWeight="800"
                      fill={isZero ? "rgba(255,255,255,0.45)" : "#0F1016"}
                      transform={`rotate(${i * segAngle} ${tx} ${ty})`}
                    >
                      {m === 0 ? "0" : Number(m.toFixed(m < 10 ? 1 : 0))}
                    </text>
                  </g>
                );
              })}

              <circle
                cx={cx}
                cy={cy}
                r="38"
                fill="url(#wheel-center)"
                stroke="url(#brass-bezel)"
                strokeWidth="3"
              />
              <circle cx={cx} cy={cy} r="28" fill="none" stroke="rgba(255,162,0,0.35)" />
              <circle cx={cx} cy={cy} r="8" fill="#FFA200" />
            </g>
          </svg>

          {!spinning && last && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center">
              <span
                className={cn(
                  "num rounded-full bg-[#13151F]/90 px-2.5 py-1 font-mono text-[13px] font-black",
                  last.multiplier > 0 ? "text-[#10D981]" : "text-[#8F96B2]",
                )}
              >
                {formatMultiplier(last.multiplier)}
              </span>
            </div>
          )}
        </div>

        <div className="mt-4 w-full max-w-md">
          <div className="mb-1.5 flex justify-between text-[10.5px] font-semibold uppercase tracking-wider text-[#8F96B2]">
            <span>Мин {formatMultiplier(Math.min(...segments))}</span>
            <span>{segments.length} секторов</span>
            <span>Макс {formatMultiplier(Math.max(...segments))}</span>
          </div>
          <div className="flex h-2 overflow-hidden rounded-full border border-white/10">
            {segments.map((m, i) => (
              <div
                key={i}
                className="flex-1"
                style={{
                  background: m === 0 ? "#1D2130" : colors[i % 2],
                  opacity: landedIndex === i ? 1 : 0.85,
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </GameShell>
  );
}

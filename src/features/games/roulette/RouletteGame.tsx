import { useEffect, useMemo, useRef, useState } from "react";
import { GameShell } from "../GameShell";
import { BetPanel, Field, ResultBadge, useStakeBounds } from "../BetPanel";
import { GAMES_BY_ID } from "@/data/games";
import { useStore } from "@/store/store";
import { cn, formatCoins, formatMultiplier } from "@/lib/format";
import { sfx } from "@/lib/sound";
import { randomInt } from "@/lib/rng";
import { RotateCw, Trash2 } from "lucide-react";

export const EUROPEAN_WHEEL = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24,
  16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
] as const;

const RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

export function pocketColor(n: number): "green" | "red" | "black" {
  if (n === 0) return "green";
  return RED_NUMBERS.has(n) ? "red" : "black";
}

export type RouletteBetKey =
  | "red"
  | "black"
  | "even"
  | "odd"
  | "low"
  | "high"
  | "d1"
  | "d2"
  | "d3"
  | `n-${number}`;

export function evaluateRouletteSpot(
  spot: RouletteBetKey,
  rolled: number,
): number {
  if (spot.startsWith("n-")) {
    const target = Number(spot.slice(2));
    return rolled === target ? 36 : 0;
  }
  if (rolled === 0) return 0;
  switch (spot) {
    case "red":
      return RED_NUMBERS.has(rolled) ? 2 : 0;
    case "black":
      return !RED_NUMBERS.has(rolled) ? 2 : 0;
    case "even":
      return rolled % 2 === 0 ? 2 : 0;
    case "odd":
      return rolled % 2 === 1 ? 2 : 0;
    case "low":
      return rolled >= 1 && rolled <= 18 ? 2 : 0;
    case "high":
      return rolled >= 19 && rolled <= 36 ? 2 : 0;
    case "d1":
      return rolled >= 1 && rolled <= 12 ? 3 : 0;
    case "d2":
      return rolled >= 13 && rolled <= 24 ? 3 : 0;
    case "d3":
      return rolled >= 25 && rolled <= 36 ? 3 : 0;
    default:
      return 0;
  }
}

function spotLabel(spot: RouletteBetKey): string {
  if (spot.startsWith("n-")) return `Число ${spot.slice(2)}`;
  const map: Record<string, string> = {
    red: "Красное (2×)",
    black: "Чёрное (2×)",
    even: "Чёт (2×)",
    odd: "Нечёт (2×)",
    low: "1–18 (2×)",
    high: "19–36 (2×)",
    d1: "1–12 (3×)",
    d2: "13–24 (3×)",
    d3: "25–36 (3×)",
  };
  return map[spot] ?? spot;
}

const OUTSIDE_BETS: { key: RouletteBetKey; label: string; mult: string }[] = [
  { key: "red", label: "Красное", mult: "2×" },
  { key: "black", label: "Чёрное", mult: "2×" },
  { key: "even", label: "Чёт", mult: "2×" },
  { key: "odd", label: "Нечёт", mult: "2×" },
  { key: "low", label: "1–18", mult: "2×" },
  { key: "high", label: "19–36", mult: "2×" },
  { key: "d1", label: "1–12", mult: "3×" },
  { key: "d2", label: "13–24", mult: "3×" },
  { key: "d3", label: "25–36", mult: "3×" },
];

export function RouletteGame() {
  const game = GAMES_BY_ID.roulette;
  const { max } = useStakeBounds(game);
  const balance = useStore((s) => s.balance);
  const startBet = useStore((s) => s.startBet);
  const finishBet = useStore((s) => s.finishBet);
  const pushToast = useStore((s) => s.pushToast);

  const [stakePerSpot, setStakePerSpot] = useState(100);
  const [selected, setSelected] = useState<RouletteBetKey[]>(["red"]);
  const [spinning, setSpinning] = useState(false);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [landedNumber, setLandedNumber] = useState<number | null>(null);
  const [lastResult, setLastResult] = useState<{
    won: boolean;
    payout: number;
    multiplier: number;
  } | null>(null);
  const [history, setHistory] = useState<number[]>([17, 0, 32, 8, 21, 14]);

  const spinningRef = useRef(false);
  const betIdRef = useRef<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (betIdRef.current && spinningRef.current) {
        useStore.getState().refundBet(betIdRef.current);
        betIdRef.current = null;
      }
    };
  }, []);

  const totalStake = stakePerSpot * Math.max(1, selected.length);

  const toggleSpot = (key: RouletteBetKey) => {
    if (spinningRef.current) return;
    sfx.chip();
    setSelected((prev) => {
      if (prev.includes(key)) {
        if (prev.length === 1) return prev;
        return prev.filter((k) => k !== key);
      }
      return [...prev.slice(-5), key];
    });
  };

  const spin = () => {
    if (spinningRef.current || selected.length === 0) return;
    if (totalStake > balance) {
      pushToast({
        title: "Недостаточно монет",
        description: "Уменьшите ставку или число полей",
        variant: "lose",
      });
      sfx.error();
      return;
    }
    const res = startBet(game.id, totalStake);
    if (!res.ok || !res.betId) return;

    const betId = res.betId;
    betIdRef.current = betId;
    spinningRef.current = true;
    setSpinning(true);
    setLastResult(null);
    sfx.spin();

    const pocketIdx = randomInt(EUROPEAN_WHEEL.length);
    const rolled = EUROPEAN_WHEEL[pocketIdx];
    const segAngle = 360 / EUROPEAN_WHEEL.length;
    const targetMod = (360 - (pocketIdx + 0.5) * segAngle) % 360;
    const nextAngle =
      wheelAngle +
      1440 +
      ((targetMod - (wheelAngle % 360) + 360) % 360);
    setWheelAngle(nextAngle);

    timerRef.current = window.setTimeout(() => {
      spinningRef.current = false;
      setSpinning(false);
      betIdRef.current = null;

      let totalPayout = 0;
      for (const spot of selected) {
        totalPayout += stakePerSpot * evaluateRouletteSpot(spot, rolled);
      }
      totalPayout = Math.round(totalPayout * 100) / 100;
      const mult = Math.round((totalPayout / totalStake) * 100) / 100;
      const won = totalPayout > totalStake;

      setLandedNumber(rolled);
      setLastResult({ won, payout: totalPayout, multiplier: mult });
      finishBet(betId, {
        payout: totalPayout,
        multiplier: mult,
        meta: { rolled, spots: selected.join(",") },
      });
      setHistory((h) => [rolled, ...h].slice(0, 18));

      if (totalPayout > 0) {
        if (mult >= 10) sfx.jackpot();
        else if (won) sfx.win();
        else sfx.tick();
      } else {
        sfx.tick();
      }
    }, 2200);
  };

  const segDeg = 360 / EUROPEAN_WHEEL.length;
  const wheelSlices = useMemo(
    () =>
      EUROPEAN_WHEEL.map((num, idx) => {
        const a0 = ((idx * segDeg - 90) * Math.PI) / 180;
        const a1 = (((idx + 1) * segDeg - 90) * Math.PI) / 180;
        const rOuter = 104;
        const rInner = 64;
        const x0 = Math.cos(a0) * rOuter;
        const y0 = Math.sin(a0) * rOuter;
        const x1 = Math.cos(a1) * rOuter;
        const y1 = Math.sin(a1) * rOuter;
        const xi0 = Math.cos(a0) * rInner;
        const yi0 = Math.sin(a0) * rInner;
        const xi1 = Math.cos(a1) * rInner;
        const yi1 = Math.sin(a1) * rInner;
        const col = pocketColor(num);
        const fill =
          col === "green" ? "#059669" : col === "red" ? "#B91C1C" : "#121017";
        const midA = (((idx + 0.5) * segDeg - 90) * Math.PI) / 180;
        const tx = Math.cos(midA) * 86;
        const ty = Math.sin(midA) * 86;
        return {
          num,
          fill,
          d: `M${xi0} ${yi0} L${x0} ${y0} A${rOuter} ${rOuter} 0 0 1 ${x1} ${y1} L${xi1} ${yi1} A${rInner} ${rInner} 0 0 0 ${xi0} ${yi0} Z`,
          tx,
          ty,
          rot: (idx + 0.5) * segDeg,
        };
      }),
    [segDeg],
  );

  return (
    <GameShell
      game={game}
      history={
        <div className="flex flex-wrap gap-1.5">
          {history.map((num, idx) => {
            const col = pocketColor(num);
            return (
              <span
                key={`${num}-${idx}`}
                className={cn(
                  "num grid h-7 min-w-[28px] place-items-center rounded-md border px-1.5 text-[11px] font-bold",
                  col === "green"
                    ? "border-jade-400/50 bg-jade-500/20 text-jade-300"
                    : col === "red"
                      ? "border-ruby-400/45 bg-ruby-500/20 text-ruby-200"
                      : "border-white/15 bg-black/50 text-white/80",
                )}
              >
                {num}
              </span>
            );
          })}
        </div>
      }
      info={
        <>
          <p>{game.description}</p>
          <ul className="space-y-1 text-[12px] text-white/45">
            <li>• Прямое число (0–36) платит 36×</li>
            <li>• Дюжины (1–12, 13–24, 25–36) платят 3×</li>
            <li>• Красное/Чёрное, Чёт/Нечёт и 1–18/19–36 платят 2×</li>
            <li>• Можно комбинировать до 6 ставок за одно вращение</li>
            <li>• Европейское правило одного зеро — RTP 97.3%</li>
          </ul>
        </>
      }
      side={
        <>
          <BetPanel
            game={game}
            stake={stakePerSpot}
            onStake={(v) => setStakePerSpot(Math.min(max, v))}
            disabled={!spinning && totalStake > balance}
            title="Ставка на сектор"
            footer={
              <div className="space-y-2">
                <div className="flex items-center justify-between border-y border-gold-400/15 py-2 text-[12px]">
                  <span className="text-white/50">
                    Выбрано секторов: {selected.length}
                  </span>
                  <span className="num font-bold text-gold-200">
                    Итого {formatCoins(totalStake)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={spin}
                  disabled={spinning || totalStake > balance}
                  className="btn-primary tap w-full py-3.5 text-[15px] sm:py-3"
                >
                  <RotateCw
                    size={16}
                    className={spinning ? "animate-spin" : ""}
                  />
                  {spinning
                    ? "Колесо крутится…"
                    : `Крутить · ${formatCoins(totalStake)}`}
                </button>
              </div>
            }
          >
            <Field
              label="Активные ставки"
              right={
                selected.length > 1 ? (
                  <button
                    type="button"
                    disabled={spinning}
                    onClick={() => setSelected([selected[0]])}
                    className="flex items-center gap-1 text-[11px] font-semibold text-gold-300/75 hover:text-gold-100"
                  >
                    <Trash2 size={11} /> Оставить 1
                  </button>
                ) : null
              }
            >
              <div className="flex flex-wrap gap-1.5">
                {selected.map((s) => (
                  <span
                    key={s}
                    className="rounded-md border border-gold-400/35 bg-gold-400/12 px-2 py-1 text-[11px] font-semibold text-gold-100"
                  >
                    {spotLabel(s)}
                  </span>
                ))}
              </div>
            </Field>
          </BetPanel>

          {lastResult && (
            <ResultBadge
              won={lastResult.won}
              multiplier={lastResult.multiplier}
              payout={lastResult.payout}
            />
          )}
        </>
      }
    >
      <div className="grid items-center gap-5 rounded-2xl border border-gold-400/20 bg-gradient-to-b from-[#131018] via-[#0b0910] to-[#070609] p-3 sm:p-5 lg:grid-cols-[260px_1fr]">
        {/* Колесо европейской рулетки */}
        <div className="relative mx-auto flex flex-col items-center">
          <div className="relative h-56 w-56 sm:h-60 sm:w-60">
            <div className="pointer-events-none absolute left-1/2 top-0 z-20 -translate-x-1/2">
              <div className="h-0 w-0 border-x-[7px] border-t-[13px] border-x-transparent border-t-gold-200 drop-shadow-[0_0_8px_rgba(251,240,209,0.8)]" />
            </div>

            <svg viewBox="-118 -118 236 236" className="h-full w-full">
              <circle
                r="112"
                fill="#1b120e"
                stroke="#E5BF73"
                strokeOpacity="0.6"
                strokeWidth="3.5"
              />
              <g
                style={{
                  transform: `rotate(${wheelAngle}deg)`,
                  transformOrigin: "0px 0px",
                  transition: spinning
                    ? "transform 2.1s cubic-bezier(0.12, 0.85, 0.16, 1)"
                    : "none",
                }}
              >
                {wheelSlices.map((s) => (
                  <g key={s.num}>
                    <path
                      d={s.d}
                      fill={s.fill}
                      stroke="#E5BF73"
                      strokeOpacity="0.35"
                      strokeWidth="0.6"
                    />
                    <text
                      x={s.tx}
                      y={s.ty}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize="7.2"
                      fontWeight="800"
                      fill="#FFF8E8"
                      transform={`rotate(${s.rot}, ${s.tx}, ${s.ty})`}
                    >
                      {s.num}
                    </text>
                  </g>
                ))}
                <circle r="63" fill="#120E14" stroke="#E5BF73" strokeWidth="1.8" />
                <line x1="-30" y1="0" x2="30" y2="0" stroke="#E5BF73" strokeWidth="2.4" />
                <line x1="0" y1="-30" x2="0" y2="30" stroke="#E5BF73" strokeWidth="2.4" />
              </g>
              <circle r="24" fill="#0D0A12" stroke="#E5BF73" strokeWidth="2" />
            </svg>

            <div className="pointer-events-none absolute inset-0 grid place-items-center">
              <span
                className={cn(
                  "num font-display text-xl font-extrabold",
                  landedNumber === null
                    ? "text-gold-200"
                    : pocketColor(landedNumber) === "green"
                      ? "text-jade-300"
                      : pocketColor(landedNumber) === "red"
                        ? "text-ruby-300"
                        : "text-white",
                )}
              >
                {spinning ? "••" : landedNumber !== null ? landedNumber : "0"}
              </span>
            </div>
          </div>
          <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-300/65">
            {spinning
              ? "Шарик в игре…"
              : landedNumber !== null
                ? `Выпало ${landedNumber} · ${pocketColor(landedNumber) === "green" ? "Зеро" : pocketColor(landedNumber) === "red" ? "Красное" : "Чёрное"}`
                : "Европейское колесо"}
          </p>
        </div>

        {/* Сукно ставок */}
        <div className="space-y-2.5">
          <div className="grid grid-cols-3 gap-1.5">
            {OUTSIDE_BETS.map((b) => {
              const active = selected.includes(b.key);
              return (
                <button
                  key={b.key}
                  type="button"
                  disabled={spinning}
                  onClick={() => toggleSpot(b.key)}
                  className={cn(
                    "tap flex min-h-[44px] items-center justify-between rounded-xl border px-2.5 py-2 text-[12px] font-bold transition-all",
                    active
                      ? "border-gold-300 bg-gold-400/20 text-gold-100 shadow-[0_0_16px_-6px_rgba(229,191,115,0.6)]"
                      : b.key === "red"
                        ? "border-ruby-400/35 bg-ruby-500/12 text-ruby-200 hover:border-ruby-400/65"
                        : b.key === "black"
                          ? "border-white/15 bg-black/55 text-white/80 hover:border-gold-400/40"
                          : "border-white/[0.08] bg-white/[0.03] text-white/70 hover:border-gold-400/35",
                  )}
                >
                  <span className="truncate">{b.label}</span>
                  <span className="num text-[10px] opacity-75">{b.mult}</span>
                </button>
              );
            })}
          </div>

          <div className="border-t border-gold-400/15 pt-2.5">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-white/40">
                Прямые числа (36×)
              </span>
              <button
                type="button"
                disabled={spinning}
                onClick={() => toggleSpot("n-0")}
                className={cn(
                  "tap h-8 rounded-lg border px-3 text-[11px] font-bold transition-all",
                  selected.includes("n-0")
                    ? "border-gold-300 bg-jade-500/25 text-jade-200"
                    : "border-jade-400/35 bg-jade-500/10 text-jade-300 hover:border-jade-400/65",
                )}
              >
                0 · Зеро
              </button>
            </div>
            <div className="grid grid-cols-6 gap-1 sm:grid-cols-9">
              {Array.from({ length: 36 }, (_, i) => i + 1).map((num) => {
                const key: RouletteBetKey = `n-${num}`;
                const active = selected.includes(key);
                const red = RED_NUMBERS.has(num);
                const hit = landedNumber === num && !spinning;
                return (
                  <button
                    key={num}
                    type="button"
                    disabled={spinning}
                    onClick={() => toggleSpot(key)}
                    className={cn(
                      "num tap h-9 rounded-lg border text-[11.5px] font-bold transition-all",
                      active
                        ? "border-gold-300 bg-gold-400/25 text-gold-100 ring-1 ring-gold-300/60"
                        : hit
                          ? "border-jade-300 bg-jade-500/25 text-jade-200"
                          : red
                            ? "border-ruby-400/25 bg-ruby-500/12 text-ruby-200/90 hover:border-ruby-400/60"
                            : "border-white/10 bg-black/45 text-white/75 hover:border-gold-400/35",
                    )}
                  >
                    {num}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </GameShell>
  );
}

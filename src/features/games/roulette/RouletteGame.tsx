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
  const [ballAngle, setBallAngle] = useState(0);
  const [landedNumber, setLandedNumber] = useState<number | null>(null);
  const [lastResult, setLastResult] = useState<{
    won: boolean;
    payout: number;
    multiplier: number;
  } | null>(null);
  const [numbersOpen, setNumbersOpen] = useState(false);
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
    const roundSelected = [...selected];
    const roundStakePerSpot = stakePerSpot;
    const roundTotalStake = totalStake;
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
    setBallAngle((b) => b - 1800);

    timerRef.current = window.setTimeout(() => {
      spinningRef.current = false;
      setSpinning(false);
      betIdRef.current = null;

      let totalPayout = 0;
      for (const spot of roundSelected) {
        totalPayout += roundStakePerSpot * evaluateRouletteSpot(spot, rolled);
      }
      totalPayout = Math.round(totalPayout * 100) / 100;
      const mult = Math.round((totalPayout / roundTotalStake) * 100) / 100;
      const won = totalPayout > roundTotalStake;

      setLandedNumber(rolled);
      setLastResult({ won, payout: totalPayout, multiplier: mult });
      finishBet(betId, {
        payout: totalPayout,
        multiplier: mult,
        meta: { rolled, spots: roundSelected.join(",") },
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
  const wheelSlices = useMemo(() => {
    const cx = 120;
    const cy = 120;
    const rOuter = 104;
    const rInner = 64;
    return EUROPEAN_WHEEL.map((num, idx) => {
      const a0 = ((idx * segDeg - 90) * Math.PI) / 180;
      const a1 = (((idx + 1) * segDeg - 90) * Math.PI) / 180;
      const x0 = cx + Math.cos(a0) * rOuter;
      const y0 = cy + Math.sin(a0) * rOuter;
      const x1 = cx + Math.cos(a1) * rOuter;
      const y1 = cy + Math.sin(a1) * rOuter;
      const xi0 = cx + Math.cos(a0) * rInner;
      const yi0 = cy + Math.sin(a0) * rInner;
      const xi1 = cx + Math.cos(a1) * rInner;
      const yi1 = cy + Math.sin(a1) * rInner;
      const col = pocketColor(num);
      const fill =
        col === "green" ? "#059669" : col === "red" ? "#C81E2B" : "#181B27";
      const midA = (((idx + 0.5) * segDeg - 90) * Math.PI) / 180;
      const tx = cx + Math.cos(midA) * 86;
      const ty = cy + Math.sin(midA) * 86;
      return {
        num,
        fill,
        d: `M${xi0} ${yi0} L${x0} ${y0} A${rOuter} ${rOuter} 0 0 1 ${x1} ${y1} L${xi1} ${yi1} A${rInner} ${rInner} 0 0 0 ${xi0} ${yi0} Z`,
        tx,
        ty,
        rot: (idx + 0.5) * segDeg,
      };
    });
  }, [segDeg]);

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
            disabled={spinning || totalStake > balance}
            locked={spinning}
            title="Ставка на сектор"
            footer={
              <div className="space-y-2">
                <div className="flex items-center justify-between border-y border-white/10 py-2 text-[12px]">
                  <span className="text-[#8F96B2]">
                    Выбрано секторов: {selected.length}
                  </span>
                  <span className="num font-bold text-[#FFA200]">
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
                    className="flex items-center gap-1 text-[11px] font-semibold text-[#FFA200] hover:underline"
                  >
                    <Trash2 size={11} /> Оставить 1
                  </button>
                ) : null
              }
            >
              <div className="flex flex-wrap gap-1.5">
                {selected.map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={spinning || selected.length === 1}
                    onClick={() => toggleSpot(s)}
                    className="rounded-md border border-[#FFA200]/40 bg-[#FFA200]/15 px-2 py-1 text-[11px] font-semibold text-[#FFE08C] transition-colors hover:border-[#FFA200]"
                  >
                    {spotLabel(s)}
                  </button>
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
      <div className="grid items-center gap-3 rounded-2xl border border-white/10 bg-gradient-to-b from-[#1A1E2B] via-[#141722] to-[#11131C] p-2.5 sm:gap-5 sm:p-5 lg:grid-cols-[260px_1fr]">
        {/* Колесо европейской рулетки с вращением вокруг точного центра */}
        <div className="relative mx-auto flex flex-col items-center">
          <div className="relative h-32 w-32 sm:h-60 sm:w-60">
            <div className="pointer-events-none absolute left-1/2 top-0 z-20 -translate-x-1/2">
              <div className="h-0 w-0 border-x-[7px] border-t-[13px] border-x-transparent border-t-[#FFA200] drop-shadow-[0_0_8px_rgba(255,162,0,0.85)]" />
            </div>

            {/* Кольцо шарика */}
            <div
              className="pointer-events-none absolute inset-0 z-10"
              style={{
                transform: `rotate(${ballAngle}deg)`,
                transition: spinning
                  ? "transform 2.1s cubic-bezier(0.14, 0.86, 0.2, 1)"
                  : "none",
              }}
            >
              <span className="absolute left-1/2 top-[11px] h-3 w-3 -translate-x-1/2 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)]" />
            </div>

            <div
              className="h-full w-full"
              style={{
                transform: `rotate(${wheelAngle}deg)`,
                transition: spinning
                  ? "transform 2.1s cubic-bezier(0.12, 0.85, 0.16, 1)"
                  : "none",
              }}
            >
              <svg viewBox="0 0 240 240" className="h-full w-full">
                <circle
                  cx="120"
                  cy="120"
                  r="112"
                  fill="#191D2A"
                  stroke="#FFA200"
                  strokeOpacity="0.65"
                  strokeWidth="3.5"
                />
                {wheelSlices.map((s) => (
                  <g key={s.num}>
                    <path
                      d={s.d}
                      fill={s.fill}
                      stroke="#FFA200"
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
                <circle cx="120" cy="120" r="63" fill="#141722" stroke="#FFA200" strokeWidth="1.8" />
                <line x1="90" y1="120" x2="150" y2="120" stroke="#FFA200" strokeWidth="2.4" />
                <line x1="120" y1="90" x2="120" y2="150" stroke="#FFA200" strokeWidth="2.4" />
                <circle cx="120" cy="120" r="24" fill="#13151F" stroke="#FFA200" strokeWidth="2" />
              </svg>
            </div>

            <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
              <span
                className={cn(
                  "num font-display text-xl font-extrabold",
                  landedNumber === null
                    ? "text-[#FFA200]"
                    : pocketColor(landedNumber) === "green"
                      ? "text-[#10D981]"
                      : pocketColor(landedNumber) === "red"
                        ? "text-[#FF6B78]"
                        : "text-white",
                )}
              >
                {spinning ? "••" : landedNumber !== null ? landedNumber : "0"}
              </span>
            </div>
          </div>
          <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#FFA200]">
            {spinning
              ? "Шарик в игре…"
              : landedNumber !== null
                ? `Выпало ${landedNumber} · ${pocketColor(landedNumber) === "green" ? "Зеро" : pocketColor(landedNumber) === "red" ? "Красное" : "Чёрное"}`
                : "Европейское колесо"}
          </p>
        </div>

        {/* Сукно ставок в европейской раскладке 3 ряда + внешние ставки */}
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
                      ? "border-[#FFA200] bg-[#FFA200]/20 text-[#FFE08C] shadow-[0_0_16px_-6px_rgba(255,162,0,0.65)]"
                      : b.key === "red"
                        ? "border-[#EF4444]/40 bg-[#C81E2B]/18 text-[#FCA5A5] hover:border-[#EF4444]"
                        : b.key === "black"
                          ? "border-white/15 bg-[#1C2030] text-white hover:border-[#FFA200]/50"
                          : "border-white/10 bg-[#202434] text-[#D6DDF0] hover:border-[#FFA200]/45",
                  )}
                >
                  <span className="truncate">{b.label}</span>
                  <span className="num text-[10px] opacity-80">{b.mult}</span>
                </button>
              );
            })}
          </div>

          <div className="border-t border-white/10 pt-2">
            <div className="mb-1.5 flex items-center justify-between gap-2 sm:mb-2">
              <button
                type="button"
                onClick={() => setNumbersOpen((v) => !v)}
                className="tap flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-[#1B1E2B] px-2.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#C5CCE2] sm:pointer-events-none sm:border-transparent sm:bg-transparent sm:px-0 sm:text-[#8F96B2]"
              >
                <span>Числа 1–36 (36×)</span>
                <span className="text-[#FFA200] sm:hidden">
                  {numbersOpen ? "Скрыть" : "Показать"}
                </span>
              </button>
              <button
                type="button"
                disabled={spinning}
                onClick={() => toggleSpot("n-0")}
                className={cn(
                  "tap h-9 rounded-lg border px-3.5 text-[11.5px] font-extrabold transition-all",
                  selected.includes("n-0")
                    ? "border-[#FFA200] bg-[#10D981]/30 text-white"
                    : "border-[#10D981]/45 bg-[#10D981]/15 text-[#10D981] hover:border-[#10D981]",
                )}
              >
                0 · Зеро
              </button>
            </div>
            {/* Европейская сетка: 3 ряда (верхний 3,6..36; средний 2,5..35; нижний 1,4..34) */}
            <div
              className={cn(
                "grid grid-cols-6 gap-1 sm:grid-cols-12",
                !numbersOpen && "hidden sm:grid",
              )}
            >
              {[3, 2, 1].flatMap((rowOffset) =>
                Array.from({ length: 12 }, (_, col) => col * 3 + rowOffset),
              ).map((num) => {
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
                        ? "border-[#FFA200] bg-[#FFA200]/25 text-[#FFE08C] ring-1 ring-[#FFA200]"
                        : hit
                          ? "border-[#10D981] bg-[#10D981]/30 text-white"
                          : red
                            ? "border-[#EF4444]/35 bg-[#C81E2B]/18 text-[#FCA5A5] hover:border-[#EF4444]"
                            : "border-white/10 bg-[#1B1E2B] text-[#E2E8F0] hover:border-[#FFA200]/50",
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

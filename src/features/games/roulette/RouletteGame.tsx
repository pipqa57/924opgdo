import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GameShell } from "../GameShell";
import { BetPanel, Field, useStakeBounds } from "../BetPanel";
import { GAMES_BY_ID } from "@/data/games";
import { useStore } from "@/store/store";
import { randomInt } from "@/lib/rng";
import { cn, formatCoins } from "@/lib/format";
import { sfx } from "@/lib/sound";
import { RotateCw, Trash2, Undo2 } from "lucide-react";
import {
  WHEEL_SEQUENCE,
  betWins,
  colorOf,
  describeBet,
  totalStake,
  rtpOf,
  type BetKind,
  type RouletteBet,
} from "@/lib/roulette";
import { initRouletteRound } from "@/lib/rouletteRound";

/**
 * Европейская рулетка: одно зеро, таблица чисел и ставки на число, цвет,
 * чётность, дюжину и колонку.
 *
 * Игровой цикл отличается от остальных режимов каталога: сначала игрок
 * собирает НЕСКОЛЬКО ставок на поле (ключевое решение — распределение риска),
 * затем один спин закрывает весь раунд. Сумма списывается сразу за весь набор,
 * выплаты считаются чистой функцией из `lib/roulette.ts`.
 *
 * Исход выбирается CSPRNG ДО анимации: колесо — только визуализация уже
 * известного результата, поэтому подкрутить его анимацией невозможно.
 */

type Selection = { kind: BetKind; value?: number };

/** Длительность показа вращения; при reduced motion колесо не крутится долго. */
const SPIN_MS = 4200;
const SPIN_MS_REDUCED = 500;

interface PendingSpin {
  betId: string;
  number: number;
  payout: number;
  stake: number;
}

export function RouletteGame() {
  const game = GAMES_BY_ID.roulette;
  const { min, max } = useStakeBounds(game);
  const balance = useStore((s) => s.balance);
  const reducedMotion = useStore((s) => s.settings.reducedMotion);
  const startBet = useStore((s) => s.startBet);
  const finishBet = useStore((s) => s.finishBet);
  const pushToast = useStore((s) => s.pushToast);

  // Фишка — единственный источник суммы ставки: одно нажатие по полю = одна
  // фишка. Поэтому в панели нет «мёртвого» поля ввода, которое никуда не идёт.
  const [chip, setChip] = useState(game.minBet);
  const [bets, setBets] = useState<RouletteBet[]>([]);
  const [spinning, setSpinning] = useState(false);
  const [angle, setAngle] = useState(0);
  const [result, setResult] = useState<number | null>(null);
  const [history, setHistory] = useState<{ id: string; n: number; payout: number }[]>([]);
  const [lastWin, setLastWin] = useState<number | null>(null);
  const angleRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  /** Незакрытый раунд: нужен, чтобы уход с экрана не «съел» ставку. */
  const pendingRef = useRef<PendingSpin | null>(null);
  const mountedRef = useRef(true);

  const stake = useMemo(() => totalStake(bets), [bets]);
  const spinMs = reducedMotion ? SPIN_MS_REDUCED : SPIN_MS;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      // Исход уже зафиксирован CSPRNG до анимации, поэтому при уходе с экрана
      // раунд рассчитывается по сохранённому результату, а не возвращается.
      const pending = pendingRef.current;
      pendingRef.current = null;
      if (pending) {
        finishBet(pending.betId, {
          payout: pending.payout,
          multiplier:
            pending.stake > 0 ? Math.round((pending.payout / pending.stake) * 100) / 100 : 0,
          meta: { number: pending.number, bets: 1, settledOnExit: 1 },
        });
      }
    };
  }, [finishBet]);

  const addBet = (selection: Selection) => {
    if (spinning) return;
    sfx.chip();
    setBets((prev) => {
      const index = prev.findIndex(
        (b) => b.kind === selection.kind && b.value === selection.value,
      );
      if (index >= 0) {
        const next = [...prev];
        // Сумма по одной позиции не может выйти за лимит стола и за баланс.
        const cap = Math.min(game.maxBet, Math.max(0, balance));
        const merged = Math.min(cap, next[index].amount + chip);
        next[index] = { ...next[index], amount: merged };
        return next;
      }
      const cap = Math.min(game.maxBet, Math.max(0, balance));
      return [...prev, { ...selection, amount: Math.max(0, Math.min(cap, chip)) }];
    });
  };

  const undo = () => {
    if (spinning) return;
    sfx.click();
    setBets((prev) => prev.slice(0, -1));
  };

  const clearBets = () => {
    if (spinning) return;
    sfx.click();
    setBets([]);
  };

  /** Единственная точка расчёта: идемпотентна, вызывается из таймера и unmount. */
  const settle = (pending: PendingSpin) => {
    finishBet(pending.betId, {
      payout: pending.payout,
      multiplier:
        pending.stake > 0 ? Math.round((pending.payout / pending.stake) * 100) / 100 : 0,
      meta: { number: pending.number, bets: bets.length },
    });
    setLastWin(pending.payout);
    setHistory((h) => [{ id: pending.betId, n: pending.number, payout: pending.payout }, ...h].slice(0, 20));
    setSpinning(false);
    if (pending.payout > pending.stake * 3) sfx.jackpot();
    else if (pending.payout > 0) sfx.win();
    else sfx.lose();
    if (pending.payout > 0) {
      pushToast({
        title: `Выпало ${pending.number} · ${colorOf(pending.number) === "red" ? "красное" : colorOf(pending.number) === "black" ? "чёрное" : "зеро"}`,
        description: `Выплата +${formatCoins(pending.payout)}`,
        variant: "win",
        amount: pending.payout,
      });
    } else {
      pushToast({
        title: `Выпало ${pending.number}`,
        description: "Ставки не сыграли",
        variant: "lose",
      });
    }
  };

  const spin = () => {
    if (spinning || bets.length === 0) return;
    if (stake > balance) {
      pushToast({ title: "Недостаточно монет", description: "Уменьшите сумму ставок", variant: "lose" });
      sfx.error();
      return;
    }

    /*
     * Порядок важен: сначала CSPRNG выбирает сектор и считается выплата, и
     * только потом списывается ставка вместе с сохранённым исходом. Если
     * игрок закроет вкладку во время вращения, сверка после перезагрузки
     * выплатит уже известный результат, а не вернёт ставку «бесплатно».
     */
    const round = initRouletteRound(bets);
    const n = round.number;
    const payout = round.payout;
    const multiplier = round.multiplier;
    const index = round.index;

    const res = startBet("roulette", stake, {
      kind: "instant",
      outcome: { payout, multiplier, meta: { number: n, bets: bets.length } },
    });
    if (!res.ok || !res.betId) return;
    const betId = res.betId;

    setSpinning(true);
    setLastWin(null);

    const step = 360 / WHEEL_SEQUENCE.length;
    const targetCenter = index * step + step / 2;
    const turns = 5 + randomInt(3);
    // Джиттер — только визуальный: он не меняет уже выбранный сектор.
    const jitter = (randomInt(1001) / 1000 - 0.5) * step * 0.4;
    const next =
      angleRef.current + turns * 360 + ((360 - targetCenter + 360) % 360) + jitter;
    angleRef.current = next;
    setAngle(next);
    sfx.bet();

    const pending: PendingSpin = { betId, number: n, payout, stake };
    pendingRef.current = pending;
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      if (!mountedRef.current) return;
      pendingRef.current = null;
      settle(pending);
    }, spinMs);
  };

  const numbers = Array.from({ length: 37 }, (_, i) => i);
  const evenMoney: { kind: BetKind; label: string; tone: "loss" | "neutral" }[] = [
    { kind: "red", label: "Красное", tone: "loss" },
    { kind: "black", label: "Чёрное", tone: "neutral" },
    { kind: "odd", label: "Нечёт", tone: "neutral" },
    { kind: "even", label: "Чёт", tone: "neutral" },
    { kind: "low", label: "1–18", tone: "neutral" },
    { kind: "high", label: "19–36", tone: "neutral" },
  ];

  return (
    <GameShell
      game={game}
      history={
        <div className="flex flex-wrap gap-1.5">
          {history.length === 0 && (
            <span className="px-1 py-2 text-body-sm text-text-3">
              История появится после первого спина
            </span>
          )}
          {history.map((h) => (
            <span
              key={h.id}
              className={cn(
                "num grid h-7 w-7 place-items-center rounded-sm text-caption font-bold",
                colorOf(h.n) === "red"
                  ? "bg-loss/20 text-loss"
                  : colorOf(h.n) === "black"
                    ? "bg-raised text-text-1"
                    : "bg-win/20 text-win",
              )}
              title={`Выпало ${h.n} · выплата ${formatCoins(h.payout)}`}
            >
              {h.n}
            </span>
          ))}
        </div>
      }
      info={
        <>
          <p>
            Европейская рулетка: 37 секторов и одно зеро. Все исходы равновероятны,
            выплаты стандартные — 35:1 на число, 2:1 на дюжину и колонку, 1:1 на
            цвет, чётность и половину диапазона.
          </p>
          <p>
            Собирайте несколько ставок за раунд: шире покрытие — чаще выигрыш и
            меньше множитель. Один спин рассчитывает весь набор.
          </p>
          <div className="rounded-sm border border-line-strong bg-raised p-3 text-body-sm text-text-2">
            <p className="mb-1 font-semibold text-text-1">RTP</p>
            У всех ставок одинаковый RTP:{" "}
            <span className="num text-text-1">{(rtpOf("red") * 100).toFixed(2)}%</span>{" "}
            за счёт одного зеро. Шансы не подкручиваются, преимущество дома
            ровно 1/37 ≈ 2.70%.
          </div>
        </>
      }
      side={
        <>
          <BetPanel
            game={game}
            title="Фишка"
            stake={chip}
            onStake={(v) => setChip(Math.max(min, Math.min(max, Math.round(v))))}
            disabled={stake > balance}
            footer={
              <>
                <div className="mb-2 flex items-center justify-between rounded-sm border border-line-strong bg-raised px-2.5 py-2">
                  <span className="text-caption text-text-3">Сумма ставок</span>
                  <span className="num text-body font-bold text-text-1">
                    {formatCoins(stake)}
                  </span>
                </div>
                <div className="mb-2 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={undo}
                    disabled={spinning || bets.length === 0}
                    className="btn-quiet tap min-h-11 py-2 text-body-sm disabled:opacity-40"
                  >
                    <Undo2 size={14} /> Отменить
                  </button>
                  <button
                    type="button"
                    onClick={clearBets}
                    disabled={spinning || bets.length === 0}
                    className="btn-quiet tap min-h-11 py-2 text-body-sm disabled:opacity-40"
                  >
                    <Trash2 size={14} /> Очистить
                  </button>
                </div>
                <button
                  type="button"
                  onClick={spin}
                  disabled={spinning || bets.length === 0 || stake > balance}
                  className="btn-brand tap w-full py-3 text-body"
                  data-primary-action=""
                >
                  <RotateCw size={17} className={spinning ? "animate-spin" : ""} />
                  {spinning ? "Крутится…" : `Спин · ${formatCoins(stake)}`}
                </button>
              </>
            }
          >
            <Field label="Готовые ставки">
              <div className="grid grid-cols-3 gap-1.5">
                {evenMoney.map((b) => {
                  const active = bets.some((x) => x.kind === b.kind);
                  return (
                    <button
                      key={b.kind}
                      type="button"
                      disabled={spinning}
                      onClick={() => addBet({ kind: b.kind })}
                      className={cn(
                        "tap rounded-sm border py-2 text-caption font-semibold transition-colors",
                        b.tone === "loss"
                          ? "border-loss/40 bg-loss/12 text-loss"
                          : "border-line-strong bg-raised text-text-2 hover:text-text-1",
                        active && "ring-2 ring-brand ring-offset-1 ring-offset-base",
                      )}
                    >
                      {b.label}
                    </button>
                  );
                })}
              </div>
            </Field>
          </BetPanel>

          <AnimatePresence>
            {lastWin !== null && !spinning && result !== null && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={cn(
                  "surface border p-4",
                  lastWin > 0 ? "border-win/30" : "border-line-strong",
                )}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "num grid h-8 w-8 place-items-center rounded-sm text-body font-bold",
                      colorOf(result) === "red"
                        ? "bg-loss/20 text-loss"
                        : colorOf(result) === "black"
                          ? "bg-raised text-text-1"
                          : "bg-win/20 text-win",
                    )}
                  >
                    {result}
                  </span>
                  <div>
                    <p className="text-body-sm font-bold text-text-1">Выпало {result}</p>
                    <p className="text-caption text-text-3">
                      {colorOf(result) === "red"
                        ? "красное"
                        : colorOf(result) === "black"
                          ? "чёрное"
                          : "зеро"}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "num ml-auto text-title font-bold",
                      lastWin > 0 ? "text-win" : "text-text-3",
                    )}
                  >
                    {lastWin > 0 ? `+${formatCoins(lastWin)}` : "0"}
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      }
    >
      <div className="game-stage relative overflow-hidden rounded-md border border-line-strong">
        {/* ── правила в двух строках: видны ДО первой ставки ── */}
        <div className="border-b border-line-strong bg-raised/60 px-3 py-2 text-caption text-text-2">
          <span className="font-semibold text-text-1">Как играть:</span> выберите
          фишку справа, нажмите на поле (можно несколько раз и на разные
          варианты) и запустите спин. Выигрышные ставки получают выплату, зеро
          забирает ставки на цвет, чётность и половину.
        </div>

        {/* ── колесо ── */}
        <div className="relative flex justify-center px-3 pt-4">
          <div className="relative w-full max-w-[340px]">
            <svg viewBox="0 0 340 340" className="h-auto w-full" role="img" aria-label="Колесо европейской рулетки, 37 секторов">
              <defs>
                <radialGradient id="roul-center" cx="40%" cy="35%" r="70%">
                  <stop offset="0%" stopColor="var(--bg-raised)" />
                  <stop offset="100%" stopColor="var(--bg-base)" />
                </radialGradient>
              </defs>
              <g
                style={{
                  transform: `rotate(${angle}deg)`,
                  transformOrigin: "170px 170px",
                  transition: spinning
                    ? `transform ${spinMs}ms cubic-bezier(0.15, 0.9, 0.1, 1)`
                    : "none",
                }}
              >
                {WHEEL_SEQUENCE.map((n, i) => {
                  const step = 360 / WHEEL_SEQUENCE.length;
                  const start = (i * step * Math.PI) / 180;
                  const end = ((i + 1) * step * Math.PI) / 180;
                  const r = 150;
                  const cx = 170;
                  const cy = 170;
                  const x1 = cx + r * Math.cos(start);
                  const y1 = cy + r * Math.sin(start);
                  const x2 = cx + r * Math.cos(end);
                  const y2 = cy + r * Math.sin(end);
                  const color = colorOf(n);
                  const fill =
                    color === "red"
                      ? "rgb(var(--loss-rgb) / 0.55)"
                      : color === "green"
                        ? "rgb(var(--win-rgb) / 0.45)"
                        : "rgb(var(--bg-raised-rgb))";
                  const mid = (i * step + step / 2) * (Math.PI / 180);
                  const tx = cx + (r - 24) * Math.cos(mid);
                  const ty = cy + (r - 24) * Math.sin(mid);
                  const isWinner = result === n && !spinning;
                  return (
                    <g key={n}>
                      <path
                        d={`M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2} Z`}
                        fill={fill}
                        stroke={isWinner ? "rgb(var(--brand-rgb))" : "rgb(var(--line-strong-rgb))"}
                        strokeWidth={isWinner ? 2 : 1}
                      />
                      <text
                        x={tx}
                        y={ty}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontSize="11"
                        fontWeight="700"
                        fill="var(--text-1)"
                        transform={`rotate(${i * step + step / 2} ${tx} ${ty})`}
                      >
                        {n}
                      </text>
                    </g>
                  );
                })}
                <circle cx="170" cy="170" r="42" fill="url(#roul-center)" stroke="var(--line-strong)" strokeWidth="2" />
                <circle cx="170" cy="170" r="8" fill="var(--brand)" />
              </g>
              {/* указатель сверху: показывает выпавший сектор */}
              <path d="M170 6 L180 24 L160 24 Z" fill="var(--brand)" />
            </svg>
          </div>
        </div>

        {/* ── таблица чисел ── */}
        <div className="mt-4 px-3 pb-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-caption font-semibold uppercase tracking-[0.08em] text-text-3">
              Ставка на число
            </span>
            <span className="text-caption text-text-3">35:1</span>
          </div>
          <div className="grid grid-cols-9 gap-1 sm:grid-cols-[repeat(13,minmax(0,1fr))]">
            <button
              type="button"
              disabled={spinning}
              onClick={() => addBet({ kind: "straight", value: 0 })}
              className={cn(
                "tap col-span-1 grid h-9 place-items-center rounded-sm text-caption font-bold",
                "bg-win/20 text-win hover:bg-win/30",
                bets.some((b) => b.kind === "straight" && b.value === 0) &&
                  "ring-2 ring-brand ring-offset-1 ring-offset-base",
              )}
              aria-label="Ставка на число 0 (зеро)"
            >
              0
            </button>
            {numbers.slice(1).map((n) => {
              const active = bets.some((b) => b.kind === "straight" && b.value === n);
              return (
                <button
                  key={n}
                  type="button"
                  disabled={spinning}
                  onClick={() => addBet({ kind: "straight", value: n })}
                  aria-label={`Ставка на число ${n}`}
                  className={cn(
                    "tap grid h-9 place-items-center rounded-sm border text-caption font-bold transition-colors",
                    colorOf(n) === "red"
                      ? "border-loss/30 bg-loss/12 text-loss"
                      : "border-line-strong bg-raised text-text-1",
                    active && "ring-2 ring-brand ring-offset-1 ring-offset-base",
                  )}
                >
                  {n}
                </button>
              );
            })}
          </div>

          <div className="mt-2 grid grid-cols-3 gap-1">
            {[0, 1, 2].map((d) => (
              <button
                key={d}
                type="button"
                disabled={spinning}
                onClick={() => addBet({ kind: "dozen", value: d })}
                className={cn(
                  "tap rounded-sm border border-line-strong bg-raised py-2 text-caption font-semibold text-text-2 hover:text-text-1",
                  bets.some((b) => b.kind === "dozen" && b.value === d) &&
                    "ring-2 ring-brand ring-offset-1 ring-offset-base",
                )}
              >
                {d === 0 ? "1–12" : d === 1 ? "13–24" : "25–36"} · 2:1
              </button>
            ))}
          </div>
          <div className="mt-1.5 grid grid-cols-3 gap-1">
            {[0, 1, 2].map((c) => (
              <button
                key={c}
                type="button"
                disabled={spinning}
                onClick={() => addBet({ kind: "column", value: c })}
                className={cn(
                  "tap rounded-sm border border-line-strong bg-raised py-2 text-caption font-semibold text-text-2 hover:text-text-1",
                  bets.some((b) => b.kind === "column" && b.value === c) &&
                    "ring-2 ring-brand ring-offset-1 ring-offset-base",
                )}
              >
                Колонка {c + 1} · 2:1
              </button>
            ))}
          </div>
        </div>

        {/* ── собранные ставки ── */}
        {bets.length > 0 && (
          <div className="border-t border-line-strong bg-surface px-3 py-2">
            <div className="flex flex-wrap gap-1.5">
              {bets.map((b, i) => (
                <span
                  key={`${b.kind}-${b.value ?? i}`}
                  className="num rounded-full border border-brand/35 bg-brand/10 px-2 py-0.5 text-caption text-brand"
                >
                  {describeBet(b)}
                  {betWins(b, result ?? -1) && result !== null && !spinning ? " ✓" : ""}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </GameShell>
  );
}

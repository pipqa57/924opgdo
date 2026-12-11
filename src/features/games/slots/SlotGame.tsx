import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GameShell } from "../GameShell";
import { BetPanel, Field, useStakeBounds } from "../BetPanel";
import { GAMES_BY_ID } from "@/data/games";
import { useStore } from "@/store/store";
import { cn, formatCoins, formatMultiplier } from "@/lib/format";
import { sfx } from "@/lib/sound";
import { SLOT_CONFIGS, type SlotConfig, type SlotSymbol } from "./config";
import { evaluateSpin, spinGrid, type SpinEvaluation } from "./engine";
import { SlotSymbolArt } from "./SlotSymbolArt";
import { Modal } from "@/components/ui";
import {
  BookOpen,
  Crown,
  Gauge,
  RotateCw,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";

const CELL_H = 88;
const REEL_H = CELL_H * 3;

function Reel({
  column,
  pool,
  spinning,
  justStopped,
  theme,
}: {
  column: SlotSymbol[];
  pool: SlotSymbol[];
  spinning: boolean;
  justStopped: boolean;
  theme: SlotConfig["theme"];
}) {
  const strip = useMemo(() => {
    const base =
      pool.length >= 6 ? pool.slice(0, 6) : [...pool, ...pool].slice(0, 6);
    return [...base, ...base];
  }, [pool]);

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-lg border border-white/[0.08] shadow-[inset_0_16px_28px_rgba(0,0,0,0.92),inset_0_-16px_28px_rgba(0,0,0,0.92)]",
        theme.reelBg,
      )}
      style={{ height: REEL_H }}
    >
      {/* Цилиндрическая подсветка и глубокое затенение барабана */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-11 bg-gradient-to-b from-black/95 via-black/55 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 top-1/2 z-10 h-20 -translate-y-1/2 bg-gradient-to-b from-transparent via-white/[0.045] to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-11 bg-gradient-to-t from-black/95 via-black/55 to-transparent" />
      {/* Разделительные швы барабанной ленты */}
      <div className="pointer-events-none absolute inset-x-2 top-1/3 z-10 h-px bg-white/[0.07]" />
      <div className="pointer-events-none absolute inset-x-2 top-2/3 z-10 h-px bg-white/[0.07]" />

      {spinning ? (
        <div className="animate-reel-scroll reel-blur">
          {strip.map((symbol, i) => (
            <div
              key={i}
              className="grid place-items-center border-b border-white/[0.04]"
              style={{ height: CELL_H }}
            >
              <SymbolFace symbol={symbol} />
            </div>
          ))}
        </div>
      ) : (
        <div
          className={cn("sr-only", justStopped && "animate-reel-land")}
          aria-hidden="true"
        >
          {column.map((s) => s.name).join(" ")}
        </div>
      )}
      {spinning && (
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-gold-300/[0.08] to-transparent" />
      )}
    </div>
  );
}

function SymbolFace({
  symbol,
  highlighted,
  big,
}: {
  symbol: SlotSymbol;
  highlighted?: boolean;
  big?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative grid place-items-center transition-transform duration-200",
        highlighted && "scale-110",
      )}
    >
      <SlotSymbolArt
        symbol={symbol}
        highlighted={highlighted}
        className={
          big ? "h-12 w-12 sm:h-14 sm:w-14" : "h-10 w-10 sm:h-12 sm:w-12"
        }
      />
      {symbol.kind === "wild" && (
        <span className="absolute -bottom-1 rounded border border-gold-300/60 bg-[#140F08]/95 px-1.5 py-[1px] text-[7.5px] font-black uppercase tracking-widest text-gold-200 shadow-sm">
          WILD
        </span>
      )}
      {symbol.kind === "scatter" && (
        <span className="absolute -bottom-1 rounded bg-gold-grad px-1.5 py-[1px] text-[7.5px] font-black uppercase tracking-widest text-[#1e1204] shadow-sm">
          SCAT
        </span>
      )}
    </div>
  );
}

export function SlotGame({ slotId = "classic" }: { slotId?: string }) {
  const [activeSlotId, setActiveSlotId] = useState(slotId);
  const meta = GAMES_BY_ID["slots-classic"];
  const config = SLOT_CONFIGS[activeSlotId] ?? SLOT_CONFIGS.classic;
  const game = meta;
  const { max } = useStakeBounds(game);
  const balance = useStore((s) => s.balance);
  const startBet = useStore((s) => s.startBet);
  const finishBet = useStore((s) => s.finishBet);
  const pushToast = useStore((s) => s.pushToast);

  const mock = useMemo(() => {
    if (typeof window === "undefined") return null;
    return new URLSearchParams(window.location.search).get("mock") === "1";
  }, []);
  const mockRound = useMemo(() => {
    if (!mock) return null;
    const startingBet = Math.max(game.minBet, config.lines.length * 20);
    let best: { grid: ReturnType<typeof spinGrid>; ev: SpinEvaluation } | null =
      null;
    for (let i = 0; i < 200; i++) {
      const g = spinGrid(config);
      const ev = evaluateSpin(config, g, startingBet);
      if (!best || ev.totalPayout > best.ev.totalPayout) best = { grid: g, ev };
      if (ev.lineWins.length > 1) break;
    }
    return best;
  }, [mock, config, game.minBet]);

  const [stake, setStake] = useState(
    Math.max(game.minBet, config.lines.length * 20),
  );
  const [grid, setGrid] = useState(() => mockRound?.grid ?? spinGrid(config));
  const [spinning, setSpinning] = useState(false);
  const [leverPulled, setLeverPulled] = useState(false);
  const [paytableOpen, setPaytableOpen] = useState(false);
  const [stoppedReels, setStoppedReels] = useState<boolean[]>(() =>
    Array(config.reels).fill(true),
  );
  const [landedKey, setLandedKey] = useState(0);
  const [evaluation, setEvaluation] = useState<SpinEvaluation | null>(() =>
    mockRound ? mockRound.ev : null,
  );
  const [turbo, setTurbo] = useState(false);
  const [auto, setAuto] = useState(0);
  const [lastWin, setLastWin] = useState<number | null>(() =>
    mockRound ? mockRound.ev.totalPayout : null,
  );
  const [history, setHistory] = useState<
    { id: string; multiplier: number; win: number }[]
  >([]);
  const spinningRef = useRef(false);
  const autoRef = useRef(0);
  const stakeRef = useRef(stake);
  stakeRef.current = stake;
  const timersRef = useRef<number[]>([]);
  const betIdRef = useRef<string | null>(null);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearTimers();
      autoRef.current = 0;
      if (betIdRef.current && spinningRef.current) {
        useStore.getState().refundBet(betIdRef.current);
        betIdRef.current = null;
      }
    };
  }, []);

  const switchMachine = (nextId: string) => {
    if (spinningRef.current || nextId === activeSlotId) return;
    const nextCfg = SLOT_CONFIGS[nextId];
    if (!nextCfg) return;
    sfx.click();
    setAuto(0);
    autoRef.current = 0;
    setActiveSlotId(nextId);
    setGrid(spinGrid(nextCfg));
    setStoppedReels(Array(nextCfg.reels).fill(true));
    setEvaluation(null);
    setLastWin(null);
  };

  const totalBet = stake;
  const lineBet = totalBet / config.lines.length;

  const runSpin = useCallback(() => {
    if (spinningRef.current) return;
    const bet = stakeRef.current;
    if (bet > useStore.getState().balance) {
      setAuto(0);
      autoRef.current = 0;
      pushToast({
        title: "Недостаточно монет",
        description: "Пополните баланс",
        variant: "lose",
      });
      sfx.error();
      return;
    }
    const res = startBet(game.id, bet);
    if (!res.ok || !res.betId) {
      setAuto(0);
      autoRef.current = 0;
      return;
    }
    clearTimers();
    const betId = res.betId;
    betIdRef.current = betId;
    spinningRef.current = true;
    setSpinning(true);
    setLeverPulled(true);
    setStoppedReels(Array(config.reels).fill(false));
    setEvaluation(null);
    setLastWin(null);
    sfx.spin();

    const leverRelease = window.setTimeout(() => setLeverPulled(false), 360);
    timersRef.current.push(leverRelease);

    const nextGrid = spinGrid(config);
    const ev = evaluateSpin(config, nextGrid, bet);
    const baseDelay = turbo ? 220 : 520;
    const gap = turbo ? 100 : 220;

    nextGrid.forEach((_, r) => {
      const t = window.setTimeout(() => {
        sfx.reelStop(r);
        setGrid((prev) =>
          prev.map((col, idx) => (idx === r ? nextGrid[r] : col)),
        );
        setStoppedReels((prev) => prev.map((s, idx) => (idx === r ? true : s)));
        setLandedKey((k) => k + 1);
      }, baseDelay + r * gap);
      timersRef.current.push(t);
    });

    const totalDelay = baseDelay + (config.reels - 1) * gap + 100;
    const doneTimer = window.setTimeout(() => {
      setGrid(nextGrid);
      setStoppedReels(Array(config.reels).fill(true));
      setSpinning(false);
      spinningRef.current = false;
      betIdRef.current = null;
      setEvaluation(ev);
      setLastWin(ev.totalPayout);
      finishBet(betId, {
        payout: ev.totalPayout,
        multiplier: ev.totalMultiplier,
        meta: { slot: config.id, lines: ev.lineWins.length },
      });
      setHistory((h) =>
        [
          {
            id: `${Date.now()}-${Math.random()}`,
            multiplier: ev.totalMultiplier,
            win: ev.totalPayout,
          },
          ...h,
        ].slice(0, 20),
      );

      if (ev.totalPayout > 0) {
        if (ev.totalMultiplier >= 20) sfx.jackpot();
        else if (ev.totalMultiplier >= 5) sfx.bigWin();
        else sfx.win();
        if (ev.totalMultiplier >= 5) {
          pushToast({
            title:
              ev.totalMultiplier >= 20 ? "Мега-занос!" : "Крупный выигрыш",
            description: `${formatMultiplier(ev.totalMultiplier)} · +${formatCoins(ev.totalPayout)}`,
            variant: "win",
            amount: ev.totalPayout,
          });
        }
      } else {
        sfx.tick();
      }

      if (autoRef.current > 0) {
        autoRef.current -= 1;
        setAuto(autoRef.current);
        if (autoRef.current > 0) {
          const nextSpin = window.setTimeout(() => runSpin(), turbo ? 340 : 850);
          timersRef.current.push(nextSpin);
        }
      }
    }, totalDelay);
    timersRef.current.push(doneTimer);
  }, [config, finishBet, game.id, pushToast, startBet, turbo]);

  const startAuto = (count: number) => {
    if (spinningRef.current) return;
    autoRef.current = count;
    setAuto(count);
    runSpin();
  };

  const stopAuto = () => {
    autoRef.current = 0;
    setAuto(0);
  };

  const winCells = useMemo(() => {
    const set = new Set<string>();
    if (!evaluation) return set;
    evaluation.lineWins.forEach((w) =>
      w.positions.forEach((p) => set.add(`${p.reel}-${p.row}`)),
    );
    evaluation.scatterWin?.positions.forEach((p) =>
      set.add(`${p.reel}-${p.row}`),
    );
    return set;
  }, [evaluation]);

  const topLine = evaluation?.lineWins[0];

  const paytableRows = useMemo(
    () => [...config.symbols].sort((a, b) => b.pays[0] - a.pays[0]),
    [config.symbols],
  );

  const visiblePaylines = config.lines.slice(0, 9);
  const jackpotPool = Math.min(
    config.maxWinMultiplier * totalBet,
    max * config.maxWinMultiplier,
  );

  return (
    <GameShell
      game={game}
      history={
        <div className="flex flex-wrap gap-1.5">
          {history.length === 0 && (
            <span className="px-1 py-2 text-[12px] text-white/30">
              Спины появятся здесь
            </span>
          )}
          {history.map((h) => (
            <span
              key={h.id}
              className={cn(
                "num rounded-md border px-2 py-1 text-[11px] font-bold",
                h.win > 0
                  ? h.multiplier >= 10
                    ? "border-gold-400/45 bg-gold-400/12 text-gold-300"
                    : "border-jade-400/35 bg-jade-400/10 text-jade-300"
                  : "border-white/[0.07] bg-white/[0.03] text-white/35",
              )}
            >
              {h.win > 0 ? formatMultiplier(h.multiplier) : "—"}
            </span>
          ))}
        </div>
      }
      info={
        <>
          <p>{config.description}</p>
          <ul className="space-y-1 text-[12px] text-white/45">
            {config.rules.map((r, i) => (
              <li key={i}>• {r}</li>
            ))}
            <li>
              • RTP {game.rtp}% · волатильность {game.volatility}
            </li>
          </ul>
          <div className="rounded-xl border border-gold-400/15 bg-black/30 p-3">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-gold-300/65">
              Таблица выплат (× ставки на линию)
            </p>
            <div className="space-y-1.5">
              {paytableRows.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center gap-2.5 text-[11.5px]"
                >
                  <SlotSymbolArt symbol={s} className="h-6 w-6 shrink-0" />
                  <span className="w-24 truncate text-white/60">{s.name}</span>
                  <span className="num ml-auto flex gap-1.5">
                    {s.pays.map((p, i) => (
                      <span
                        key={i}
                        className="rounded bg-white/[0.05] px-1.5 py-0.5 text-white/75"
                      >
                        {i + 3}× {p}×
                      </span>
                    ))}
                  </span>
                </div>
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
            onStake={(v) => setStake(Math.max(game.minBet, v))}
            disabled={stake > balance || spinning}
            title="Общая ставка"
            footer={
              <>
                <div className="mb-2 grid grid-cols-2 divide-x divide-gold-400/15 border-y border-gold-400/15 py-2">
                  <div className="pr-2.5">
                    <p className="text-[10px] uppercase tracking-wider text-white/35">
                      На линию
                    </p>
                    <p className="num text-[13px] font-bold text-white">
                      {formatCoins(lineBet)}
                    </p>
                  </div>
                  <div className="pl-2.5">
                    <p className="text-[10px] uppercase tracking-wider text-white/35">
                      Линий
                    </p>
                    <p className="num text-[13px] font-bold text-white">
                      {config.lines.length}
                    </p>
                  </div>
                </div>
                {auto > 0 ? (
                  <button
                    type="button"
                    onClick={stopAuto}
                    className="btn-danger tap w-full py-3.5 text-[15px]"
                  >
                    Остановить авто ({auto})
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={runSpin}
                    disabled={spinning || stake > balance}
                    className="btn-primary tap w-full py-3.5 text-[15px] sm:py-3"
                  >
                    <RotateCw
                      size={17}
                      className={spinning ? "animate-spin" : ""}
                    />
                    {spinning
                      ? "Вращение…"
                      : `Крутить · ${formatCoins(totalBet)}`}
                  </button>
                )}
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {[10, 25, 50].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => startAuto(n)}
                      disabled={spinning && auto === 0}
                      className="tap btn-soft h-9 py-2 text-[12px]"
                    >
                      Авто {n}
                    </button>
                  ))}
                </div>
              </>
            }
          >
            <Field label="Режим автомата">
              <button
                type="button"
                onClick={() => {
                  setTurbo((t) => !t);
                  sfx.click();
                }}
                className={cn(
                  "tap flex h-10 w-full items-center justify-between rounded-lg border px-3 text-[12px] font-semibold",
                  turbo
                    ? "border-gold-400/50 bg-gold-400/12 text-gold-200"
                    : "border-white/[0.08] bg-white/[0.03] text-white/50",
                )}
              >
                <span className="flex items-center gap-1.5">
                  <Gauge size={14} /> Турбо-спин
                </span>
                <span>{turbo ? "ВКЛ" : "ВЫКЛ"}</span>
              </button>
            </Field>
            <Field
              label="Выплаты символов"
              hint={`Макс. выигрыш ${formatCoins(jackpotPool, { compact: true })}`}
            >
              <div className="max-h-[164px] space-y-1 overflow-y-auto pr-1">
                {paytableRows.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center gap-2 rounded-md bg-white/[0.03] px-2 py-1 text-[11px]"
                  >
                    <SlotSymbolArt symbol={s} className="h-5 w-5 shrink-0" />
                    <span className="truncate text-white/55">{s.name}</span>
                    <span className="num ml-auto text-white/75">
                      3:{s.pays[0]} · 4:{s.pays[1]} · 5:{s.pays[2]}
                    </span>
                  </div>
                ))}
              </div>
            </Field>
          </BetPanel>

          <AnimatePresence>
            {lastWin !== null && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={cn(
                  "border-t pt-3",
                  lastWin > 0 ? "border-gold-400/35" : "border-white/[0.08]",
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-gold-300/65">
                    {lastWin > 0 ? (
                      <Trophy size={12} className="text-gold-300" />
                    ) : (
                      <Sparkles size={12} />
                    )}{" "}
                    Последний спин
                  </span>
                  <span className="num text-[11px] text-white/40">
                    {evaluation?.totalMultiplier
                      ? formatMultiplier(evaluation.totalMultiplier)
                      : "—"}
                  </span>
                </div>
                <p
                  className={cn(
                    "num mt-1 font-display text-2xl font-extrabold",
                    lastWin > 0 ? "text-gold-300" : "text-white/35",
                  )}
                >
                  {lastWin > 0 ? `+${formatCoins(lastWin)}` : "0"}
                </p>
                {evaluation && evaluation.lineWins.length > 0 && (
                  <p className="mt-0.5 text-[11px] text-white/45">
                    {evaluation.lineWins.length}{" "}
                    {evaluation.lineWins.length === 1 ? "линия" : "линий"} ·{" "}
                    {evaluation.scatterWin ? "scatter " : ""}
                    {topLine
                      ? `${config.symbols.find((s) => s.id === topLine.symbolId)?.name}`
                      : ""}
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </>
      }
    >
      {/* РЕАЛИСТИЧНЫЙ КОРПУС ИГРОВОГО АВТОМАТА + МЕХАНИЧЕСКИЙ РЫЧАГ */}
      <div className="flex items-center justify-center gap-2 sm:gap-3">
        {/* ОСНОВНОЙ КОРПУС АВТОМАТА */}
        <div
          className={cn(
            "relative flex-1 overflow-hidden rounded-[24px] border-[3px] p-2.5 shadow-[inset_0_2px_0_rgba(255,255,255,0.18),inset_0_-4px_12px_rgba(0,0,0,0.85),0_28px_60px_-20px_rgba(0,0,0,0.98)] sm:p-4",
            config.theme.frame,
            config.theme.cabinet,
          )}
        >
          {/* Металлическая внутренняя фаска корпуса + угловые заклёпки */}
          <div className="pointer-events-none absolute inset-1 rounded-[19px] border border-white/[0.08]" />
          <div className="pointer-events-none absolute left-2.5 top-2.5 h-2 w-2 rounded-full border border-white/25 bg-gradient-to-br from-white/50 to-black/60" />
          <div className="pointer-events-none absolute right-2.5 top-2.5 h-2 w-2 rounded-full border border-white/25 bg-gradient-to-br from-white/50 to-black/60" />
          <div className="pointer-events-none absolute bottom-2.5 left-2.5 h-2 w-2 rounded-full border border-white/25 bg-gradient-to-br from-white/50 to-black/60" />
          <div className="pointer-events-none absolute bottom-2.5 right-2.5 h-2 w-2 rounded-full border border-white/25 bg-gradient-to-br from-white/50 to-black/60" />

          {/* 1. ВЕРХНИЙ СВЕТЯЩИЙСЯ КОЗЫРЁК АВТОМАТА (MARQUEE CROWN) */}
          <div className="relative mb-3 overflow-hidden rounded-2xl border border-gold-400/35 bg-gradient-to-b from-[#17121E] via-[#0E0B14] to-[#08060B] px-3 py-2.5 shadow-[inset_0_1px_0_rgba(251,240,209,0.18)]">
            {/* Светодиодные лампочки по верхнему краю козырька */}
            <div className="mb-2 flex items-center justify-between px-2">
              {Array.from({ length: 11 }).map((_, idx) => {
                const lit =
                  (evaluation && evaluation.totalPayout > 0) ||
                  (spinning && idx % 2 === landedKey % 2) ||
                  (!spinning && idx % 3 === 0);
                return (
                  <span
                    key={idx}
                    className={cn(
                      "h-1.5 w-1.5 rounded-full transition-all duration-150",
                      lit ? "scale-125" : "opacity-30",
                    )}
                    style={{
                      backgroundColor: lit ? config.theme.accent : "#78716C",
                      boxShadow: lit
                        ? `0 0 8px ${config.theme.accent}`
                        : "none",
                    }}
                  />
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className="grid h-8 w-8 place-items-center rounded-lg border border-gold-400/35 bg-black/60"
                  style={{ color: config.theme.accent }}
                >
                  <Crown size={15} />
                </span>
                <div>
                  <h2
                    className="font-display text-[15px] font-black uppercase tracking-[0.18em] sm:text-[17px]"
                    style={{
                      color: config.theme.accent,
                      textShadow: `0 0 18px ${config.theme.accent}45`,
                    }}
                  >
                    {config.name}
                  </h2>
                  <p className="text-[10.5px] font-medium text-white/50">
                    {config.tagline} · {config.lines.length} линий
                  </p>
                </div>
              </div>

              {/* Счётчик Джекпота */}
              <div className="rounded-xl border border-gold-400/30 bg-[#050408] px-3 py-1.5 text-right shadow-[inset_0_2px_8px_rgba(0,0,0,0.9)]">
                <p className="text-[8.5px] font-bold uppercase tracking-[0.22em] text-gold-300/75">
                  MAX JACKPOT · {config.maxWinMultiplier}×
                </p>
                <p className="num font-display text-[15px] font-extrabold leading-tight text-gold-200 sm:text-[17px]">
                  {formatCoins(jackpotPool, { compact: true })} L
                </p>
              </div>
            </div>

            {/* Переключатель моделей кабинетов */}
            <div className="mt-2.5 flex flex-wrap gap-1 border-t border-white/[0.07] pt-2">
              {Object.values(SLOT_CONFIGS).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  disabled={spinning}
                  onClick={() => switchMachine(m.id)}
                  className={cn(
                    "tap h-9 rounded-lg border px-2.5 text-[11px] font-bold transition-all disabled:opacity-45 sm:h-7 sm:px-2.5",
                    activeSlotId === m.id
                      ? "border-gold-400/60 bg-gold-400/18 text-gold-100 shadow-[0_0_12px_rgba(229,191,115,0.22)]"
                      : "border-white/[0.08] bg-white/[0.03] text-white/50 hover:text-white",
                  )}
                >
                  {m.name.replace(" Slots", "")}
                </button>
              ))}
            </div>
          </div>

          {/* 2. ВИТРИНА БАРАБАНОВ С ХРОМИРОВАННОЙ РАМОЙ И БОКОВЫМИ ЛАМПАМИ ЛИНИЙ */}
          <div className="relative flex items-stretch gap-1.5 rounded-2xl border-2 border-white/[0.12] bg-[#040307] p-1.5 shadow-[inset_0_6px_30px_rgba(0,0,0,0.98)] sm:gap-2 sm:p-2.5">
            {/* Левая колонка номеров линий */}
            <div className="hidden flex-col justify-between py-1 sm:flex">
              {visiblePaylines.map((_, i) => {
                const hit = evaluation?.lineWins.some((w) => w.lineIndex === i);
                return (
                  <span
                    key={i}
                    className={cn(
                      "num grid h-5 w-5 place-items-center rounded border text-[9px] font-black transition-all",
                      hit
                        ? "border-white/70 scale-110"
                        : "border-white/[0.08] bg-white/[0.03] text-white/30",
                    )}
                    style={
                      hit
                        ? {
                            background: config.theme.accent,
                            color: "#110d04",
                            boxShadow: `0 0 12px ${config.theme.accent}`,
                          }
                        : undefined
                    }
                  >
                    {i + 1}
                  </span>
                );
              })}
            </div>

            {/* Отсек барабанов */}
            <div className="relative flex-1 overflow-hidden rounded-xl border border-gold-400/20 bg-[#050408] p-1 sm:p-1.5">
              {/* Стеклянный блик витрины автомата */}
              <div className="pointer-events-none absolute inset-0 z-20 bg-[linear-gradient(125deg,rgba(255,255,255,0.06)_0%,transparent_32%,transparent_68%,rgba(255,255,255,0.025)_100%)]" />

              <div
                className="grid gap-1.5 sm:gap-2"
                style={{
                  gridTemplateColumns: `repeat(${config.reels}, minmax(0,1fr))`,
                }}
              >
                {grid.map((column, r) => {
                  const reelSpinning = spinning && !stoppedReels[r];
                  return (
                    <div key={r} className="relative">
                      <Reel
                        column={column}
                        pool={config.symbols}
                        spinning={reelSpinning}
                        justStopped={!reelSpinning && stoppedReels[r]}
                        theme={config.theme}
                      />
                      {!reelSpinning && (
                        <div
                          key={`${r}-${landedKey}`}
                          className="animate-reel-land absolute inset-0 grid"
                          style={{
                            gridTemplateRows: `repeat(${config.rows}, 1fr)`,
                          }}
                        >
                          {column.map((symbol, row) => (
                            <div
                              key={row}
                              className={cn(
                                "relative grid place-items-center transition-all duration-200",
                                winCells.has(`${r}-${row}`) && "z-10",
                              )}
                            >
                              <SymbolFace
                                symbol={symbol}
                                highlighted={winCells.has(`${r}-${row}`)}
                                big
                              />
                              {winCells.has(`${r}-${row}`) && (
                                <motion.span
                                  initial={{ opacity: 0, scale: 0.65 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  className="pointer-events-none absolute inset-1 rounded-lg border-2"
                                  style={{
                                    borderColor: config.theme.accent,
                                    boxShadow: `0 0 22px ${config.theme.accent}90, inset 0 0 16px ${config.theme.accent}35`,
                                  }}
                                />
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Лазерные линии выигрышей */}
              {!spinning && evaluation && evaluation.lineWins.length > 0 && (
                <div className="pointer-events-none absolute inset-1 z-10 sm:inset-1.5">
                  {config.lines.map((lineRows, li) => {
                    const active = evaluation.lineWins.some(
                      (w) => w.lineIndex === li,
                    );
                    if (!active) return null;
                    return (
                      <svg
                        key={li}
                        viewBox="0 0 100 100"
                        preserveAspectRatio="none"
                        className="absolute inset-0 h-full w-full"
                      >
                        <path
                          d={lineRows
                            .map(
                              (row, i) =>
                                `${i === 0 ? "M" : "L"}${((i + 0.5) / config.reels) * 100} ${((row + 0.5) / config.rows) * 100}`,
                            )
                            .join(" ")}
                          fill="none"
                          stroke={config.theme.accent}
                          strokeWidth="2.6"
                          strokeLinecap="round"
                          opacity="0.45"
                        />
                        <path
                          d={lineRows
                            .map(
                              (row, i) =>
                                `${i === 0 ? "M" : "L"}${((i + 0.5) / config.reels) * 100} ${((row + 0.5) / config.rows) * 100}`,
                            )
                            .join(" ")}
                          fill="none"
                          stroke="#fffbe8"
                          strokeWidth="1"
                          strokeLinecap="round"
                          opacity="0.95"
                        />
                      </svg>
                    );
                  })}
                </div>
              )}

              {/* Оверлей крупного / обычного выигрыша на стекле автомата */}
              <AnimatePresence>
                {evaluation && evaluation.totalPayout > 0 && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.84 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.06 }}
                    className="pointer-events-none absolute inset-0 z-30 grid place-items-center"
                  >
                    <div
                      className="rounded-2xl border-2 px-6 py-3.5 text-center backdrop-blur-md"
                      style={{
                        borderColor: config.theme.accent,
                        background: "rgba(6,5,10,0.90)",
                        boxShadow: `0 0 70px -10px ${config.theme.accent}`,
                      }}
                    >
                      <p
                        className="text-[10.5px] font-black uppercase tracking-[0.26em]"
                        style={{ color: config.theme.accent }}
                      >
                        {evaluation.totalMultiplier >= 20
                          ? "МЕГА-ЗАНОС"
                          : evaluation.totalMultiplier >= 5
                            ? "КРУПНЫЙ ВЫИГРЫШ"
                            : "ВЫИГРЫШНАЯ ЛИНИЯ"}
                      </p>
                      <p className="num mt-0.5 font-display text-[32px] font-extrabold leading-none text-white sm:text-[36px]">
                        +{formatCoins(evaluation.totalPayout)}
                      </p>
                      <p className="num mt-1 text-[11.5px] font-semibold text-white/65">
                        {formatMultiplier(evaluation.totalMultiplier)} от ставки
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Правая колонка номеров линий */}
            <div className="hidden flex-col justify-between py-1 sm:flex">
              {visiblePaylines.map((_, i) => {
                const hit = evaluation?.lineWins.some((w) => w.lineIndex === i);
                return (
                  <span
                    key={i}
                    className={cn(
                      "num grid h-5 w-5 place-items-center rounded border text-[9px] font-black transition-all",
                      hit
                        ? "border-white/70 scale-110"
                        : "border-white/[0.08] bg-white/[0.03] text-white/30",
                    )}
                    style={
                      hit
                        ? {
                            background: config.theme.accent,
                            color: "#110d04",
                            boxShadow: `0 0 12px ${config.theme.accent}`,
                          }
                        : undefined
                    }
                  >
                    {i + 1}
                  </span>
                );
              })}
            </div>
          </div>

          {/* 3. НИЖНЯЯ ПРИБОРНАЯ ПАНЕЛЬ КАБИНЕТА (КРЕДИТ / СТАВКА / ВЫИГРЫШ + КНОПКИ АВТОМАТА) */}
          <div className="mt-3 rounded-2xl border border-white/[0.1] bg-gradient-to-b from-[#171822] to-[#0B0C12] p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] sm:p-3">
            {/* Цифровые LED-табло автомата */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-white/[0.07] bg-[#040407] px-2.5 py-1.5 shadow-[inset_0_2px_6px_rgba(0,0,0,0.95)]">
                <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-white/35">
                  КРЕДИТ
                </p>
                <p className="num truncate font-mono text-[13px] font-bold text-gold-200 sm:text-[15px]">
                  {formatCoins(balance, { compact: true })}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-[#040407] px-2.5 py-1.5 shadow-[inset_0_2px_6px_rgba(0,0,0,0.95)]">
                <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-white/35">
                  СТАВКА
                </p>
                <p className="num truncate font-mono text-[13px] font-bold text-white sm:text-[15px]">
                  {formatCoins(totalBet)}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-[#040407] px-2.5 py-1.5 shadow-[inset_0_2px_6px_rgba(0,0,0,0.95)]">
                <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-white/35">
                  ВЫИГРЫШ
                </p>
                <p
                  className={cn(
                    "num truncate font-mono text-[13px] font-bold sm:text-[15px]",
                    lastWin && lastWin > 0 ? "text-jade-300" : "text-white/40",
                  )}
                >
                  {lastWin && lastWin > 0 ? `+${formatCoins(lastWin)}` : "0"}
                </p>
              </div>
            </div>

            {/* Механические клавиши консоли */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    sfx.click();
                    setPaytableOpen(true);
                  }}
                  className="tap inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/[0.12] bg-[#1E212E] px-3 text-[11.5px] font-bold text-white/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_3px_0_#090A0F] active:translate-y-[2px]"
                >
                  <BookOpen size={13} className="text-gold-300" />
                  <span>Выплаты</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTurbo((t) => !t);
                    sfx.click();
                  }}
                  className={cn(
                    "tap inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-[11.5px] font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_3px_0_#090A0F] active:translate-y-[2px]",
                    turbo
                      ? "border-gold-400/55 bg-gold-400/20 text-gold-200"
                      : "border-white/[0.12] bg-[#1E212E] text-white/60",
                  )}
                >
                  <Zap size={13} />
                  <span>Турбо</span>
                </button>
              </div>

              <button
                type="button"
                aria-label="Запустить барабаны"
                disabled={spinning || stake > balance}
                onClick={runSpin}
                className="tap inline-flex h-11 items-center gap-2 rounded-xl border border-gold-200/70 bg-gold-grad px-5 font-display text-[13px] font-black uppercase tracking-[0.14em] text-[#1C1203] shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_4px_0_#7D5411,0_10px_24px_-8px_rgba(229,191,115,0.75)] transition-all active:translate-y-[2px] active:shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_2px_0_#7D5411] disabled:opacity-45"
              >
                <RotateCw
                  size={15}
                  className={spinning ? "animate-spin" : ""}
                />
                <span>{spinning ? "СПИН…" : "SPIN"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* МЕХАНИЧЕСКИЙ РЫЧАГ «ОДНОРУКИЙ БАНДИТ» (НА ДЕСКТОПЕ/ПЛАНШЕТЕ) */}
        <div className="hidden flex-col items-center md:flex">
          <button
            type="button"
            disabled={spinning || stake > balance}
            onClick={runSpin}
            aria-label="Потянуть рычаг автомата"
            title="Потянуть рычаг"
            className="tap group relative flex h-64 w-11 flex-col items-center justify-end focus:outline-none disabled:opacity-50"
          >
            {/* Стальное крепление рычага к корпусу */}
            <div className="absolute bottom-8 left-0 h-14 w-5 rounded-r-xl border border-l-0 border-white/20 bg-gradient-to-b from-slate-400 via-slate-600 to-slate-800 shadow-lg" />

            {/* Подвижный хромированный рычаг и шар */}
            <motion.div
              animate={
                leverPulled
                  ? { y: 112, scaleY: 0.72 }
                  : { y: 0, scaleY: 1 }
              }
              transition={{ type: "spring", stiffness: 280, damping: 18 }}
              style={{ transformOrigin: "bottom center" }}
              className="relative flex flex-col items-center pb-12"
            >
              {/* Красный лаковый шар рукоятки */}
              <span
                className="relative z-10 h-9 w-9 rounded-full border border-rose-200/50 bg-[radial-gradient(circle_at_30%_30%,#FDA4AF,#E11D48_55%,#881337)] shadow-[0_6px_18px_rgba(225,29,72,0.55)] transition-transform group-hover:scale-105"
              >
                <span className="absolute left-2 top-1.5 h-2.5 w-2.5 rounded-full bg-white/60 blur-[0.5px]" />
              </span>
              {/* Хромированный стержень */}
              <span className="h-36 w-2.5 rounded-full bg-gradient-to-r from-slate-200 via-slate-400 to-slate-700 shadow-inner" />
            </motion.div>
          </button>
        </div>
      </div>

      {/* МОДАЛКА ТАБЛИЦЫ ВЫПЛАТ АВТОМАТА */}
      <Modal
        open={paytableOpen}
        onClose={() => setPaytableOpen(false)}
        title={`${config.name} — Таблица выплат`}
      >
        <div className="space-y-4">
          <p className="text-[12.5px] text-white/60">
            Все комбинации считаются слева направо по активным линиям.
            Выигрыши показаны в множителях от ставки на одну линию (
            <span className="num font-bold text-gold-200">
              {formatCoins(lineBet)} L
            </span>
            ).
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {paytableRows.map((s) => (
              <div
                key={s.id}
                className="surface-2 flex items-center gap-3 px-3 py-2.5"
              >
                <SlotSymbolArt symbol={s} className="h-9 w-9 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-bold text-white">
                    {s.name}
                    {s.kind === "wild" && (
                      <span className="ml-1.5 text-[10px] font-extrabold text-gold-300">
                        WILD
                      </span>
                    )}
                    {s.kind === "scatter" && (
                      <span className="ml-1.5 text-[10px] font-extrabold text-sky-300">
                        SCATTER
                      </span>
                    )}
                  </p>
                  <p className="num text-[11px] text-white/55">
                    3×: {s.pays[0]}× · 4×: {s.pays[1]}× · 5×: {s.pays[2]}×
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </GameShell>
  );
}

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
import { randomInt } from "@/lib/rng";
import { Play, RotateCw, Zap, Gauge, Sparkles, Trophy } from "lucide-react";

const CELL_H = 78;
// грид всегда сохраняет высоту остановленного барабана, поэтому подмена
// слоя анимации не вызывает скачков раскладки
const REEL_H = CELL_H * 3;

function Reel({
  column,
  spinning,
  stopDelay,
  theme,
}: {
  column: SlotSymbol[];
  spinning: boolean;
  stopDelay: number;
  theme: SlotConfig["theme"];
}) {
  const [flicker, setFlicker] = useState<SlotSymbol[]>(() =>
    Array.from({ length: 3 }, () => column[randomInt(column.length)]),
  );
  const raf = useRef(0);
  const start = useRef(0);

  useEffect(() => {
    if (!spinning) {
      setFlicker(column);
      return;
    }
    start.current = performance.now();
    const pool = column;
    let last = 0;
    const tick = () => {
      const elapsed = performance.now() - start.current;
      const progress = Math.min(1, elapsed / stopDelay);
      const speed = 55 + (1 - progress) * 90;
      if (elapsed > last) {
        last = elapsed + speed;
        setFlicker(
          Array.from({ length: 3 }, () => pool[randomInt(pool.length)]),
        );
      }
      if (progress < 1) raf.current = requestAnimationFrame(tick);
      else {
        setFlicker(column);
      }
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [spinning, stopDelay, column]);

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-lg border border-white/[0.07]",
        theme.reelBg,
      )}
      style={{ height: REEL_H }}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-6 bg-gradient-to-b from-black/70 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-6 bg-gradient-to-t from-black/70 to-transparent" />
      <div
        className={cn(
          "transition-[filter] duration-150",
          spinning && "reel-blur",
        )}
      >
        {spinning
          ? flicker.map((symbol, i) => (
              <div
                key={i}
                className="grid place-items-center border-b border-white/[0.04] last:border-0"
                style={{ height: CELL_H }}
              >
                <SymbolFace symbol={symbol} />
              </div>
            ))
          : null}
      </div>
      {spinning && (
        <motion.div
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-white/[0.07] to-transparent"
          animate={{ y: ["-100%", "100%"] }}
          transition={{ duration: 0.45, repeat: Infinity, ease: "linear" }}
        />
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
        "relative grid place-items-center",
        highlighted && "animate-pop",
      )}
      style={{
        color: symbol.color,
        textShadow: highlighted
          ? `0 0 24px ${symbol.glow ?? symbol.color}`
          : `0 4px 16px rgba(0,0,0,0.5)`,
      }}
    >
      <span
        className={cn(
          "slot-symbol font-display font-extrabold leading-none",
          big
            ? "text-[26px] min-[420px]:text-[30px] sm:text-[34px]"
            : "text-[24px] sm:text-[31px]",
        )}
        style={{ letterSpacing: symbol.glyph.length > 1 ? "-0.04em" : 0 }}
      >
        {symbol.glyph}
      </span>
      {symbol.kind === "wild" && (
        <span className="absolute -right-0.5 -top-0.5 rounded bg-white/15 px-1 text-[8.5px] font-black uppercase tracking-wide text-white/85">
          wild
        </span>
      )}
      {symbol.kind === "scatter" && (
        <span className="absolute -right-0.5 -top-0.5 rounded bg-gold-400/90 px-1 text-[8.5px] font-black uppercase tracking-wide text-[#2a1e08]">
          sc
        </span>
      )}
    </div>
  );
}

export function SlotGame({ slotId }: { slotId: string }) {
  const meta = GAMES_BY_ID[`slots-${slotId}`];
  const config = SLOT_CONFIGS[slotId];
  const game = meta;
  const { max } = useStakeBounds(game);
  const balance = useStore((s) => s.balance);
  const startBet = useStore((s) => s.startBet);
  const finishBet = useStore((s) => s.finishBet);
  const pushToast = useStore((s) => s.pushToast);

  // ?mock=1 — витрина интерфейса: показывает уже завершённый раунд без списания средств
  const mock = useMemo(() => {
    if (typeof window === "undefined") return null;
    return new URLSearchParams(window.location.search).get("mock") === "1";
  }, []);
  const mockRound = useMemo(() => {
    if (!mock) return null;
    const startingBet = Math.max(game.minBet, config.lines.length * 20);
    // ищем сетку с выигрышем (не более 200 попыток, иначе берём как есть)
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

  const betIdRef = useRef<string | null>(null);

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
    betIdRef.current = res.betId;
    spinningRef.current = true;
    setSpinning(true);
    setEvaluation(null);
    setLastWin(null);
    sfx.spin();

    const nextGrid = spinGrid(config);
    const ev = evaluateSpin(config, nextGrid, bet);
    const baseDelay = turbo ? 240 : 520;
    const gap = turbo ? 110 : 240;

    nextGrid.forEach((_, r) => {
      window.setTimeout(() => sfx.reelStop(r), baseDelay + r * gap);
    });

    const totalDelay = baseDelay + (config.reels - 1) * gap + 90;
    window.setTimeout(() => {
      setGrid(nextGrid);
      setSpinning(false);
      spinningRef.current = false;
      setEvaluation(ev);
      setLastWin(ev.totalPayout);
      if (betIdRef.current) {
        finishBet(betIdRef.current, {
          payout: ev.totalPayout,
          multiplier: ev.totalMultiplier,
          meta: { slot: config.id, lines: ev.lineWins.length },
        });
      }
      setHistory((h) =>
        [
          {
            id: `${Date.now()}`,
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
              ev.totalMultiplier >= 20 ? "🎉 Мега-занос!" : "Крупный выигрыш",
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
          window.setTimeout(() => runSpin(), turbo ? 320 : 820);
        }
      }
    }, totalDelay);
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

  useEffect(() => {
    return () => {
      if (betIdRef.current && spinningRef.current) {
        useStore.getState().refundBet(betIdRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
                    ? "border-gold-400/35 bg-gold-400/12 text-gold-300"
                    : "border-jade-400/30 bg-jade-400/10 text-jade-300"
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
              • RTP {game.rtp}% (измерено симуляцией 300 000 спинов) ·
              волатильность {game.volatility}
            </li>
          </ul>
          <div className="rounded-xl border border-white/[0.07] bg-black/25 p-3">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-white/35">
              Таблица выплат (× ставки на линию)
            </p>
            <div className="space-y-1">
              {paytableRows.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center gap-2 text-[11.5px]"
                >
                  <span
                    className="w-6 text-center font-bold"
                    style={{ color: s.color }}
                  >
                    {s.glyph}
                  </span>
                  <span className="w-20 truncate text-white/40">{s.name}</span>
                  <span className="num ml-auto flex gap-2">
                    {s.pays.map((p, i) => (
                      <span
                        key={i}
                        className="rounded bg-white/[0.05] px-1.5 py-0.5 text-white/70"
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
            disabled={stake > balance}
            title="Общая ставка"
            footer={
              <>
                <div className="mb-2 grid grid-cols-2 gap-2">
                  <div className="rounded-lg border border-white/[0.06] bg-black/25 px-2.5 py-2">
                    <p className="text-[10px] uppercase tracking-wider text-white/30">
                      На линию
                    </p>
                    <p className="num text-[13px] font-bold text-white">
                      {formatCoins(lineBet)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-white/[0.06] bg-black/25 px-2.5 py-2">
                    <p className="text-[10px] uppercase tracking-wider text-white/30">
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
                    className="btn-danger w-full py-3.5 text-[15px]"
                  >
                    Остановить авто ({auto})
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={runSpin}
                    disabled={spinning || stake > balance}
                    className="btn-primary tap w-full text-[15px] py-3.5 sm:py-3"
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
                      className="tap btn-soft py-2 text-[12px]"
                    >
                      Авто {n}
                    </button>
                  ))}
                </div>
              </>
            }
          >
            <Field label="Режим">
              <button
                type="button"
                onClick={() => {
                  setTurbo((t) => !t);
                  sfx.click();
                }}
                className={cn(
                  "flex w-full items-center justify-between rounded-lg border px-3 py-2 text-[12px] font-semibold",
                  turbo
                    ? "border-gold-400/40 bg-gold-400/12 text-gold-300"
                    : "border-white/[0.07] bg-white/[0.03] text-white/50",
                )}
              >
                <span className="flex items-center gap-1.5">
                  <Gauge size={14} /> Турбо-режим
                </span>
                <span>{turbo ? "ВКЛ" : "ВЫКЛ"}</span>
              </button>
            </Field>
            <Field
              label="Таблица выплат"
              hint={`Максимальный выигрыш ${formatCoins(Math.min(config.maxWinMultiplier * totalBet, max * config.maxWinMultiplier))}`}
            >
              <div className="max-h-[164px] space-y-1 overflow-y-auto pr-1">
                {paytableRows.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center gap-2 rounded-md bg-white/[0.03] px-2 py-1 text-[11px]"
                  >
                    <span
                      className="w-5 text-center font-bold"
                      style={{ color: s.color }}
                    >
                      {s.glyph}
                    </span>
                    <span className="truncate text-white/35">{s.name}</span>
                    <span className="num ml-auto text-white/70">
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
                  "surface border p-4",
                  lastWin > 0 ? "border-gold-400/25" : "border-white/[0.06]",
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/35">
                    {lastWin > 0 ? (
                      <Trophy size={12} />
                    ) : (
                      <Sparkles size={12} />
                    )}{" "}
                    Последний спин
                  </span>
                  <span className="num text-[11px] text-white/35">
                    {evaluation?.totalMultiplier
                      ? formatMultiplier(evaluation.totalMultiplier)
                      : "—"}
                  </span>
                </div>
                <p
                  className={cn(
                    "num mt-1 font-display text-2xl font-extrabold",
                    lastWin > 0 ? "text-gold-300" : "text-white/30",
                  )}
                >
                  {lastWin > 0 ? `+${formatCoins(lastWin)}` : "0"}
                </p>
                {evaluation && evaluation.lineWins.length > 0 && (
                  <p className="mt-0.5 text-[11px] text-white/35">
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
      <div
        className={cn(
          "relative overflow-hidden rounded-2xl border-2 p-2.5 sm:p-4",
          config.theme.frame,
          config.theme.cabinet,
        )}
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.08),transparent_60%)]" />

        <div className="relative mb-2 flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <span
              className="font-display text-[13px] font-extrabold uppercase tracking-[0.18em]"
              style={{ color: config.theme.accent }}
            >
              {config.name}
            </span>
            <span className="chip">{config.lines.length} линий</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="num rounded-md border border-white/10 bg-black/40 px-2 py-1 text-[11px] font-bold text-white/70">
              {formatCoins(totalBet)}
            </span>
            {turbo && (
              <span className="chip border-gold-400/30 bg-gold-400/10 text-gold-300">
                <Zap size={10} /> турбо
              </span>
            )}
          </div>
        </div>

        <div className="relative">
          <div
            className="grid gap-1.5 rounded-xl bg-black/50 p-1.5 sm:gap-2 sm:p-2"
            style={{
              gridTemplateColumns: `repeat(${config.reels}, minmax(0,1fr))`,
            }}
          >
            {grid.map((column, r) => (
              <div key={r} className="relative">
                <Reel
                  column={spinning ? config.symbols.slice(0, 6) : column}
                  spinning={spinning}
                  stopDelay={turbo ? 240 + r * 110 : 520 + r * 240}
                  theme={config.theme}
                />
                {!spinning && (
                  <div
                    className="absolute inset-0 grid"
                    style={{ gridTemplateRows: `repeat(${config.rows}, 1fr)` }}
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
                            initial={{ opacity: 0, scale: 0.6 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="pointer-events-none absolute inset-1 rounded-lg border-2"
                            style={{
                              borderColor: config.theme.accent,
                              boxShadow: `0 0 22px ${config.theme.accent}80, inset 0 0 18px ${config.theme.accent}40`,
                            }}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                )}
                {!spinning && (
                  <div className="pointer-events-none absolute inset-0">
                    {config.lines.map((rows, li) => {
                      const active = evaluation?.lineWins.some(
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
                            d={rows
                              .map(
                                (row, i) =>
                                  `${i === 0 ? "M" : "L"}${(i / (config.reels - 1 || 1)) * 100} ${((row + 0.5) / config.rows) * 100}`,
                              )
                              .join(" ")}
                            fill="none"
                            stroke={config.theme.accent}
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            opacity="0.55"
                            strokeDasharray="3 2"
                          />
                        </svg>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>

          <AnimatePresence>
            {evaluation && evaluation.totalPayout > 0 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.1 }}
                className="pointer-events-none absolute inset-0 z-20 grid place-items-center"
              >
                <div
                  className="rounded-2xl border px-5 py-3 text-center backdrop-blur-md"
                  style={{
                    borderColor: `${config.theme.accent}70`,
                    background: "rgba(6,9,8,0.72)",
                    boxShadow: `0 0 60px -12px ${config.theme.accent}`,
                  }}
                >
                  <p
                    className="text-[10px] font-bold uppercase tracking-[0.25em]"
                    style={{ color: config.theme.accent }}
                  >
                    {evaluation.totalMultiplier >= 20
                      ? "Мега-занос"
                      : "Выигрыш"}
                  </p>
                  <p className="num font-display text-[30px] font-extrabold text-white">
                    +{formatCoins(evaluation.totalPayout)}
                  </p>
                  <p className="num text-[11px] text-white/45">
                    {formatMultiplier(evaluation.totalMultiplier)} от ставки
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="relative mt-2 flex items-center justify-between px-1">
          <div className="flex items-center gap-1.5">
            {config.lines.slice(0, 10).map((_, i) => (
              <span
                key={i}
                className="num grid h-4 w-4 place-items-center rounded text-[9px] font-bold"
                style={{
                  background: evaluation?.lineWins.some(
                    (w) => w.lineIndex === i,
                  )
                    ? `${config.theme.accent}35`
                    : "rgba(255,255,255,0.05)",
                  color: evaluation?.lineWins.some((w) => w.lineIndex === i)
                    ? config.theme.accent
                    : "rgba(255,255,255,0.25)",
                }}
              >
                {i + 1}
              </span>
            ))}
          </div>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-white/25">
            {spinning
              ? "Вращение…"
              : auto > 0
                ? `Авто: осталось ${auto}`
                : "Готово"}
          </span>
        </div>
      </div>
    </GameShell>
  );
}

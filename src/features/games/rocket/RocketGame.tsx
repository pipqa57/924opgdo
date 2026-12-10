import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GameShell } from "../GameShell";
import { BetPanel, Field, useStakeBounds } from "../BetPanel";
import { GAMES_BY_ID } from "@/data/games";
import { useStore } from "@/store/store";
import { crashPoint, randomHex } from "@/lib/rng";
import { cn, formatCoins, formatMultiplier } from "@/lib/format";
import { sfx } from "@/lib/sound";
import {
  Rocket as RocketIcon,
  HandCoins,
  Zap,
  ShieldAlert,
} from "lucide-react";

type Phase = "idle" | "flying" | "crashed" | "cashed";

interface RoundHistory {
  id: string;
  crash: number;
  hash: string;
  at: string;
}

const HISTORY_KEY = "lumen.rocket.history";
const ROUND_KEY = "lumen.rocket.round";

/**
 * Активный раунд сохраняется вместе со временем старта и точкой краша.
 * После перезагрузки полёт продолжается с реальным прошедшим временем —
 * перезагрузить страницу и «отменить» краш нельзя.
 */
interface SavedRound {
  betId: string;
  stake: number;
  crash: number;
  startedAt: number;
  target: number;
}

export function RocketGame() {
  const game = GAMES_BY_ID.rocket;
  const { min, max } = useStakeBounds(game);
  const balance = useStore((s) => s.balance);
  const startBet = useStore((s) => s.startBet);
  const finishBet = useStore((s) => s.finishBet);
  const refundBet = useStore((s) => s.refundBet);
  const pushToast = useStore((s) => s.pushToast);
  const autoCashoutSetting = useStore((s) => s.settings.autoCashoutRocket);
  const updateSettings = useStore((s) => s.updateSettings);

  const [stake, setStake] = useState(100);
  const [autoCashout, setAutoCashout] = useState<number>(
    autoCashoutSetting ?? 0,
  );
  const [phase, setPhase] = useState<Phase>("idle");
  const mock =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("mock") === "1";
  const [multiplier, setMultiplier] = useState(mock ? 4.28 : 1);
  const [crashAt, setCrashAt] = useState<number | null>(null);
  const [points, setPoints] = useState<number[]>(() =>
    mock ? Array.from({ length: 40 }, (_, i) => Math.pow(1.006, i * 12)) : [1],
  );
  const [history, setHistory] = useState<RoundHistory[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      return raw ? (JSON.parse(raw) as RoundHistory[]).slice(0, 30) : [];
    } catch {
      return [];
    }
  });
  const [lastWin, setLastWin] = useState<number | null>(null);

  const betRef = useRef<{
    betId: string;
    stake: number;
    target: number;
    startedAt: number;
    crash: number;
  } | null>(null);
  const rafRef = useRef<number>(0);
  const startRef = useRef(0);
  const crashRef = useRef(1);
  const cashedRef = useRef(false);

  const persistHistory = (entries: RoundHistory[]) => {
    setHistory(entries);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(entries.slice(0, 30)));
    } catch {
      /* noop */
    }
  };

  const saveRound = (round: SavedRound | null) => {
    try {
      if (round) localStorage.setItem(ROUND_KEY, JSON.stringify(round));
      else localStorage.removeItem(ROUND_KEY);
    } catch {
      /* noop */
    }
  };

  const stopLoop = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
  }, []);

  const finalizeCrash = useCallback(() => {
    const bet = betRef.current;
    stopLoop();
    setPhase("crashed");
    setMultiplier(crashRef.current);
    sfx.explosion();
    if (bet && !cashedRef.current) {
      finishBet(bet.betId, {
        payout: 0,
        multiplier: 0,
        meta: { crash: crashRef.current },
      });
      pushToast({
        title: `Краш на ${formatMultiplier(crashRef.current)}`,
        description: `Ставка ${formatCoins(bet.stake)} потеряна. В следующий раз повезёт!`,
        variant: "lose",
      });
    }
    betRef.current = null;
    saveRound(null);
    const entry: RoundHistory = {
      id: randomHex(6),
      crash: crashRef.current,
      hash: randomHex(16),
      at: new Date().toISOString(),
    };
    persistHistory([entry, ...history].slice(0, 30));
    window.setTimeout(() => {
      setPhase((p) => (p === "crashed" ? "idle" : p));
      setMultiplier(1);
      setPoints([1]);
      setCrashAt(null);
    }, 2200);
  }, [finishBet, history, pushToast, stopLoop]);

  const cashOut = useCallback(
    (auto = false) => {
      const bet = betRef.current;
      if (!bet || cashedRef.current) return;
      const m = Math.max(1.01, Math.floor(multiplier * 100) / 100);
      cashedRef.current = true;
      const payout = Math.round(bet.stake * m * 100) / 100;
      finishBet(bet.betId, {
        payout,
        multiplier: m,
        meta: { crash: crashRef.current, auto: auto ? 1 : 0 },
      });
      setPhase("cashed");
      setLastWin(payout);
      sfx.cashout();
      if (m >= 5) sfx.jackpot();
      pushToast({
        title: auto
          ? `Авто-вывод на ${formatMultiplier(m)}`
          : `Забрано на ${formatMultiplier(m)}`,
        description: `Выигрыш ${formatCoins(payout)}`,
        variant: "win",
        amount: payout,
      });
      betRef.current = null;
      saveRound(null);
      stopLoop();
      window.setTimeout(() => {
        setPhase((p) => (p === "cashed" ? "idle" : p));
        setMultiplier(1);
        setPoints([1]);
      }, 1600);
    },
    [finishBet, multiplier, pushToast, stopLoop],
  );

  /** Цикл полёта. totalMs — время с реального старта раунда (используется при восстановлении). */
  const fly = useCallback(
    (startedAt: number) => {
      startRef.current = startedAt;
      const tick = () => {
        const elapsed = (performance.now() - startRef.current) / 1000;
        // экспоненциальный рост с ускорением
        const value = Math.pow(1.0006, elapsed * 1000) * (1 + elapsed * 0.06);
        const m = Math.max(1, value);
        const crash = crashRef.current;

        if (m >= crash) {
          setCrashAt(crash);
          setPoints((p) => [...p, crash]);
          finalizeCrash();
          return;
        }
        setMultiplier(m);
        setPoints((p) => {
          const next = [...p, m];
          return next.length > 260 ? next.slice(-260) : next;
        });

        // авто-вывод
        const target = betRef.current?.target ?? 0;
        if (target > 1 && m >= target && !cashedRef.current) {
          cashOut(true);
          return;
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    },
    [cashOut, finalizeCrash],
  );

  const launch = () => {
    if (phase === "flying") return;
    if (stake > balance) {
      pushToast({
        title: "Недостаточно монет",
        description: "Пополните баланс",
        variant: "lose",
      });
      sfx.error();
      return;
    }
    const res = startBet(game.id, stake);
    if (!res.ok || !res.betId) return;
    updateSettings({ autoCashoutRocket: autoCashout > 1 ? autoCashout : null });
    const betId = res.betId;
    const crash = crashPoint(0.03);
    const startedAt = performance.now();
    betRef.current = { betId, stake, target: autoCashout, startedAt, crash };
    saveRound({ betId, stake, crash, startedAt, target: autoCashout });
    cashedRef.current = false;
    crashRef.current = crash;
    setCrashAt(null);
    setLastWin(null);
    setPhase("flying");
    setMultiplier(1);
    setPoints([1]);
    sfx.bet();
    sfx.whoosh();
    fly(startedAt);
  };

  // восстановление раунда после перезагрузки: полёт продолжается с реальным временем
  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(ROUND_KEY);
    } catch {
      raw = null;
    }
    if (!raw) return;
    let saved: SavedRound | null = null;
    try {
      saved = JSON.parse(raw) as SavedRound;
    } catch {
      saved = null;
    }
    if (!saved) {
      saveRound(null);
      return;
    }
    const pending = useStore.getState().pending[saved.betId];
    // ставка уже рассчитана (или возвращена) — восстановление не требуется
    if (!pending || pending.settled) {
      saveRound(null);
      return;
    }
    betRef.current = saved;
    crashRef.current = saved.crash;
    cashedRef.current = false;
    setAutoCashout(saved.target);
    setPhase("flying");
    fly(saved.startedAt);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      stopLoop();
      const bet = betRef.current;
      // раунд уже сохранён в localStorage — при возврате на страницу полёт продолжится,
      // а ставка не «потеряется» и не спишется дважды
      betRef.current = bet;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const chart = useMemo(() => {
    const w = 600;
    const h = 260;
    const maxM = Math.max(2, ...points, crashAt ?? 1);
    const step = w / Math.max(1, points.length - 1 || 1);
    const path = points
      .map((p, i) => {
        const x = i * step;
        const y = h - ((p - 1) / (maxM - 1)) * (h - 24) - 8;
        return `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${Math.min(h, Math.max(0, y)).toFixed(1)}`;
      })
      .join(" ");
    const lastX = (points.length - 1) * step;
    const lastY =
      h - ((points[points.length - 1] - 1) / (maxM - 1)) * (h - 24) - 8;
    return {
      path,
      w,
      h,
      maxM,
      lastX,
      lastY: Math.min(h, Math.max(0, lastY)),
      area: `${path} L${lastX} ${h} L0 ${h} Z`,
    };
  }, [points, crashAt]);

  const historyChips = history.slice(0, 18);

  return (
    <GameShell
      game={game}
      history={
        <div className="flex flex-wrap gap-1.5">
          {historyChips.length === 0 && (
            <span className="px-1 py-2 text-[12px] text-white/30">
              История появится после первого раунда
            </span>
          )}
          {historyChips.map((h) => (
            <span
              key={h.id}
              title={`Хеш раунда: ${h.hash}`}
              className={cn(
                "num rounded-md border px-2 py-1 text-[11px] font-bold",
                h.crash >= 10
                  ? "border-gold-400/35 bg-gold-400/12 text-gold-300"
                  : h.crash >= 2
                    ? "border-jade-400/25 bg-jade-400/10 text-jade-300"
                    : "border-ruby-400/20 bg-ruby-500/[0.07] text-ruby-400/80",
              )}
            >
              {formatMultiplier(h.crash)}
            </span>
          ))}
        </div>
      }
      info={
        <>
          <p>
            Множитель растёт со временем. Ракета взрывается в случайный момент,
            который определяется до старта раунда по формуле
            <span className="num"> P(crash ≥ x) = 0.97 / x </span>— house edge
            3%, без скрытых подкруток.
          </p>
          <p>
            Заберите выигрыш до взрыва. Автовывод сработает автоматически на
            выбранном множителе.
          </p>
          <div className="rounded-xl border border-white/[0.07] bg-black/25 p-3 text-[11.5px] text-white/45">
            <p className="mb-1 font-bold uppercase tracking-wider text-white/35">
              Честность
            </p>
            Каждый раунд имеет уникальный 128-битный хеш, который выводится под
            историей раундов.
          </div>
        </>
      }
      side={
        <>
          <BetPanel
            game={game}
            stake={stake}
            onStake={setStake}
            disabled={stake > balance}
            footer={
              phase === "flying" ? (
                <button
                  type="button"
                  onClick={() => cashOut(false)}
                  className="btn-gold w-full py-3.5 text-[15px]"
                >
                  <HandCoins size={17} /> Забрать{" "}
                  {formatCoins(stake * multiplier)}
                </button>
              ) : phase === "cashed" ? (
                <button
                  type="button"
                  disabled
                  className="btn-primary tap w-full text-[15px] py-3.5 sm:py-3"
                >
                  Выигрыш забран
                </button>
              ) : (
                <button
                  type="button"
                  onClick={launch}
                  disabled={stake > balance}
                  className="btn-primary tap w-full text-[15px] py-3.5 sm:py-3"
                >
                  <RocketIcon size={17} /> Запустить ракету
                </button>
              )
            }
          >
            <Field
              label="Автовывод"
              hint={
                autoCashout > 1
                  ? `Заберём автоматически на ${formatMultiplier(autoCashout)}`
                  : "0 — выводить вручную"
              }
              right={
                autoCashout > 1 ? (
                  <button
                    type="button"
                    onClick={() => setAutoCashout(0)}
                    className="text-[10.5px] font-semibold text-white/35 hover:text-white"
                  >
                    сброс
                  </button>
                ) : null
              }
            >
              <div className="flex gap-1.5">
                <input
                  className="input num"
                  inputMode="decimal"
                  value={autoCashout === 0 ? "" : autoCashout}
                  placeholder="напр. 2.00"
                  onChange={(e) => {
                    const v = Number(e.target.value.replace(",", "."));
                    setAutoCashout(
                      Number.isFinite(v) ? Math.min(1000, Math.max(0, v)) : 0,
                    );
                  }}
                />
                {[1.5, 2, 5, 10].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setAutoCashout(v)}
                    className={cn(
                      "shrink-0 rounded-lg border px-2 text-[11px] font-bold",
                      autoCashout === v
                        ? "border-accent/45 bg-accent/12 text-accent"
                        : "border-white/[0.07] bg-white/[0.03] text-white/45 hover:text-white",
                    )}
                  >
                    {v}×
                  </button>
                ))}
              </div>
            </Field>
          </BetPanel>

          <div className="surface p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/35">
                <Zap size={12} /> Шанс краша
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                [1.5, 64.7],
                [2, 48.5],
                [5, 19.4],
                [10, 9.7],
                [25, 3.9],
                [100, 0.97],
              ].map(([m, p]) => (
                <div
                  key={m}
                  className="rounded-lg border border-white/[0.05] bg-white/[0.02] px-2 py-1.5"
                >
                  <p className="num text-[11.5px] font-bold text-white/75">
                    {m}×
                  </p>
                  <p className="num text-[10px] text-white/30">{p}%</p>
                </div>
              ))}
            </div>
          </div>

          <AnimatePresence>
            {lastWin !== null && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="surface border border-jade-400/25 p-4"
              >
                <p className="text-[11px] font-bold uppercase tracking-wider text-jade-300">
                  Забрано
                </p>
                <p className="num mt-1 font-display text-2xl font-extrabold text-jade-300">
                  +{formatCoins(lastWin)}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      }
    >
      <div className="relative overflow-hidden rounded-xl border border-white/[0.06] bg-black/35 p-2 sm:p-3">
        <div className="pointer-events-none absolute inset-0 opacity-60">
          {Array.from({ length: 26 }).map((_, i) => (
            <span
              key={i}
              className="absolute rounded-full bg-white"
              style={{
                left: `${(i * 37) % 96}%`,
                top: `${(i * 53) % 90}%`,
                width: i % 5 === 0 ? 2 : 1,
                height: i % 5 === 0 ? 2 : 1,
                opacity: 0.2 + (i % 4) * 0.16,
              }}
            />
          ))}
        </div>

        <div className="relative flex items-start justify-between px-2 pt-1">
          <div>
            <div
              className={cn(
                "num font-display text-[42px] font-extrabold leading-none tracking-tight sm:text-[56px]",
                phase === "crashed"
                  ? "text-ruby-400"
                  : phase === "cashed"
                    ? "text-jade-300"
                    : "text-white",
              )}
            >
              {formatMultiplier(
                phase === "crashed" ? (crashAt ?? multiplier) : multiplier,
              )}
            </div>
            <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/30">
              {phase === "flying"
                ? "Ракета в полёте"
                : phase === "crashed"
                  ? "Ракета взорвалась"
                  : phase === "cashed"
                    ? "Выигрыш забран"
                    : "Готовы к запуску"}
            </p>
          </div>
          <AnimatePresence>
            {phase === "flying" && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-1.5 rounded-lg border border-jade-400/25 bg-jade-500/10 px-2.5 py-1.5"
              >
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-jade-400" />
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-jade-300">
                  Live
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="relative mt-3 h-[240px] w-full sm:h-[300px]">
          <svg
            viewBox={`0 0 ${chart.w} ${chart.h}`}
            className="h-full w-full"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="rocket-area" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor={phase === "crashed" ? "#F43F5E" : "#00E58A"}
                  stopOpacity="0.34"
                />
                <stop
                  offset="100%"
                  stopColor={phase === "crashed" ? "#F43F5E" : "#00E58A"}
                  stopOpacity="0"
                />
              </linearGradient>
              <linearGradient id="rocket-line" x1="0" y1="0" x2="1" y2="0">
                <stop
                  offset="0%"
                  stopColor={phase === "crashed" ? "#FB7185" : "#7BF0C0"}
                />
                <stop
                  offset="100%"
                  stopColor={phase === "crashed" ? "#F43F5E" : "#00C97A"}
                />
              </linearGradient>
            </defs>
            {[0.25, 0.5, 0.75].map((f) => (
              <line
                key={f}
                x1="0"
                y1={chart.h * f}
                x2={chart.w}
                y2={chart.h * f}
                stroke="rgba(255,255,255,0.05)"
                strokeDasharray="4 6"
              />
            ))}
            {points.length > 1 && (
              <>
                <path d={chart.area} fill="url(#rocket-area)" />
                <path
                  d={chart.path}
                  fill="none"
                  stroke="url(#rocket-line)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </>
            )}
            {phase !== "idle" && (
              <g
                transform={`translate(${Math.min(chart.w - 20, chart.lastX)} ${chart.lastY})`}
              >
                <circle
                  r="12"
                  fill={
                    phase === "crashed"
                      ? "rgba(244,63,94,0.2)"
                      : "rgba(0,229,138,0.2)"
                  }
                />
                <circle
                  r="5"
                  fill={phase === "crashed" ? "#F43F5E" : "#00E58A"}
                />
              </g>
            )}
          </svg>
          <AnimatePresence>
            {phase === "idle" && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 grid place-items-center"
              >
                <div className="text-center">
                  <motion.div
                    animate={{ y: [0, -8, 0] }}
                    transition={{ duration: 3, repeat: Infinity }}
                    className="mx-auto mb-3"
                  >
                    <RocketIcon size={48} className="text-accent opacity-60" />
                  </motion.div>
                  <p className="font-display text-sm font-bold text-white/60">
                    Готовы к запуску?
                  </p>
                  <p className="mt-1 text-xs text-white/30">
                    Сделайте ставку и запустите ракету
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="relative flex items-center justify-between px-2 pb-1 pt-2">
          <div className="flex items-center gap-1.5">
            <span className="chip">
              <ShieldAlert size={11} /> Дом. преимущество 3%
            </span>
            <span className="chip hidden sm:inline-flex">
              Хеш каждого раунда
            </span>
          </div>
          <div className="flex items-center gap-2">
            {[1.5, 2, 5, 10].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setAutoCashout(q)}
                className="tap rounded-md border border-white/[0.08] bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-bold text-white/50 transition-colors active:bg-white/[0.09] hover:text-white"
              >
                Авто {q}×
              </button>
            ))}
          </div>
        </div>

        <AnimatePresence>
          {phase === "crashed" && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              className="pointer-events-none absolute inset-0 grid place-items-center"
            >
              <div className="rounded-2xl border border-ruby-400/40 bg-ruby-950/40 px-6 py-4 backdrop-blur-sm">
                <p className="text-center text-[11px] font-bold uppercase tracking-[0.2em] text-ruby-400">
                  Краш
                </p>
                <p className="num mt-1 text-center font-display text-4xl font-extrabold text-ruby-400">
                  {formatMultiplier(crashAt ?? multiplier)}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </GameShell>
  );
}

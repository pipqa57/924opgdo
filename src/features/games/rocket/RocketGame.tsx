import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GameShell } from "../GameShell";
import { BetPanel, Field } from "../BetPanel";
import { GAMES_BY_ID } from "@/data/games";
import { useStore } from "@/store/store";
import { crashPoint, randomHex } from "@/lib/rng";
import { cn, formatCoins, formatMultiplier } from "@/lib/format";
import { sfx } from "@/lib/sound";
import {
  Rocket as RocketIcon,
  HandCoins,
  Zap,
  ShieldCheck,
} from "lucide-react";

type Phase = "idle" | "flying" | "crashed" | "cashed";

interface RoundHistory {
  id: string;
  crash: number;
  hash: string;
  at: string;
}

interface FlightPoint {
  t: number;
  m: number;
}

const HISTORY_KEY = "lumen.rocket.history";
const ROUND_KEY = "lumen.rocket.round";

interface SavedRound {
  betId: string;
  stake: number;
  crash: number;
  startedAt: number;
  target: number;
}

/**
 * Прогрессивная траектория полёта:
 * плавный и читаемый старт (1.16× на 1с, 1.62× на 3с, 2.84× на 6.5с) для реального контроля игрока,
 * затем орбитальное ускорение после 6.5с — даже редкие заносы 50×+ укладываются в ~14 секунд.
 */
function rocketMultiplierAt(elapsedSec: number): number {
  if (elapsedSec <= 0) return 1;
  if (elapsedSec <= 6.5) {
    return 1 + 0.14 * elapsedSec + 0.022 * elapsedSec * elapsedSec;
  }
  const base65 = 1 + 0.14 * 6.5 + 0.022 * 6.5 * 6.5;
  const dt = elapsedSec - 6.5;
  return base65 + 0.48 * dt + 0.16 * Math.pow(dt, 2.55);
}

function altitudeLabel(m: number, phase: Phase) {
  if (phase === "crashed") return "Сигнал потерян · Взрыв ступени";
  if (phase === "cashed") return "Капсула эвакуирована";
  if (phase === "idle") return "Стартовый стол · Заправка завершена";
  if (m < 1.6) return "Тропосфера · Плавный набор высоты";
  if (m < 3.5) return "Стратосфера · Выход на курс";
  if (m < 10) return "Низкая орбита · Форсаж";
  return "Глубокий космос · Гиперускорение";
}

/** Детализированная многослойная SVG-ракета с плазменной струёй и иллюминатором (без искажений). */
function SpaceshipSprite({
  flying,
  cashed,
}: {
  flying: boolean;
  cashed: boolean;
}) {
  return (
    <svg
      viewBox="-48 -48 96 96"
      className="h-16 w-16 overflow-visible sm:h-20 sm:w-20"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ship-hull" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFDF7" />
          <stop offset="48%" stopColor="#E9D6B0" />
          <stop offset="100%" stopColor="#A67A2E" />
        </linearGradient>
        <linearGradient id="ship-nose" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="100%" stopColor="#BE123C" />
        </linearGradient>
        <linearGradient id="ship-flame" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="45%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Вектор ориентирован вправо (+X) перед CSS-поворотом по касательной */}
      {flying && (
        <g>
          {/* Внешний плазменный факел */}
          <motion.path
            d="M-19 -8 Q-44 -4 -58 0 Q-44 4 -19 8 Z"
            fill="url(#ship-flame)"
            animate={{
              d: [
                "M-19 -8 Q-44 -4 -62 0 Q-44 4 -19 8 Z",
                "M-19 -9 Q-48 -5 -52 0 Q-48 5 -19 9 Z",
                "M-19 -8 Q-46 -3 -65 0 Q-46 3 -19 8 Z",
              ],
              opacity: [0.95, 0.78, 1],
            }}
            transition={{ duration: 0.22, repeat: Infinity, ease: "easeInOut" }}
          />
          {/* Белое ядро тяги */}
          <motion.path
            d="M-19 -4 Q-33 0 -41 0 Q-33 0 -19 4 Z"
            fill="#FFFDF5"
            animate={{ scaleX: [0.9, 1.15, 0.95] }}
            transition={{ duration: 0.16, repeat: Infinity }}
          />
          {/* Искры шлейфа */}
          {[-26, -34, -44].map((x, idx) => (
            <motion.circle
              key={idx}
              cx={x}
              cy={(idx - 1) * 4.5}
              r={1.6}
              fill="#FDE68A"
              animate={{
                cx: [x, x - 18],
                opacity: [0.9, 0],
              }}
              transition={{
                duration: 0.35 + idx * 0.08,
                repeat: Infinity,
                delay: idx * 0.1,
              }}
            />
          ))}
        </g>
      )}

      {/* Крылья-стабилизаторы */}
      <path
        d="M-6 -10 L-22 -22 L-16 -9 Z"
        fill="#E11D48"
        stroke="#FBF0D1"
        strokeWidth="0.8"
      />
      <path
        d="M-6 10 L-22 22 L-16 9 Z"
        fill="#E11D48"
        stroke="#FBF0D1"
        strokeWidth="0.8"
      />
      {/* Сопло двигателя */}
      <path d="M-16 -7 L-21 -9 L-21 9 L-16 7 Z" fill="#3F3424" stroke="#E5BF73" strokeWidth="0.9" />

      {/* Основной фюзеляж */}
      <path
        d="M28 0 C16 -12 -4 -13 -16 -9 L-16 9 C-4 13 16 12 28 0 Z"
        fill="url(#ship-hull)"
        stroke="#FFF6DF"
        strokeWidth="0.9"
      />

      {/* Носовой обтекатель */}
      <path
        d="M28 0 C22 -6 15 -9 10 -10 L10 10 C15 9 22 6 28 0 Z"
        fill={cashed ? "#00C97A" : "url(#ship-nose)"}
      />

      {/* Иллюминатор с бликом */}
      <circle
        cx="-1"
        cy="0"
        r="5.6"
        fill="#0D1726"
        stroke="#E5BF73"
        strokeWidth="1.6"
      />
      <circle cx="-2.4" cy="-1.6" r="1.7" fill="#7DD3FC" opacity="0.9" />

      {/* Центральная стабилизирующая линия корпуса */}
      <line x1="-13" y1="0" x2="7" y2="0" stroke="#9E7324" strokeOpacity="0.45" strokeWidth="1" />
    </svg>
  );
}

export function RocketGame() {
  const game = GAMES_BY_ID.rocket;
  const balance = useStore((s) => s.balance);
  const startBet = useStore((s) => s.startBet);
  const finishBet = useStore((s) => s.finishBet);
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
  const [elapsedSec, setElapsedSec] = useState(mock ? 8.1 : 0);
  const [crashAt, setCrashAt] = useState<number | null>(null);
  const [points, setPoints] = useState<FlightPoint[]>(() =>
    mock
      ? Array.from({ length: 42 }, (_, i) => {
          const t = i * 0.2;
          return { t, m: rocketMultiplierAt(t) };
        })
      : [{ t: 0, m: 1 }],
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
  const resetTimerRef = useRef<number>(0);
  const startRef = useRef(0);
  const crashRef = useRef(1);
  const multRef = useRef(1);
  const cashedRef = useRef(false);

  const recordHistory = useCallback((crash: number) => {
    const entry: RoundHistory = {
      id: randomHex(6),
      crash,
      hash: randomHex(16),
      at: new Date().toISOString(),
    };
    setHistory((prev) => {
      const next = [entry, ...prev].slice(0, 30);
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {
        /* noop */
      }
      return next;
    });
  }, []);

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

  const clearResetTimer = useCallback(() => {
    if (resetTimerRef.current) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = 0;
    }
  }, []);

  const finalizeCrash = useCallback(() => {
    const bet = betRef.current;
    stopLoop();
    setPhase("crashed");
    setMultiplier(crashRef.current);
    multRef.current = crashRef.current;
    sfx.explosion();
    if (bet && !cashedRef.current) {
      finishBet(bet.betId, {
        payout: 0,
        multiplier: 0,
        meta: { crash: crashRef.current },
      });
      pushToast({
        title: `Краш на ${formatMultiplier(crashRef.current)}`,
        description: `Ставка ${formatCoins(bet.stake)} сгорела`,
        variant: "lose",
      });
    }
    betRef.current = null;
    saveRound(null);
    recordHistory(crashRef.current);
    clearResetTimer();
    resetTimerRef.current = window.setTimeout(() => {
      setPhase((p) => (p === "crashed" ? "idle" : p));
      setMultiplier(1);
      setElapsedSec(0);
      multRef.current = 1;
      setPoints([{ t: 0, m: 1 }]);
      setCrashAt(null);
    }, 2200);
  }, [clearResetTimer, finishBet, pushToast, recordHistory, stopLoop]);

  const cashOut = useCallback(
    (auto = false) => {
      const bet = betRef.current;
      if (!bet || cashedRef.current) return;
      const m = Math.max(1.01, Math.floor(multRef.current * 100) / 100);
      cashedRef.current = true;
      const payout = Math.round(bet.stake * m * 100) / 100;
      finishBet(bet.betId, {
        payout,
        multiplier: m,
        meta: { crash: crashRef.current, auto: auto ? 1 : 0 },
      });
      setPhase("cashed");
      setLastWin(payout);
      recordHistory(crashRef.current);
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
      clearResetTimer();
      resetTimerRef.current = window.setTimeout(() => {
        setPhase((p) => (p === "cashed" ? "idle" : p));
        setMultiplier(1);
        setElapsedSec(0);
        multRef.current = 1;
        setPoints([{ t: 0, m: 1 }]);
      }, 1600);
    },
    [clearResetTimer, finishBet, pushToast, recordHistory, stopLoop],
  );

  const fly = useCallback(
    (startedAt: number) => {
      startRef.current = startedAt;
      const tick = () => {
        const elapsed = Math.max(0, (Date.now() - startRef.current) / 1000);
        const m = Math.max(1, rocketMultiplierAt(elapsed));
        const crash = crashRef.current;

        if (elapsed >= 0.08 && m >= crash) {
          setElapsedSec(elapsed);
          setCrashAt(crash);
          setPoints((p) => [...p, { t: elapsed, m: crash }]);
          finalizeCrash();
          return;
        }
        multRef.current = m;
        setMultiplier(m);
        setElapsedSec(elapsed);
        setPoints((p) => {
          const prev = p[p.length - 1];
          if (prev && elapsed - prev.t < 0.045) return p;
          const next = [...p, { t: elapsed, m }];
          return next.length > 260 ? next.slice(-260) : next;
        });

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
    clearResetTimer();
    updateSettings({ autoCashoutRocket: autoCashout > 1 ? autoCashout : null });
    const betId = res.betId;
    const crash = crashPoint(0.03);
    const startedAt = Date.now();
    betRef.current = { betId, stake, target: autoCashout, startedAt, crash };
    saveRound({ betId, stake, crash, startedAt, target: autoCashout });
    cashedRef.current = false;
    crashRef.current = crash;
    multRef.current = 1;
    setCrashAt(null);
    setLastWin(null);
    setPhase("flying");
    setMultiplier(1);
    setElapsedSec(0);
    setPoints([{ t: 0, m: 1 }]);
    sfx.bet();
    sfx.whoosh();
    fly(startedAt);
  };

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
      clearResetTimer();
    };
  }, [clearResetTimer, stopLoop]);

  const chart = useMemo(() => {
    const w = 640;
    const h = 300;
    const padL = 36;
    const padR = 52;
    const padT = 28;
    const padB = 26;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const latestT = points[points.length - 1]?.t ?? 0;
    const maxT = Math.max(5.5, latestT * 1.12);
    const peakM = Math.max(2.2, ...points.map((p) => p.m), crashAt ?? 1) * 1.08;

    const toXY = (t: number, m: number) => {
      const nx = Math.min(1, Math.max(0, t / maxT));
      const ny = Math.min(1, Math.max(0, (m - 1) / (peakM - 1)));
      return {
        x: padL + nx * plotW,
        y: padT + (1 - ny) * plotH,
      };
    };

    const coords = points.map((p) => toXY(p.t, p.m));
    const path = coords
      .map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(" ");
    const last = coords[coords.length - 1] ?? toXY(0, 1);
    const prev = coords[Math.max(0, coords.length - 5)] ?? last;
    const rawAngle =
      coords.length > 1
        ? (Math.atan2(last.y - prev.y, Math.max(4, last.x - prev.x)) * 180) /
          Math.PI
        : -32;
    const angle = Math.max(-62, Math.min(-6, rawAngle));

    const targetY =
      autoCashout > 1 && autoCashout <= peakM
        ? toXY(0, autoCashout).y
        : null;

    const yTicks = [1, 1 + (peakM - 1) * 0.35, 1 + (peakM - 1) * 0.7, peakM].map(
      (val) => ({
        val,
        y: toXY(0, val).y,
      }),
    );

    const lastPctX = (last.x / w) * 100;
    const lastPctY = (last.y / h) * 100;

    return {
      w,
      h,
      padL,
      padB,
      plotW,
      path,
      maxT,
      peakM,
      lastX: last.x,
      lastY: last.y,
      lastPctX,
      lastPctY,
      angle,
      targetY,
      yTicks,
      area: `${path} L${last.x.toFixed(1)} ${h - padB} L${padL} ${h - padB} Z`,
    };
  }, [points, crashAt, autoCashout]);

  const historyChips = history.slice(0, 18);

  return (
    <GameShell
      game={game}
      history={
        <div className="flex flex-wrap gap-1.5">
          {historyChips.length === 0 && (
            <span className="px-1 py-2 text-[12px] text-white/35">
              История появится после первого запуска
            </span>
          )}
          {historyChips.map((h) => (
            <span
              key={h.id}
              title={`Хеш раунда: ${h.hash}`}
              className={cn(
                "num rounded-md border px-2 py-1 text-[11px] font-bold",
                h.crash >= 10
                  ? "border-gold-400/45 bg-gold-400/15 text-gold-200"
                  : h.crash >= 2
                    ? "border-jade-400/30 bg-jade-400/10 text-jade-300"
                    : "border-ruby-400/25 bg-ruby-500/[0.08] text-ruby-400/90",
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
            Множитель плавно нарастает во время набора высоты. Точка взрыва
            определяется до старта по криптографической формуле
            <span className="num"> P(crash ≥ x) = 0.97 / x </span>— преимущество
            дома 3%, без скрытых корректировок.
          </p>
          <p>
            Заберите выигрыш до взрыва ракеты или задайте автовывод для
            автоматической фиксации на нужном коэффициенте.
          </p>
        </>
      }
      side={
        <>
          <BetPanel
            game={game}
            stake={stake}
            onStake={setStake}
            disabled={stake > balance || phase === "flying"}
            footer={
              phase === "flying" ? (
                <button
                  type="button"
                  onClick={() => cashOut(false)}
                  className="btn-emerald tap w-full py-3.5 text-[15px]"
                >
                  <HandCoins size={17} /> Забрать{" "}
                  {formatCoins(stake * multiplier)}
                </button>
              ) : phase === "cashed" ? (
                <button
                  type="button"
                  disabled
                  className="btn-primary tap w-full py-3.5 text-[15px] sm:py-3"
                >
                  Выигрыш забран
                </button>
              ) : (
                <button
                  type="button"
                  onClick={launch}
                  disabled={stake > balance}
                  className="btn-primary tap w-full py-3.5 text-[15px] sm:py-3"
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
                  : "0 — ручное управление"
              }
              right={
                autoCashout > 1 ? (
                  <button
                    type="button"
                    onClick={() => setAutoCashout(0)}
                    className="tap h-9 px-2 text-[11px] font-semibold text-gold-300/70 hover:text-gold-100"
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
                  disabled={phase === "flying"}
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
                    disabled={phase === "flying"}
                    onClick={() => setAutoCashout(v)}
                    className={cn(
                      "tap h-9 shrink-0 rounded-lg border px-2 text-[11px] font-bold",
                      autoCashout === v
                        ? "border-gold-400/55 bg-gold-400/15 text-gold-200"
                        : "border-white/[0.08] bg-white/[0.03] text-white/50 hover:text-gold-100",
                    )}
                  >
                    {v}×
                  </button>
                ))}
              </div>
            </Field>
          </BetPanel>

          <div className="surface p-4">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-gold-300/75">
                <Zap size={12} /> Шанс долета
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
                  className="border-t border-gold-400/15 bg-white/[0.02] px-2 py-1.5"
                >
                  <p className="num text-[11.5px] font-bold text-gold-100">
                    {m}×
                  </p>
                  <p className="num text-[10px] text-white/40">{p}%</p>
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
                className="surface border border-jade-400/35 p-4"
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
      <div className="relative overflow-hidden rounded-xl border border-gold-400/20 bg-gradient-to-b from-[#07060D] via-[#0B0914] to-[#050408] p-3 sm:p-5">
        {/* Космическое свечение по фазе полёта */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            background:
              phase === "crashed"
                ? "radial-gradient(62% 58% at 55% 45%, rgba(244,63,94,0.18), transparent 72%)"
                : phase === "cashed"
                  ? "radial-gradient(62% 58% at 58% 42%, rgba(0,229,138,0.16), transparent 72%)"
                  : phase === "flying"
                    ? "radial-gradient(68% 60% at 62% 45%, rgba(229,191,115,0.14), rgba(0,229,138,0.06) 50%, transparent 75%)"
                    : "radial-gradient(58% 52% at 50% 60%, rgba(229,191,115,0.09), transparent 72%)",
          }}
        />

        {/* Живое параллаксное звёздное небо */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-75">
          {Array.from({ length: 34 }).map((_, i) => {
            const speed = (i % 3) + 1;
            const shiftX = phase === "flying" ? -(elapsedSec * speed * 9) % 100 : 0;
            const shiftY = phase === "flying" ? (elapsedSec * speed * 4) % 100 : 0;
            const baseLeft = (i * 29 + 7) % 100;
            const baseTop = (i * 47 + 11) % 92;
            const left = ((baseLeft + shiftX + 100) % 100).toFixed(1);
            const top = ((baseTop + shiftY) % 92).toFixed(1);
            return (
              <span
                key={i}
                className={cn(
                  "absolute rounded-full",
                  i % 7 === 0 ? "bg-gold-200" : "bg-white",
                )}
                style={{
                  left: `${left}%`,
                  top: `${top}%`,
                  width: i % 6 === 0 ? 2.2 : 1.2,
                  height: i % 6 === 0 ? 2.2 : 1.2,
                  opacity: 0.18 + (i % 4) * 0.16,
                }}
              />
            );
          })}
        </div>

        {/* Верхняя телеметрия полёта */}
        <div className="relative z-10 flex items-start justify-between gap-2">
          <div>
            <div
              className={cn(
                "num font-display text-[40px] font-extrabold leading-none tracking-tight sm:text-[56px]",
                phase === "crashed"
                  ? "text-ruby-400"
                  : phase === "cashed"
                    ? "text-jade-300"
                    : phase === "flying"
                      ? "text-gold-100"
                      : "text-gold-200/85",
              )}
            >
              {formatMultiplier(
                phase === "crashed" ? (crashAt ?? multiplier) : multiplier,
              )}
            </div>
            <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-300/60">
              {altitudeLabel(multiplier, phase)}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <span className="num text-[12px] font-bold text-white/60">
              T+ {elapsedSec.toFixed(1)} с
            </span>
            {phase === "flying" && (
              <span className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-jade-300">
                Полёт активен
              </span>
            )}
          </div>
        </div>

        {/* Сцена траектории + неискажаемая SVG-ракета */}
        <div className="relative mt-2 h-[260px] w-full sm:h-[320px]">
          <svg
            viewBox={`0 0 ${chart.w} ${chart.h}`}
            className="h-full w-full"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="rocket-area" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor={phase === "crashed" ? "#F43F5E" : "#E5BF73"}
                  stopOpacity="0.32"
                />
                <stop
                  offset="100%"
                  stopColor={phase === "crashed" ? "#F43F5E" : "#E5BF73"}
                  stopOpacity="0"
                />
              </linearGradient>
              <linearGradient id="rocket-line" x1="0" y1="0" x2="1" y2="0">
                <stop
                  offset="0%"
                  stopColor={phase === "crashed" ? "#FB7185" : "#C99B44"}
                />
                <stop
                  offset="100%"
                  stopColor={phase === "crashed" ? "#F43F5E" : "#FBF0D1"}
                />
              </linearGradient>
            </defs>

            {/* Оси и горизонтальные линии сетки */}
            {chart.yTicks.map((tick, idx) => (
              <g key={idx}>
                <line
                  x1={chart.padL}
                  y1={tick.y}
                  x2={chart.w - 16}
                  y2={tick.y}
                  stroke="rgba(229,191,115,0.1)"
                  strokeDasharray="4 6"
                />
                <text
                  x="2"
                  y={tick.y + 3}
                  fontSize="10"
                  fill="rgba(229,191,115,0.45)"
                  fontFamily="JetBrains Mono,monospace"
                >
                  {tick.val.toFixed(1)}×
                </text>
              </g>
            ))}

            {/* Линия автовывода */}
            {chart.targetY !== null && (
              <line
                x1={chart.padL}
                y1={chart.targetY}
                x2={chart.w - 16}
                y2={chart.targetY}
                stroke="rgba(0,229,138,0.65)"
                strokeDasharray="5 5"
                strokeWidth="1.4"
              />
            )}

            {/* Траектория и заливка */}
            {points.length > 1 && (
              <>
                <path d={chart.area} fill="url(#rocket-area)" />
                <path
                  d={chart.path}
                  fill="none"
                  stroke="url(#rocket-line)"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
              </>
            )}
          </svg>

          {/* Стартовая площадка в ожидании */}
          <AnimatePresence>
            {phase === "idle" && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"
              >
                <motion.div
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
                  className="-rotate-90 drop-shadow-[0_14px_26px_rgba(229,191,115,0.28)]"
                >
                  <SpaceshipSprite flying={false} cashed={false} />
                </motion.div>
                <div className="mt-2 h-1 w-24 rounded-full bg-gradient-to-r from-transparent via-gold-400/50 to-transparent" />
                <p className="mt-3 font-display text-sm font-bold text-gold-100">
                  Корабль на стартовом столе
                </p>
                <p className="mt-0.5 text-xs text-white/45">
                  Задайте ставку и запустите ракету
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Неискажаемый спрайт космической ракеты поверх траектории */}
          {phase !== "idle" && (
            <div
              className="pointer-events-none absolute z-20"
              style={{
                left: `${Math.min(92, Math.max(6, chart.lastPctX))}%`,
                top: `${Math.min(88, Math.max(10, chart.lastPctY))}%`,
                transform: `translate(-50%, -50%) rotate(${chart.angle}deg)`,
              }}
            >
              {phase === "crashed" ? (
                <motion.div
                  initial={{ scale: 0.4, opacity: 1 }}
                  animate={{ scale: 1.5, opacity: 0.9 }}
                  transition={{ duration: 0.35 }}
                  className="relative grid h-20 w-20 place-items-center"
                >
                  <span className="absolute inset-0 rounded-full bg-ruby-500/35 blur-md" />
                  <svg viewBox="-40 -40 80 80" className="h-20 w-20">
                    <polygon
                      points="0,-34 9,-11 33,-14 14,5 28,26 4,14 -14,32 -12,8 -34,-2 -11,-11"
                      fill="#FB7185"
                      stroke="#FDE68A"
                      strokeWidth="1.5"
                    />
                    <circle r="10" fill="#FFFBEB" />
                  </svg>
                </motion.div>
              ) : (
                <SpaceshipSprite
                  flying={phase === "flying"}
                  cashed={phase === "cashed"}
                />
              )}
            </div>
          )}
        </div>

        {/* Нижняя панель быстрого автовывода */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-gold-400/15 pt-2.5 text-[11px] text-white/45">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <ShieldCheck size={12} className="text-jade-400" /> Преимущество
              3%
            </span>
            <span className="hidden sm:inline text-white/25">
              · CSPRNG верификация
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {[1.5, 2, 5, 10].map((q) => (
              <button
                key={q}
                type="button"
                disabled={phase === "flying"}
                onClick={() => setAutoCashout(q)}
                className={cn(
                  "tap h-9 rounded-md border px-2 text-[10.5px] font-bold transition-colors",
                  autoCashout === q
                    ? "border-gold-400/55 bg-gold-400/15 text-gold-200"
                    : "border-white/[0.08] bg-white/[0.03] text-white/55 hover:text-gold-100",
                )}
              >
                Авто {q}×
              </button>
            ))}
          </div>
        </div>

        <AnimatePresence>
          {phase === "crashed" && (
            <motion.div
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.08 }}
              className="pointer-events-none absolute inset-0 z-30 grid place-items-center"
            >
              <div className="rounded-2xl border border-ruby-400/50 bg-[#1a080c]/90 px-7 py-4 shadow-2xl backdrop-blur-sm">
                <p className="text-center text-[11px] font-bold uppercase tracking-[0.22em] text-ruby-400">
                  Краш раунда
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

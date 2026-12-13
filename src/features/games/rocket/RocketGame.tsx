import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GameShell } from "../GameShell";
import { BetPanel, Field } from "../BetPanel";
import { GAMES_BY_ID } from "@/data/games";
import { useStore } from "@/store/store";
import { crashPoint, pick, randomHex, randomInt } from "@/lib/rng";
import { cn, formatCoins, formatMultiplier } from "@/lib/format";
import { sfx } from "@/lib/sound";
import {
  Rocket as RocketIcon,
  HandCoins,
  Zap,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";

type Phase = "betting" | "flying" | "crashed";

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

interface ActiveBet {
  betId: string;
  stake: number;
  target: number;
  startedAt: number;
  crash: number;
}

interface QueuedBet {
  stake: number;
  target: number;
}

interface LivePilot {
  id: string;
  name: string;
  stake: number;
  cashoutAt: number;
  cashed: boolean;
}

const HISTORY_KEY = "lumen.rocket.history";
const ROUND_KEY = "lumen.rocket.round";
const BETTING_MS = 3000;
const CRASH_PAUSE_MS = 1800;

const PILOT_NAMES = [
  "Volkov",
  "Astra",
  "Orlov",
  "SilverFox",
  "Nika",
  "Kryptos",
  "Aurum",
  "Sokol",
  "Jade",
];

function generateRoundPilots(): LivePilot[] {
  const count = 4 + randomInt(3);
  const pool = [...PILOT_NAMES].sort(() => Math.random() - 0.5).slice(0, count);
  return pool.map((name, idx) => ({
    id: `${name}-${idx}`,
    name,
    stake: pick([100, 250, 500, 1000, 1500, 2500]),
    cashoutAt: Number((1.2 + Math.random() * 4.2).toFixed(2)),
    cashed: false,
  }));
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

function altitudeLabel(m: number, phase: Phase, hasBet: boolean, cashed: boolean) {
  if (phase === "crashed") return "Сигнал потерян · Взрыв ступени";
  if (phase === "betting") {
    return hasBet
      ? "Ставка в раунде · Подготовка к старту"
      : "Стартовый стол · Приём ставок на полёт";
  }
  if (cashed) return "Вы забрали выигрыш · Полёт продолжается";
  if (!hasBet) return "Онлайн-полёт · Режим наблюдения";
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

      {flying && (
        <g>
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
          <motion.path
            d="M-19 -4 Q-33 0 -41 0 Q-33 0 -19 4 Z"
            fill="#FFFDF5"
            animate={{ scaleX: [0.9, 1.15, 0.95] }}
            transition={{ duration: 0.16, repeat: Infinity }}
          />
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
      <path
        d="M-16 -7 L-21 -9 L-21 9 L-16 7 Z"
        fill="#3F3424"
        stroke="#E5BF73"
        strokeWidth="0.9"
      />

      <path
        d="M28 0 C16 -12 -4 -13 -16 -9 L-16 9 C-4 13 16 12 28 0 Z"
        fill="url(#ship-hull)"
        stroke="#FFF6DF"
        strokeWidth="0.9"
      />

      <path
        d="M28 0 C22 -6 15 -9 10 -10 L10 10 C15 9 22 6 28 0 Z"
        fill={cashed ? "#00C97A" : "url(#ship-nose)"}
      />

      <circle
        cx="-1"
        cy="0"
        r="5.6"
        fill="#0D1726"
        stroke="#E5BF73"
        strokeWidth="1.6"
      />
      <circle cx="-2.4" cy="-1.6" r="1.7" fill="#7DD3FC" opacity="0.9" />

      <line
        x1="-13"
        y1="0"
        x2="7"
        y2="0"
        stroke="#9E7324"
        strokeOpacity="0.45"
        strokeWidth="1"
      />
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

  const mock =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("mock") === "1";

  const [stake, setStake] = useState(100);
  const [autoCashout, setAutoCashout] = useState<number>(
    autoCashoutSetting ?? 0,
  );
  const [phase, setPhase] = useState<Phase>(mock ? "flying" : "betting");
  const [countdownMs, setCountdownMs] = useState(mock ? 0 : BETTING_MS);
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
  const [hasActiveBet, setHasActiveBet] = useState(false);
  const [activeStake, setActiveStake] = useState(0);
  const [cashedThisRound, setCashedThisRound] = useState(false);
  const [roundWin, setRoundWin] = useState<number | null>(null);
  const [queuedBet, setQueuedBet] = useState<QueuedBet | null>(null);
  const [pilots, setPilots] = useState<LivePilot[]>(() =>
    generateRoundPilots(),
  );

  const betRef = useRef<ActiveBet | null>(null);
  const queuedRef = useRef<QueuedBet | null>(null);
  const rafRef = useRef<number>(0);
  const timerRef = useRef<number>(0);
  const takeoffAtRef = useRef(Date.now() + BETTING_MS);
  const crashRef = useRef(crashPoint(0.03));
  const multRef = useRef(1);
  const cashedRef = useRef(false);
  const phaseRef = useRef<Phase>(mock ? "flying" : "betting");

  useEffect(() => {
    queuedRef.current = queuedBet;
  }, [queuedBet]);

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

  const saveRound = (round: ActiveBet | null) => {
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

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = 0;
    }
  }, []);

  const startFlightRef = useRef<(takeoffAt: number) => void>(() => {});
  const startBettingPhaseRef = useRef<(fromQueued?: boolean) => void>(() => {});

  const cashOut = useCallback(
    (auto = false) => {
      const bet = betRef.current;
      if (!bet || cashedRef.current || phaseRef.current !== "flying") return;
      const m = Math.max(1.01, Math.floor(multRef.current * 100) / 100);
      cashedRef.current = true;
      setCashedThisRound(true);
      const payout = Math.round(bet.stake * m * 100) / 100;
      finishBet(bet.betId, {
        payout,
        multiplier: m,
        meta: { crash: crashRef.current, auto: auto ? 1 : 0 },
      });
      setLastWin(payout);
      setRoundWin(payout);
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
      setHasActiveBet(false);
      saveRound(null);
      // Важно: ракета продолжает полёт до своего настоящего краша, как в онлайн-краше!
    },
    [finishBet, pushToast],
  );

  const finalizeCrash = useCallback(() => {
    const bet = betRef.current;
    stopLoop();
    phaseRef.current = "crashed";
    setPhase("crashed");
    setMultiplier(crashRef.current);
    multRef.current = crashRef.current;

    if (bet && !cashedRef.current) {
      sfx.explosion();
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
    setHasActiveBet(false);
    setActiveStake(0);
    saveRound(null);
    recordHistory(crashRef.current);

    clearTimer();
    timerRef.current = window.setTimeout(() => {
      startBettingPhaseRef.current(true);
    }, CRASH_PAUSE_MS);
  }, [clearTimer, finishBet, pushToast, recordHistory, stopLoop]);

  const startFlight = useCallback(
    (takeoffAt: number) => {
      stopLoop();
      clearTimer();
      takeoffAtRef.current = takeoffAt;
      phaseRef.current = "flying";
      setPhase("flying");
      setCountdownMs(0);
      setCrashAt(null);
      multRef.current = 1;
      setMultiplier(1);
      setElapsedSec(0);
      setPoints([{ t: 0, m: 1 }]);
      if (betRef.current) sfx.whoosh();

      const tick = () => {
        if (phaseRef.current !== "flying") return;
        const elapsed = Math.max(0, (Date.now() - takeoffAtRef.current) / 1000);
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

        setPilots((prev) => {
          let changed = false;
          const next = prev.map((pilot) => {
            if (!pilot.cashed && m >= pilot.cashoutAt) {
              changed = true;
              return { ...pilot, cashed: true };
            }
            return pilot;
          });
          return changed ? next : prev;
        });

        const bet = betRef.current;
        if (bet && bet.target > 1 && m >= bet.target && !cashedRef.current) {
          cashOut(true);
        }

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [cashOut, clearTimer, finalizeCrash, stopLoop],
  );

  useEffect(() => {
    startFlightRef.current = startFlight;
  }, [startFlight]);

  const placeRoundBet = useCallback(
    (betStake: number, betTarget: number, takeoffAt: number, crash: number) => {
      if (betStake > useStore.getState().balance) {
        pushToast({
          title: "Недостаточно монет",
          description: "Пополните баланс",
          variant: "lose",
        });
        sfx.error();
        return false;
      }
      const res = startBet(game.id, betStake);
      if (!res.ok || !res.betId) return false;
      updateSettings({ autoCashoutRocket: betTarget > 1 ? betTarget : null });
      const active: ActiveBet = {
        betId: res.betId,
        stake: betStake,
        target: betTarget,
        startedAt: takeoffAt,
        crash,
      };
      betRef.current = active;
      saveRound(active);
      cashedRef.current = false;
      setHasActiveBet(true);
      setActiveStake(betStake);
      setCashedThisRound(false);
      setRoundWin(null);
      sfx.bet();
      return true;
    },
    [game.id, pushToast, startBet, updateSettings],
  );

  const runCountdownToTakeoff = useCallback(
    (takeoffAt: number) => {
      stopLoop();
      clearTimer();
      takeoffAtRef.current = takeoffAt;
      phaseRef.current = "betting";
      setPhase("betting");
      setMultiplier(1);
      setElapsedSec(0);
      setCrashAt(null);
      setPoints([{ t: 0, m: 1 }]);
      multRef.current = 1;

      const step = () => {
        if (phaseRef.current !== "betting") return;
        const left = takeoffAtRef.current - Date.now();
        if (left <= 0) {
          setCountdownMs(0);
          startFlightRef.current(takeoffAtRef.current);
          return;
        }
        setCountdownMs(left);
        rafRef.current = requestAnimationFrame(step);
      };
      rafRef.current = requestAnimationFrame(step);
    },
    [clearTimer, stopLoop],
  );

  const startBettingPhase = useCallback(
    (consumeQueued = false) => {
      const takeoffAt = Date.now() + BETTING_MS;
      const nextCrash = crashPoint(0.03);
      crashRef.current = nextCrash;
      betRef.current = null;
      cashedRef.current = false;
      setHasActiveBet(false);
      setActiveStake(0);
      setCashedThisRound(false);
      setRoundWin(null);
      setPilots(generateRoundPilots());

      if (consumeQueued && queuedRef.current) {
        const q = queuedRef.current;
        queuedRef.current = null;
        setQueuedBet(null);
        placeRoundBet(q.stake, q.target, takeoffAt, nextCrash);
      }

      runCountdownToTakeoff(takeoffAt);
    },
    [placeRoundBet, runCountdownToTakeoff],
  );

  useEffect(() => {
    startBettingPhaseRef.current = startBettingPhase;
  }, [startBettingPhase]);

  const handleMainAction = () => {
    if (phase === "betting") {
      if (hasActiveBet) return;
      placeRoundBet(stake, autoCashout, takeoffAtRef.current, crashRef.current);
      return;
    }

    if (phase === "flying" && hasActiveBet && !cashedThisRound) {
      cashOut(false);
      return;
    }

    // В полёте без ставки или после кэшаута/краша — очередь на следующий раунд
    if (queuedBet) {
      setQueuedBet(null);
      sfx.click();
      return;
    }
    if (stake > balance) {
      pushToast({
        title: "Недостаточно монет",
        description: "Пополните баланс",
        variant: "lose",
      });
      sfx.error();
      return;
    }
    setQueuedBet({ stake, target: autoCashout });
    sfx.click();
  };

  useEffect(() => {
    if (mock) return;

    let raw: string | null = null;
    try {
      raw = localStorage.getItem(ROUND_KEY);
    } catch {
      raw = null;
    }

    if (raw) {
      let saved: ActiveBet | null = null;
      try {
        saved = JSON.parse(raw) as ActiveBet;
      } catch {
        saved = null;
      }

      if (saved) {
        const pending = useStore.getState().pending[saved.betId];
        if (pending && !pending.settled) {
          betRef.current = saved;
          crashRef.current = saved.crash;
          cashedRef.current = false;
          setHasActiveBet(true);
          setActiveStake(saved.stake);
          setAutoCashout(saved.target);
          setCashedThisRound(false);
          if (Date.now() < saved.startedAt) {
            runCountdownToTakeoff(saved.startedAt);
          } else {
            startFlight(saved.startedAt);
          }
          return () => {
            stopLoop();
            clearTimer();
          };
        }
      }
      saveRound(null);
    }

    startBettingPhase(false);

    return () => {
      stopLoop();
      clearTimer();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
  const isLockedBet =
    (hasActiveBet && !cashedThisRound) || Boolean(queuedBet);
  const countdownPct = Math.max(
    0,
    Math.min(100, (countdownMs / BETTING_MS) * 100),
  );

  return (
    <GameShell
      game={game}
      history={
        <div className="flex flex-wrap gap-1.5">
          {historyChips.length === 0 && (
            <span className="px-1 py-2 text-[12px] text-white/35">
              История появится после завершения первого полёта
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
            Ракета работает в непрерывном онлайн-формате: полёты идут раунд за
            раундом автоматически, даже если вы просто наблюдаете. Точка взрыва
            определяется до старта по криптографической формуле
            <span className="num"> P(crash ≥ x) = 0.97 / x </span>— преимущество
            дома 3%.
          </p>
          <p>
            Поставьте до взлёта или забронируйте ставку на следующий полёт во
            время текущего рейса. После вывода выигрыша ракета продолжает набор
            высоты до реальной точки краша.
          </p>
        </>
      }
      side={
        <>
          <BetPanel
            game={game}
            stake={stake}
            onStake={setStake}
            disabled={stake > balance || isLockedBet}
            footer={
              phase === "flying" && hasActiveBet && !cashedThisRound ? (
                <button
                  type="button"
                  onClick={handleMainAction}
                  className="btn-emerald tap w-full py-3.5 text-[15px]"
                >
                  <HandCoins size={17} /> Забрать{" "}
                  {formatCoins(activeStake * multiplier)}
                </button>
              ) : phase === "betting" && hasActiveBet ? (
                <button
                  type="button"
                  disabled
                  className="btn-primary tap w-full py-3.5 text-[15px] sm:py-3"
                >
                  Ставка {formatCoins(activeStake)} · Взлёт через{" "}
                  {(countdownMs / 1000).toFixed(1)} с
                </button>
              ) : phase === "betting" ? (
                <button
                  type="button"
                  onClick={handleMainAction}
                  disabled={stake > balance}
                  className="btn-primary tap w-full py-3.5 text-[15px] sm:py-3"
                >
                  <RocketIcon size={17} /> Запустить ракету ·{" "}
                  {formatCoins(stake)}
                </button>
              ) : queuedBet ? (
                <button
                  type="button"
                  onClick={handleMainAction}
                  className="btn-ghost tap w-full border-[#FFA200]/50 bg-[#FFA200]/12 py-3.5 text-[14px] text-[#FFC65C] sm:py-3"
                >
                  <X size={16} /> В очереди {formatCoins(queuedBet.stake)} ·
                  Отменить
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleMainAction}
                  disabled={stake > balance}
                  className="btn-primary tap w-full py-3.5 text-[14.5px] sm:py-3"
                >
                  <RocketIcon size={17} /> Ставка на след. раунд ·{" "}
                  {formatCoins(stake)}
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
                  disabled={isLockedBet}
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
                    disabled={isLockedBet}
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

          {/* Игроки в текущем онлайн-раунде */}
          <div className="surface p-3.5 sm:p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-gold-300/75">
                <Users size={12} /> Онлайн в раунде
              </span>
              <span className="num text-[11px] font-bold text-jade-300">
                {pilots.length + (hasActiveBet ? 1 : 0)}
              </span>
            </div>
            <div className="space-y-1">
              {hasActiveBet && (
                <div className="flex items-center justify-between rounded-lg border border-[#FFA200]/35 bg-[#FFA200]/10 px-2.5 py-1.5 text-[11.5px]">
                  <span className="font-bold text-[#FFC65C]">Вы</span>
                  <span className="num font-mono text-white">
                    {formatCoins(activeStake)}
                  </span>
                  <span className="num font-mono font-bold text-jade-300">
                    {roundWin
                      ? `+${formatCoins(roundWin)}`
                      : phase === "flying"
                        ? formatMultiplier(multiplier)
                        : "В игре"}
                  </span>
                </div>
              )}
              {pilots.map((pilot) => (
                <div
                  key={pilot.id}
                  className="flex items-center justify-between rounded-lg bg-white/[0.025] px-2.5 py-1 text-[11px]"
                >
                  <span className="truncate font-semibold text-white/80">
                    {pilot.name}
                  </span>
                  <span className="num font-mono text-white/50">
                    {formatCoins(pilot.stake)}
                  </span>
                  <span
                    className={cn(
                      "num font-mono font-bold",
                      pilot.cashed
                        ? "text-jade-300"
                        : phase === "crashed"
                          ? "text-ruby-400/80"
                          : "text-white/40",
                    )}
                  >
                    {pilot.cashed
                      ? formatMultiplier(pilot.cashoutAt)
                      : phase === "crashed"
                        ? "Краш"
                        : "В полёте"}
                  </span>
                </div>
              ))}
            </div>
          </div>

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
                  Последний вывод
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
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            background:
              phase === "crashed"
                ? "radial-gradient(62% 58% at 55% 45%, rgba(244,63,94,0.18), transparent 72%)"
                : cashedThisRound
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
                "num font-display text-[34px] font-extrabold leading-none tracking-tight sm:text-[56px]",
                phase === "crashed"
                  ? "text-ruby-400"
                  : cashedThisRound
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
            <p className="mt-1 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-gold-300/60 sm:mt-1.5 sm:text-[11px]">
              {altitudeLabel(multiplier, phase, hasActiveBet, cashedThisRound)}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <span className="num text-[12px] font-bold text-white/60">
              {phase === "betting"
                ? `Старт: ${(countdownMs / 1000).toFixed(1)} с`
                : `T+ ${elapsedSec.toFixed(1)} с`}
            </span>
            {phase === "flying" && (
              <span
                className={cn(
                  "text-[10.5px] font-bold uppercase tracking-[0.18em]",
                  cashedThisRound || hasActiveBet
                    ? "text-jade-300"
                    : "text-[#FFC65C]",
                )}
              >
                {cashedThisRound && roundWin !== null
                  ? `Вы забрали +${formatCoins(roundWin)}`
                  : hasActiveBet
                    ? "В полёте"
                    : "Онлайн-рейс"}
              </span>
            )}
          </div>
        </div>

        {/* Сцена траектории + неискажаемая SVG-ракета */}
        <div className="relative mt-1.5 h-[195px] w-full sm:mt-2 sm:h-[320px]">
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

          {/* Стартовая площадка с живым обратным отсчётом до автоматического запуска */}
          <AnimatePresence>
            {phase === "betting" && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"
              >
                <motion.div
                  animate={{ y: [0, -5, 0] }}
                  transition={{
                    duration: 2.2,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className="-rotate-90 drop-shadow-[0_14px_26px_rgba(229,191,115,0.28)]"
                >
                  <SpaceshipSprite flying={false} cashed={false} />
                </motion.div>
                <p className="mt-1.5 font-display text-sm font-bold text-gold-100">
                  {hasActiveBet
                    ? `Ставка ${formatCoins(activeStake)} принята`
                    : "Взлёт через"}
                  {" · "}
                  <span className="num text-[#FFA200]">
                    {(countdownMs / 1000).toFixed(1)} с
                  </span>
                </p>
                <div className="mt-2 h-1.5 w-44 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#FFA200] to-[#FFE082] transition-[width] duration-75"
                    style={{ width: `${countdownPct}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-white/45">
                  {hasActiveBet
                    ? "Ракета запустится автоматически"
                    : "Успейте поставить или наблюдайте онлайн"}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Неискажаемый спрайт космической ракеты поверх траектории */}
          {phase !== "betting" && (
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
                  cashed={cashedThisRound}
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
            <span className="hidden text-white/25 sm:inline">
              · Непрерывный онлайн-цикл
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {[1.5, 2, 5, 10].map((q) => (
              <button
                key={q}
                type="button"
                disabled={isLockedBet}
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

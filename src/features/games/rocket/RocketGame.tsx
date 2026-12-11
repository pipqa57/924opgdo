import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GameShell } from "../GameShell";
import { BetPanel, Field, useStakeBounds } from "../BetPanel";
import { GAMES_BY_ID } from "@/data/games";
import { FaucetCard } from "@/features/wallet/FaucetCard";
import { useStore } from "@/store/store";
import { crashPoint, randomHex } from "@/lib/rng";
import { cn, formatCoins, formatMultiplier } from "@/lib/format";
import { sfx } from "@/lib/sound";
import { ACCENTS } from "@/lib/theme";
import { CrashEngine } from "./crashEngine";
import {
  floorMultiplier,
  potentialPayout,
  surviveChance,
  timeForMultiplier,
} from "@/lib/crashMath";
import { Rocket as RocketIcon, HandCoins, Zap, ShieldAlert, Timer } from "lucide-react";

type Phase = "idle" | "flying" | "crashed" | "cashed";

interface RoundHistory {
  id: string;
  crash: number;
  hash: string;
  at: string;
}

const HISTORY_KEY = "lumen.rocket.history";
const ROUND_KEY = "lumen.rocket.round";
const HISTORY_LIMIT = 40;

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

function readHistory(): RoundHistory[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (h): h is RoundHistory =>
          !!h && typeof h.crash === "number" && Number.isFinite(h.crash),
      )
      .slice(0, HISTORY_LIMIT);
  } catch {
    return [];
  }
}

function saveRound(round: SavedRound | null) {
  try {
    if (round) localStorage.setItem(ROUND_KEY, JSON.stringify(round));
    else localStorage.removeItem(ROUND_KEY);
  } catch {
    /* приватный режим — играем без восстановления */
  }
}

export function RocketGame() {
  const game = GAMES_BY_ID.rocket;
  const { min } = useStakeBounds(game);
  const balance = useStore((s) => s.balance);
  const startBet = useStore((s) => s.startBet);
  const finishBet = useStore((s) => s.finishBet);
  const pushToast = useStore((s) => s.pushToast);
  const autoCashoutSetting = useStore((s) => s.settings.autoCashoutRocket);
  const updateSettings = useStore((s) => s.updateSettings);
  const accent = useStore((s) => s.settings.accent);
  const reducedMotion = useStore((s) => s.settings.reducedMotion);

  const [stake, setStake] = useState(100);
  const [autoCashout, setAutoCashout] = useState<number>(
    autoCashoutSetting ?? 0,
  );
  const [phase, setPhase] = useState<Phase>("idle");
  const [multiplier, setMultiplier] = useState(1);
  const [crashAt, setCrashAt] = useState<number | null>(null);
  const [history, setHistory] = useState<RoundHistory[]>(readHistory);
  const [lastWin, setLastWin] = useState<number | null>(null);
  const [cashedValue, setCashedValue] = useState<number | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<CrashEngine | null>(null);
  const betRef = useRef<{
    betId: string;
    stake: number;
    target: number;
    crash: number;
  } | null>(null);
  const cashedRef = useRef(false);
  const phaseRef = useRef<Phase>("idle");
  const stakeRef = useRef(stake);
  const historyRef = useRef(history);
  const autoTargetRef = useRef(autoCashout);

  stakeRef.current = stake;
  historyRef.current = history;
  phaseRef.current = phase;
  autoTargetRef.current = autoCashout;

  const accentHex = ACCENTS[accent]?.hex ?? ACCENTS.jade.hex;

  const persistHistory = useCallback((entry: RoundHistory) => {
    setHistory((prev) => {
      const next = [entry, ...prev.filter((h) => h.id !== entry.id)].slice(
        0,
        HISTORY_LIMIT,
      );
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {
        /* noop */
      }
      return next;
    });
  }, []);

  /* ------------------------------------------------------------- расчёты */

  const finalizeCrash = useCallback(
    (crash: number) => {
      setPhase("crashed");
      setCrashAt(crash);
      setMultiplier(floorMultiplier(crash));
      setCashedValue(null);
      sfx.explosion();
      const bet = betRef.current;
      if (bet && !cashedRef.current) {
        finishBet(bet.betId, {
          payout: 0,
          multiplier: 0,
          meta: { crash },
        });
        pushToast({
          title: `Краш на ${formatMultiplier(crash)}`,
          description: `Ставка ${formatCoins(bet.stake)} потеряна. Попробуйте ещё раз!`,
          variant: "lose",
        });
      }
      betRef.current = null;
      saveRound(null);
      persistHistory({
        id: randomHex(6),
        crash: floorMultiplier(crash),
        hash: randomHex(16),
        at: new Date().toISOString(),
      });
      window.setTimeout(() => {
        if (phaseRef.current !== "crashed") return;
        engineRef.current?.reset();
        setPhase("idle");
        setMultiplier(1);
        setCrashAt(null);
      }, 2400);
    },
    [finishBet, persistHistory, pushToast],
  );

  const cashOut = useCallback(
    (auto = false, atValue?: number) => {
      const bet = betRef.current;
      if (!bet || cashedRef.current) return;
      const engine = engineRef.current;
      const raw = atValue ?? engine?.currentMultiplier ?? 1;
      const m = floorMultiplier(raw);
      cashedRef.current = true;
      const payout = potentialPayout(bet.stake, m);
      finishBet(bet.betId, {
        payout,
        multiplier: m,
        meta: { crash: bet.crash, auto: auto ? 1 : 0 },
      });
      betRef.current = null;
      saveRound(null);
      engine?.markCashed();
      setPhase("cashed");
      setMultiplier(m);
      setCashedValue(m);
      setLastWin(payout);
      sfx.cashout();
      sfx.coin();
      if (m >= 5) sfx.jackpot();
      pushToast({
        title: auto ? `Авто-вывод на ${formatMultiplier(m)}` : `Забрано на ${formatMultiplier(m)}`,
        description: `Выигрыш ${formatCoins(payout)}`,
        variant: "win",
        amount: payout,
      });
    },
    [finishBet, pushToast],
  );

  /* ------------------------------------------------------- жизненный цикл */

  const launch = () => {
    if (phase === "crashed") return;
    if (phase === "flying" || phase === "cashed") {
      pushToast({
        title: "Раунд уже идёт",
        description: "Дождитесь завершения полёта",
        variant: "info",
      });
      sfx.error();
      return;
    }
    const safeStake = Math.round(Number(stake));
    if (!Number.isFinite(safeStake) || safeStake <= 0) {
      sfx.error();
      pushToast({ title: "Некорректная ставка", variant: "lose" });
      return;
    }
    if (safeStake > balance) {
      pushToast({
        title: "Недостаточно монет",
        description: "Пополните баланс или заберите кран",
        variant: "lose",
      });
      sfx.error();
      return;
    }
    const res = startBet(game.id, safeStake);
    if (!res.ok || !res.betId) return;

    updateSettings({ autoCashoutRocket: autoCashout > 1 ? autoCashout : null });
    const crash = crashPoint(0.03);
    const target = autoCashout > 1 ? autoCashout : 0;
    betRef.current = { betId: res.betId, stake: safeStake, target, crash };
    cashedRef.current = false;
    saveRound({
      betId: res.betId,
      stake: safeStake,
      crash,
      startedAt: Date.now(),
      target,
    });

    setCrashAt(null);
    setLastWin(null);
    setCashedValue(null);
    setPhase("flying");
    setMultiplier(1);
    sfx.bet();
    sfx.whoosh();

    const engine = engineRef.current;
    if (engine) {
      engine.setAutoTarget(target);
      engine.launch(crash);
    }
  };

  const submit = () => {
    if (phase === "flying" && betRef.current) cashOut(false);
    else launch();
  };

  /* движок: монтируем один раз, колбэки держим в ref, чтобы не пересоздавать */
  const callbacksRef = useRef({
    onTick: (m: number) => setMultiplier(m),
    onAutoCashout: (m: number) => cashOut(true, m),
    onCrash: (crash: number) => finalizeCrash(crash),
  });
  callbacksRef.current = {
    onTick: (m: number) => setMultiplier(m),
    onAutoCashout: (m: number) => cashOut(true, m),
    onCrash: (crash: number) => finalizeCrash(crash),
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new CrashEngine({
      onTick: (m) => callbacksRef.current.onTick(m),
      onAutoCashout: (m) => callbacksRef.current.onAutoCashout(m),
      onCrash: (crash) => callbacksRef.current.onCrash(crash),
    });
    engineRef.current = engine;
    engine.attach(canvas, accentHex, reducedMotion);

    // восстановление сохранённого раунда
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(ROUND_KEY);
    } catch {
      raw = null;
    }
    if (raw) {
      let saved: SavedRound | null = null;
      try {
        const parsed = JSON.parse(raw);
        if (
          parsed &&
          typeof parsed.crash === "number" &&
          typeof parsed.startedAt === "number" &&
          typeof parsed.stake === "number" &&
          typeof parsed.betId === "string"
        ) {
          saved = parsed as SavedRound;
        }
      } catch {
        saved = null;
      }
      const pending = saved ? useStore.getState().pending[saved.betId] : undefined;
      if (saved && pending && !pending.settled) {
        betRef.current = {
          betId: saved.betId,
          stake: saved.stake,
          target: saved.target,
          crash: saved.crash,
        };
        cashedRef.current = false;
        setAutoCashout(saved.target);
        setPhase("flying");
        engine.setAutoTarget(saved.target);
        // performance.now() после перезагрузки начинается заново, поэтому
        // переводим сохранённую метку в шкалу текущей страницы
        const elapsed = Math.max(0, Date.now() - saved.startedAt);
        engine.launch(saved.crash, performance.now() - elapsed);
      } else {
        saveRound(null);
      }
    }

    return () => {
      engine.detach();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.setAccent(accentHex);
  }, [accentHex]);

  useEffect(() => {
    engineRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    engineRef.current?.setAutoTarget(autoCashout);
    updateSettings({ autoCashoutRocket: autoCashout > 1 ? autoCashout : null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoCashout]);

  // тик-звук: тон растёт вместе с множителем, но не чаще 5 раз в секунду
  const lastTickSoundRef = useRef(0);
  useEffect(() => {
    if (phase !== "flying") return;
    const now = performance.now();
    if (now - lastTickSoundRef.current < 190) return;
    lastTickSoundRef.current = now;
    sfx.tickPitch(multiplier);
  }, [multiplier, phase]);

  // «горячие» клавиши: пробел — ставка/вывод, Esc — закрыть
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        submit();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, stake, balance, autoCashout]);

  /* ---------------------------------------------------------------- UI */

  const potential = useMemo(
    () => (phase === "flying" ? potentialPayout(stake, multiplier) : 0),
    [phase, stake, multiplier],
  );

  const cashoutTarget = autoCashout > 1 ? autoCashout : null;
  const targetEta = cashoutTarget ? timeForMultiplier(cashoutTarget) : null;
  const historyChips = history.slice(0, 22);

  const mainButton = (() => {
    if (phase === "flying" && betRef.current) {
      return (
        <button
          type="button"
          onClick={() => cashOut(false)}
          aria-label="Забрать выигрыш"
          className="btn-gold tap w-full py-3.5 text-[15px] tabular-nums active:scale-95"
        >
          <HandCoins size={18} /> Забрать {formatCoins(potential)}
        </button>
      );
    }
    if (phase === "flying") {
      return (
        <button
          type="button"
          disabled
          className="btn-primary tap w-full py-3.5 text-[15px] opacity-60"
        >
          Ракета в полёте · смотрите
        </button>
      );
    }
    if (phase === "cashed") {
      return (
        <button
          type="button"
          disabled
          className="btn-primary tap w-full py-3.5 text-[15px]"
        >
          Выигрыш забран
        </button>
      );
    }
    if (phase === "crashed") {
      return (
        <button
          type="button"
          disabled
          className="btn-primary tap w-full py-3.5 text-[15px]"
        >
          Взрыв · новый раунд…
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={launch}
        disabled={stake > balance || stake < min}
        className="btn-primary tap w-full py-3.5 text-[15px] active:scale-95"
      >
        <RocketIcon size={18} /> Запустить ракету
      </button>
    );
  })();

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
            <motion.span
              key={h.id}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              title={`Хеш раунда: ${h.hash}`}
              className={cn(
                "num rounded-md border px-2 py-1 text-[11px] font-bold",
                h.crash >= 10
                  ? "border-gold-400/40 bg-gold-400/12 text-gold-300 shadow-[0_0_12px_-4px_rgba(242,206,116,0.6)]"
                  : h.crash >= 2
                    ? "border-jade-400/25 bg-jade-400/10 text-jade-300"
                    : "border-ruby-400/20 bg-ruby-500/[0.07] text-ruby-400/80",
              )}
            >
              {formatMultiplier(h.crash)}
            </motion.span>
          ))}
        </div>
      }
      info={
        <>
          <p>
            Множитель растёт по экспоненте{" "}
            <span className="num">M(t) = e^(0.06 · t^1.28)</span>: первые секунды
            ракета набирает высоту неспешно, затем кривая уходит в стратосферу.
            Точка взрыва определяется до старта по формуле{" "}
            <span className="num">P(crash ≥ x) = 0.97 / x</span> — house edge 3%.
          </p>
          <p>
            Заберите выигрыш до взрыва. Автовывод сработает автоматически на
            выбранном множителе, а пробел запускает раунд и забирает выигрыш.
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
            footer={mainButton}
          >
            <Field
              label="Автовывод"
              hint={
                autoCashout > 1 && targetEta !== null
                  ? `Выведем на ${formatMultiplier(autoCashout)} · ≈${targetEta.toFixed(1)} с полёта`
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
                  aria-label="Множитель автовывода"
                  value={autoCashout === 0 ? "" : autoCashout}
                  placeholder="напр. 2.00"
                  onChange={(e) => {
                    const v = Number(e.target.value.replace(",", "."));
                    setAutoCashout(
                      Number.isFinite(v)
                        ? Math.min(1000, Math.max(0, Math.round(v * 100) / 100))
                        : 0,
                    );
                  }}
                />
                {[1.5, 2, 5, 10].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setAutoCashout(v)}
                    className={cn(
                      "shrink-0 rounded-lg border px-2 text-[11px] font-bold tabular-nums",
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

          <FaucetCard />

          <div className="surface p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/35">
                <Zap size={12} /> Шанс дожить
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[1.5, 2, 5, 10, 25, 100].map((m) => (
                <div
                  key={m}
                  className="rounded-lg border border-white/[0.05] bg-white/[0.02] px-2 py-1.5"
                >
                  <p className="num text-[11.5px] font-bold text-white/75">
                    {m}×
                  </p>
                  <p className="num text-[10px] text-white/30">
                    {(surviveChance(m) * 100).toFixed(1)}%
                  </p>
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
                  Забрано {cashedValue ? `на ${formatMultiplier(cashedValue)}` : ""}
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
      <div
        className={cn(
          "relative overflow-hidden rounded-xl border border-white/[0.06] bg-black/40 p-2 transition-shadow duration-300 sm:p-3",
          phase === "flying" && "shadow-[0_0_50px_-18px_rgba(0,229,138,0.55)]",
          phase === "crashed" && "shadow-[0_0_50px_-18px_rgba(244,63,94,0.65)]",
        )}
      >
        <div
          className="crash-aura"
          data-crashed={phase === "crashed" ? "true" : "false"}
          style={{
            "--aura": String(
              phase === "crashed"
                ? 0.55
                : phase === "idle"
                  ? 0.12
                  : Math.min(0.75, 0.16 + Math.log10(multiplier + 1) * 0.6),
            ),
          } as React.CSSProperties}
        />

        <div className="relative flex items-start justify-between px-2 pt-1">
          <div>
            <div
              className={cn(
                "num font-display text-[42px] font-extrabold leading-none tracking-tight tabular-nums sm:text-[56px]",
                phase === "crashed"
                  ? "text-ruby-400"
                  : phase === "cashed"
                    ? "text-jade-300"
                    : phase === "flying"
                      ? "multiplier-live text-white"
                      : "text-white/80",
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
                    ? "Выигрыш забран · полёт продолжается"
                    : "Готовы к запуску"}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1.5">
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
            {targetEta !== null && phase === "idle" && (
              <span className="chip num">
                <Timer size={11} /> авто {formatMultiplier(autoCashout)}
              </span>
            )}
          </div>
        </div>

        <div className="relative mt-3 h-[240px] w-full sm:h-[300px]">
          <canvas
            ref={canvasRef}
            aria-label="График полёта ракеты"
            className="h-full w-full touch-none select-none"
          />
          <AnimatePresence>
            {phase === "idle" && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="pointer-events-none absolute inset-0 grid place-items-center"
              >
                <div className="text-center">
                  <motion.div
                    animate={reducedMotion ? undefined : { y: [0, -8, 0] }}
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
                  <p className="mt-2 hidden text-[10px] uppercase tracking-[0.18em] text-white/20 sm:block">
                    пробел — ставка и вывод
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="relative flex items-center justify-between gap-2 px-2 pb-1 pt-2">
          <div className="flex items-center gap-1.5">
            <span className="chip">
              <ShieldAlert size={11} /> Дом. преимущество 3%
            </span>
            <span className="chip hidden sm:inline-flex">Хеш каждого раунда</span>
          </div>
          <div className="flex items-center gap-2">
            {[1.5, 2, 5, 10].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setAutoCashout(q)}
                className={cn(
                  "rounded-md border px-2 py-1 text-[10.5px] font-bold tabular-nums transition-colors",
                  autoCashout === q
                    ? "border-accent/45 bg-accent/12 text-accent"
                    : "border-white/[0.07] bg-white/[0.03] text-white/45 hover:text-white",
                )}
              >
                Авто {q}×
              </button>
            ))}
          </div>
        </div>

        <AnimatePresence>
          {phase === "idle" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="pointer-events-none absolute inset-x-3 bottom-14 flex items-end justify-between gap-2 opacity-30"
            >
              <div className="flex flex-1 gap-1.5">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div key={i} className="skeleton h-6 flex-1" />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {phase === "crashed" && (
            <motion.div
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.12 }}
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

        <AnimatePresence>
          {phase === "cashed" && cashedValue !== null && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="pointer-events-none absolute bottom-14 left-1/2 -translate-x-1/2 rounded-xl border border-jade-400/40 bg-jade-500/15 px-4 py-2 backdrop-blur-sm"
            >
              <p className="num text-center font-display text-sm font-extrabold text-jade-200">
                Вы забрали на {formatMultiplier(cashedValue)}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </GameShell>
  );
}

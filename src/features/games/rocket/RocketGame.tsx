import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GameShell } from "../GameShell";
import { BetPanel, Field, useStakeBounds } from "../BetPanel";
import { GAMES_BY_ID } from "@/data/games";
import { FaucetCard } from "@/features/wallet/FaucetCard";
import { useStore } from "@/store/store";
import { randomHex } from "@/lib/rng";
import { crashFromSeeds, fairMessage, hmacSha256, sha256 } from "@/lib/fair";
import { cn, formatCoins, formatMultiplier } from "@/lib/format";
import { sfx } from "@/lib/sound";
import { ACCENTS } from "@/lib/theme";
import { CrashEngine } from "./crashEngine";
import {
  floorMultiplier,
  potentialPayout,
  resolveCashout,
  surviveChance,
  timeForMultiplier,
} from "@/lib/crashMath";
import {
  Rocket as RocketIcon,
  HandCoins,
  Zap,
  ShieldAlert,
  Timer,
  Bomb,
  Clock3,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { StatusBar } from "@/components/ui/StatusBar";

type Phase = "idle" | "flying" | "crashed" | "cashed";

/** Раскрываемые данные раунда для проверки честности. */
interface RoundMeta {
  serverSeed: string;
  serverHash: string;
  clientSeed: string;
  nonce: number;
  crash: number;
  hash: string;
}

interface RoundHistory {
  id: string;
  crash: number;
  hash: string;
  at: string;
  /** Сиды раунда: раскрываются после краша для проверки честности. */
  serverSeed?: string;
  serverHash?: string;
  clientSeed?: string;
  nonce?: number;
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
  /** performance.now() момента старта текущего раунда — единые часы. */
  const betStartPerfRef = useRef(0);
  const phaseRef = useRef<Phase>("idle");
  const stakeRef = useRef(stake);
  const historyRef = useRef(history);
  const autoTargetRef = useRef(autoCashout);

  stakeRef.current = stake;
  historyRef.current = history;
  phaseRef.current = phase;
  autoTargetRef.current = autoCashout;

  const accentHex = ACCENTS[accent]?.hex ?? ACCENTS.indigo.hex;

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

  /**
   * Сцена вернулась в idle. Движок уже нарисовал ракету на площадке —
   * здесь синхронизируем только React-состояние.
   */
  const handleIdle = useCallback(() => {
    if (phaseRef.current !== "crashed") return;
    setPhase("idle");
    setMultiplier(1);
    setCrashAt(null);
  }, []);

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
      const meta = roundMetaRef.current;
      persistHistory({
        id: randomHex(6),
        crash: floorMultiplier(crash),
        hash: meta?.hash ?? randomHex(16),
        at: new Date().toISOString(),
        serverSeed: meta?.serverSeed,
        serverHash: meta?.serverHash,
        clientSeed: meta?.clientSeed,
        nonce: meta?.nonce,
      });
      // Возврат в idle делает движок (единый владелец таймера краша):
      // он сам очищает таймер при unmount и повторном запуске.
    },
    [finishBet, persistHistory, pushToast],
  );

  /**
   * Единственная точка расчёта ставки. Время берётся из события ввода
   * (или из часов раунда), выплата считается аналитически по `resolveCashout`.
   * Повторные вызовы идемпотентны — второй не начислит деньги.
   */
  const settleRound = useCallback(
    (
      opts: { auto?: boolean; eventTime?: number; autoTarget?: number } = {},
    ) => {
      const bet = betRef.current;
      if (!bet || cashedRef.current) return;
      const startedAt = betRef.current ? betStartPerfRef.current : 0;
      const elapsedAtClick =
        typeof opts.eventTime === "number"
          ? Math.max(0, (opts.eventTime - startedAt) / 1000)
          : Math.max(0, (performance.now() - startedAt) / 1000);

      if (opts.auto) {
        const autoTarget = opts.autoTarget ?? bet.target;
        const auto = resolveCashout({
          stake: bet.stake,
          crash: bet.crash,
          elapsedAtClick,
          autoTarget,
        });
        if (!auto.won) return; // автовывод не сработал — раунд ещё живой
        cashedRef.current = true;
        finishBet(bet.betId, {
          payout: auto.payout,
          multiplier: auto.multiplier,
          meta: { crash: bet.crash, auto: 1 },
        });
        betRef.current = null;
        saveRound(null);
        engineRef.current?.markCashed();
        setPhase("cashed");
        setMultiplier(auto.multiplier);
        setCashedValue(auto.multiplier);
        setLastWin(auto.payout);
        sfx.cashout();
        sfx.coin();
        if (auto.multiplier >= 5) sfx.jackpot();
        pushToast({
          title: `Авто-вывод на ${formatMultiplier(auto.multiplier)}`,
          description: `Выигрыш ${formatCoins(auto.payout)}`,
          variant: "win",
          amount: auto.payout,
        });
        return;
      }

      const manual = resolveCashout({
        stake: bet.stake,
        crash: bet.crash,
        elapsedAtClick,
      });
      if (!manual.won) {
        // Множитель ещё меньше 1.01× или раунд уже кончился — вывода нет
        if (elapsedAtClick < timeForMultiplier(bet.crash)) sfx.error();
        return;
      }
      cashedRef.current = true;
      finishBet(bet.betId, {
        payout: manual.payout,
        multiplier: manual.multiplier,
        meta: { crash: bet.crash, auto: 0 },
      });
      betRef.current = null;
      saveRound(null);
      engineRef.current?.markCashed();
      setPhase("cashed");
      setMultiplier(manual.multiplier);
      setCashedValue(manual.multiplier);
      setLastWin(manual.payout);
      sfx.cashout();
      sfx.coin();
      if (manual.multiplier >= 5) sfx.jackpot();
      pushToast({
        title: `Забрано на ${formatMultiplier(manual.multiplier)}`,
        description: `Выигрыш ${formatCoins(manual.payout)}`,
        variant: "win",
        amount: manual.payout,
      });
    },
    [finishBet, pushToast],
  );

  const cashOut = useCallback(
    (auto = false) => settleRound({ auto }),
    [settleRound],
  );

  /* ------------------------------------------------------- жизненный цикл */

  /**
   * Следующий раунд по схеме provably fair: serverSeed генерируется сейчас,
   * его хеш показывается до ставки, nonce растёт на 1, clientSeed задаёт игрок.
   * Краш-точка вычисляется из HMAC (async), поэтому «Запустить» ждёт пару мс.
   */
  const prepareRound = useCallback(async () => {
    const settings = useStore.getState().settings;
    const serverSeed = randomHex(32);
    const serverHash = await sha256(serverSeed);
    const clientSeed = settings.clientSeed || "lumen";
    const nonce = (settings.nonce ?? 0) + 1;
    const crash = await crashFromSeeds(serverSeed, clientSeed, nonce);
    const hash = await hmacSha256(serverSeed, fairMessage(clientSeed, nonce));
    useStore.getState().updateSettings({ nonce });
    setPendingRound({ serverSeed, serverHash, clientSeed, nonce, crash, hash });
    return { serverSeed, serverHash, clientSeed, nonce, crash, hash };
  }, []);

  const [pendingRound, setPendingRound] = useState<RoundMeta | null>(null);
  const pendingRoundRef = useRef<typeof pendingRound>(null);
  pendingRoundRef.current = pendingRound;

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
    // 1) сиды и краш-точка считаются ДО списания ставки
    const round = pendingRoundRef.current ?? null;
    const start = (roundNow: NonNullable<typeof pendingRound>) => {
      const res = startBet(game.id, safeStake, {
        kind: "interactive",
        resume: {
          serverSeed: roundNow.serverSeed,
          clientSeed: roundNow.clientSeed,
          nonce: roundNow.nonce,
          startedAt: Date.now(),
        },
      });
      if (!res.ok || !res.betId) return;

      updateSettings({ autoCashoutRocket: autoCashout > 1 ? autoCashout : null });
      const crash = roundNow.crash;
      const target = autoCashout > 1 ? autoCashout : 0;
      betRef.current = { betId: res.betId, stake: safeStake, target, crash };
      betStartPerfRef.current = performance.now();
      cashedRef.current = false;
      roundMetaRef.current = roundNow;
      setRoundMeta(roundNow);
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

    if (round) {
      setPendingRound(null);
      start(round);
      return;
    }
    void prepareRound().then(start);
  };

  const roundMetaRef = useRef<RoundMeta | null>(null);
  const [roundMeta, setRoundMeta] = useState<RoundMeta | null>(null);

  /** Готовим раунд заранее: serverHash виден игроку до ставки. */
  useEffect(() => {
    void prepareRound();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = () => {
    if (phase === "flying" && betRef.current) cashOut(false);
    else launch();
  };

  /* движок: монтируем один раз, колбэки держим в ref, чтобы не пересоздавать */
  const callbacksRef = useRef({
    onTick: (m: number) => setMultiplier(m),
    onAutoCashout: () => settleRound({ auto: true }),
    onCrash: (crash: number) => finalizeCrash(crash),
    onIdle: () => handleIdle(),
  });

  useEffect(() => {
    const base = canvasRef.current;
    if (!base) return;
    const engine = new CrashEngine({
      onTick: (m) => callbacksRef.current.onTick(m),
      onAutoCashout: () => callbacksRef.current.onAutoCashout(),
      onCrash: (crash) => callbacksRef.current.onCrash(crash),
      onIdle: () => callbacksRef.current.onIdle(),
    });
    engineRef.current = engine;
    engine.attach(base, accentHex, reducedMotion);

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
      // раунд «живой», если он всё ещё в activeRounds (после перезагрузки
      // стор восстанавливает их и сам сверяет завершённые)
      const pending = saved ? useStore.getState().activeRounds[saved.betId] : undefined;
      if (saved && pending) {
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
        betStartPerfRef.current = performance.now() - elapsed * 1000;
        engine.setAutoTarget(saved.target);
        engine.launch(saved.crash, performance.now() - elapsed * 1000);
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

  /**
   * Основное действие раунда. Правило ролей:
   *   idle → primary (запуск),
   *   flying → success (забрать), пока есть что забирать,
   *   статусы — StatusBar, а не «мёртвая» яркая кнопка.
   */
  const mainButton = (() => {
    if (phase === "flying" && betRef.current) {
      return (
        <Button
          variant="success"
          size="lg"
          fullWidth
          primaryAction
          onClick={() => settleRound()}
          aria-label="Забрать выигрыш"
          leftIcon={<HandCoins size={18} />}
          className="tap tabular-nums"
        >
          Забрать {formatCoins(potential)}
        </Button>
      );
    }
    if (phase === "idle") {
      return (
        <Button
          variant="primary"
          size="lg"
          fullWidth
          primaryAction
          onClick={launch}
          disabled={stake > balance || stake < min}
          leftIcon={<RocketIcon size={18} />}
          className="tap"
        >
          Запустить ракету
        </Button>
      );
    }
    const status = (() => {
      if (phase === "flying") return "Ракета в полёте — игра идёт";
      if (phase === "cashed") return "Выигрыш забран — готовим новый раунд";
      if (phase === "crashed") return `Взрыв на ${formatMultiplier(multiplier)} · новый раунд`;
      return "Готовим раунд";
    })();
    return (
      <StatusBar
        tone={phase === "crashed" ? "loss" : phase === "cashed" ? "win" : "brand"}
        icon={phase === "crashed" ? <Bomb size={16} /> : <Clock3 size={16} />}
      >
        {status}
      </StatusBar>
    );
  })();

  return (
    <GameShell
      game={game}
      history={
        <div className="flex flex-wrap gap-1.5">
          {historyChips.length === 0 && (
            <span className="px-1 py-2 text-body-sm text-text-3">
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
                "num rounded-md border px-2 py-1 text-caption font-bold",
                h.crash >= 10
                  ? "border-money/40 bg-money/12 text-money shadow-[0_0_12px_-4px_rgba(242,206,116,0.6)]"
                  : h.crash >= 2
                    ? "border-win/25 bg-win/10 text-win"
                    : "border-loss/20 bg-loss/[0.07] text-loss/80",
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
          <div className="rounded-xl border border-line-strong bg-black/25 p-3 text-body-sm text-text-2">
            <p className="mb-1 font-bold uppercase tracking-wider text-text-3">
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
                    className="text-caption font-semibold text-text-3 hover:text-text-1"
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
                      "shrink-0 rounded-lg border px-2 text-caption font-bold tabular-nums",
                      autoCashout === v
                        ? "border-brand/45 bg-brand/12 text-brand"
                        : "border-line-strong bg-overlay text-text-2 hover:text-text-1",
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
              <span className="flex items-center gap-1.5 text-caption font-bold uppercase tracking-wider text-text-3">
                <Zap size={12} /> Шанс дожить
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[1.5, 2, 5, 10, 25, 100].map((m) => (
                <div
                  key={m}
                  className="rounded-lg border border-line-strong bg-overlay px-2 py-1.5"
                >
                  <p className="num text-body-sm font-bold text-text-1">
                    {m}×
                  </p>
                  <p className="num text-caption text-text-3">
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
                className="surface border border-win/25 p-4"
              >
                <p className="text-caption font-bold uppercase tracking-wider text-win">
                  Забрано {cashedValue ? `на ${formatMultiplier(cashedValue)}` : ""}
                </p>
                <p className="num mt-1 font-display text-2xl font-extrabold text-win">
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
          "relative overflow-hidden rounded-xl border border-line-strong bg-black/40 p-2 transition-shadow duration-300 sm:p-3",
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
                "num font-display text-display font-extrabold leading-none tracking-tight tabular-nums sm:text-display",
                phase === "crashed"
                  ? "text-loss"
                  : phase === "cashed"
                    ? "text-win"
                    : phase === "flying"
                      ? "multiplier-live text-text-1"
                      : "text-text-1",
              )}
            >
              {formatMultiplier(
                phase === "crashed" ? (crashAt ?? multiplier) : multiplier,
              )}
            </div>
            <p className="mt-1 text-caption font-semibold uppercase tracking-[0.18em] text-text-3">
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
                  className="flex items-center gap-1.5 rounded-lg border border-win/25 bg-win/10 px-2.5 py-1.5"
                >
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-win" />
                  <span className="text-caption font-bold uppercase tracking-wider text-win">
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
          {/*
           * Ракета рисуется на canvas в idle (у стартовой площадки), поэтому
           * центральная иконка-заглушка убрана: она дублировала ракету и
           * создавала ощущение «ракета исчезла». Здесь только подпись.
           */}
          <AnimatePresence>
            {phase === "idle" && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-caption text-text-3"
              >
                Ракета на старте · сделайте ставку и запустите
                <span className="mx-2 hidden sm:inline">·</span>
                <span className="hidden sm:inline">пробел — ставка и вывод</span>
              </motion.p>
            )}
          </AnimatePresence>

          {/* Результат раунда — в углу, чтобы не закрывать сцену и ракету */}
          <AnimatePresence>
            {phase === "crashed" && crashAt !== null && (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                className="pointer-events-none absolute right-3 top-3 rounded-md border border-loss/40 bg-loss/15 px-2.5 py-1.5 text-right backdrop-blur-sm"
              >
                <p className="text-caption font-semibold uppercase tracking-[0.08em] text-loss">
                  Краш
                </p>
                <p className="num text-title font-bold text-text-1">
                  {formatMultiplier(crashAt)}
                </p>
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
                  "rounded-md border px-2 py-1 text-caption font-bold tabular-nums transition-colors",
                  autoCashout === q
                    ? "border-brand/45 bg-brand/12 text-brand"
                    : "border-line-strong bg-overlay text-text-2 hover:text-text-1",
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
              <div className="rounded-2xl border border-loss/40 bg-loss/40 px-6 py-4 backdrop-blur-sm">
                <p className="text-center text-caption font-bold uppercase tracking-[0.2em] text-loss">
                  Краш
                </p>
                <p className="num mt-1 text-center font-display text-4xl font-extrabold text-loss">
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
              className="pointer-events-none absolute bottom-14 left-1/2 -translate-x-1/2 rounded-xl border border-win/40 bg-win/15 px-4 py-2 backdrop-blur-sm"
            >
              <p className="num text-center font-display text-sm font-extrabold text-win">
                Вы забрали на {formatMultiplier(cashedValue)}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </GameShell>
  );
}

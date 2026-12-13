import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GameShell } from "../GameShell";
import { BetPanel, Field, useStakeBounds } from "../BetPanel";
import { GAMES_BY_ID } from "@/data/games";
import { useStore } from "@/store/store";
import { limboPoint } from "@/lib/rng";
import { cn, formatCoins, formatMultiplier } from "@/lib/format";
import { sfx } from "@/lib/sound";
import { Target, Zap, Compass } from "lucide-react";

interface Round {
  id: string;
  target: number;
  result: number;
  win: boolean;
  at: string;
}

const ASTROLABE_TICKS = Array.from({ length: 36 }, (_, i) => i * 10);

export function LimboGame() {
  const game = GAMES_BY_ID.limbo;
  const { max } = useStakeBounds(game);
  const balance = useStore((s) => s.balance);
  const startBet = useStore((s) => s.startBet);
  const finishBet = useStore((s) => s.finishBet);
  const pushToast = useStore((s) => s.pushToast);

  const [stake, setStake] = useState(100);
  const [target, setTarget] = useState(2);
  const [targetInput, setTargetInput] = useState("2.00");
  const mock =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("mock") === "1";
  const [result, setResult] = useState<number | null>(mock ? 7.42 : null);
  const [rolling, setRolling] = useState(false);
  const [auto, setAuto] = useState(0);
  const [history, setHistory] = useState<Round[]>([]);
  const [recentPayout, setRecentPayout] = useState<number | null>(
    mock ? 742 : null,
  );
  const [dialAngle, setDialAngle] = useState(0);

  const rafRef = useRef(0);
  const autoTimerRef = useRef(0);
  const activeBetRef = useRef<string | null>(null);
  const autoRef = useRef(0);
  const rollingRef = useRef(false);
  const stakeRef = useRef(stake);
  stakeRef.current = stake;
  const targetRef = useRef(target);
  targetRef.current = target;
  const dialAngleRef = useRef(dialAngle);
  dialAngleRef.current = dialAngle;
  const [settledStake, setSettledStake] = useState(100);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (autoTimerRef.current) window.clearTimeout(autoTimerRef.current);
      autoRef.current = 0;
      if (activeBetRef.current) {
        useStore.getState().refundBet(activeBetRef.current);
        activeBetRef.current = null;
      }
    };
  }, []);

  const winChance = Math.min(
    99,
    Math.max(0.01, Math.floor(9900) / 100 / target),
  );
  const potential = stake * target;

  const applyTarget = (v: number) => {
    const clamped = Math.min(100000, Math.max(1.01, Math.round(v * 100) / 100));
    setTarget(clamped);
    setTargetInput(clamped.toFixed(2));
  };

  const playRef = useRef<() => void>(() => {});

  const play = () => {
    if (rollingRef.current) return;
    const roundStake = stakeRef.current;
    const currentBalance = useStore.getState().balance;
    if (roundStake > currentBalance) {
      autoRef.current = 0;
      setAuto(0);
      pushToast({ title: "Недостаточно монет", variant: "lose" });
      sfx.error();
      return;
    }
    const res = startBet(game.id, roundStake);
    if (!res.ok || !res.betId) {
      autoRef.current = 0;
      setAuto(0);
      return;
    }
    const betId = res.betId;
    const roundTarget = targetRef.current;
    activeBetRef.current = betId;
    rollingRef.current = true;
    setRolling(true);
    setRecentPayout(null);
    sfx.bet();
    sfx.tick();

    const value = limboPoint(0.01);
    const start = performance.now();
    const duration = 820;
    const baseAngle = dialAngleRef.current;

    const animate = () => {
      const t = Math.min(1, (performance.now() - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const shown = 1 + (value - 1) * eased;
      setResult(Math.max(1, shown));
      setDialAngle(baseAngle + eased * 180);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(animate);
        return;
      }
      rafRef.current = 0;
      activeBetRef.current = null;
      rollingRef.current = false;
      setResult(value);
      setRolling(false);
      const win = value >= roundTarget;
      const payout = win ? Math.round(roundStake * roundTarget * 100) / 100 : 0;
      setSettledStake(roundStake);
      finishBet(betId, {
        payout,
        multiplier: win ? roundTarget : 0,
        meta: { target: roundTarget, result: value },
      });
      setRecentPayout(payout);
      setHistory((h) =>
        [
          {
            id: betId,
            target: roundTarget,
            result: value,
            win,
            at: new Date().toISOString(),
          },
          ...h,
        ].slice(0, 30),
      );
      if (win) {
        if (roundTarget >= 5) sfx.bigWin();
        else sfx.win();
        pushToast({
          title: `Победа на ${formatMultiplier(value)}`,
          description: `Цель ${formatMultiplier(roundTarget)} · +${formatCoins(payout)}`,
          variant: "win",
          amount: payout,
        });
      } else {
        sfx.lose();
      }

      if (autoRef.current > 0) {
        autoRef.current -= 1;
        setAuto(autoRef.current);
        if (autoRef.current > 0) {
          autoTimerRef.current = window.setTimeout(() => {
            autoTimerRef.current = 0;
            if (useStore.getState().balance >= stakeRef.current) {
              playRef.current();
            } else {
              autoRef.current = 0;
              setAuto(0);
              pushToast({
                title: "Авто-ставка остановлена: недостаточно монет",
                variant: "lose",
              });
            }
          }, 320);
        }
      }
    };
    rafRef.current = requestAnimationFrame(animate);
  };
  playRef.current = play;

  const startAuto = (count: number) => {
    if (rollingRef.current || stake > balance) return;
    if (autoTimerRef.current) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = 0;
    }
    autoRef.current = count;
    setAuto(count);
    playRef.current();
  };

  const stopAuto = () => {
    if (autoTimerRef.current) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = 0;
    }
    autoRef.current = 0;
    setAuto(0);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat) return;
      const el = e.target as HTMLElement | null;
      if (
        el instanceof HTMLInputElement ||
        el instanceof HTMLTextAreaElement ||
        el instanceof HTMLSelectElement ||
        el?.isContentEditable
      ) {
        return;
      }
      if (document.querySelector('[role="dialog"]')) return;
      e.preventDefault();
      if (!rollingRef.current && autoRef.current === 0) {
        playRef.current();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const won = result !== null && !rolling && recentPayout !== null && recentPayout > 0;
  const lost = result !== null && !rolling && (recentPayout === null || recentPayout === 0);

  return (
    <GameShell
      game={game}
      history={
        <div className="flex flex-wrap gap-1.5">
          {history.length === 0 && (
            <span className="px-1 py-2 text-[12px] text-white/30">
              Пока нет раундов
            </span>
          )}
          {history.slice(0, 16).map((h) => (
            <span
              key={h.id}
              className={cn(
                "num rounded-md border px-2 py-1 text-[11px] font-bold",
                h.win
                  ? "border-jade-400/35 bg-jade-400/10 text-jade-300"
                  : "border-white/[0.07] bg-white/[0.03] text-white/40",
              )}
            >
              {formatMultiplier(h.result)}
            </span>
          ))}
        </div>
      }
      info={
        <>
          <p>
            Задайте целевой множитель. Случайный результат распределён по
            формуле
            <span className="num"> P(result ≥ x) = 0.99 / x</span>. Если
            результат не ниже цели — победа с выплатой «ставка × цель».
          </p>
          <p>House edge составляет 1%. Все результаты генерируются CSPRNG.</p>
        </>
      }
      side={
        <>
          <BetPanel
            game={game}
            stake={stake}
            onStake={setStake}
            locked={rolling || auto > 0}
            disabled={stake > balance || rolling}
            footer={
              <>
                <div className="mb-2 grid grid-cols-2 divide-x divide-gold-400/15 border-y border-gold-400/15 py-2">
                  <div className="pr-2.5">
                    <p className="text-[10px] uppercase tracking-wider text-white/35">
                      Шанс победы
                    </p>
                    <p className="num text-[13px] font-bold text-jade-300">
                      {winChance.toFixed(2)}%
                    </p>
                  </div>
                  <div className="pl-2.5">
                    <p className="text-[10px] uppercase tracking-wider text-white/35">
                      Потенциал
                    </p>
                    <p className="num text-[13px] font-bold text-gold-300">
                      {formatCoins(potential)}
                    </p>
                  </div>
                </div>
                {auto > 0 ? (
                  <button
                    type="button"
                    onClick={stopAuto}
                    className="btn-danger tap w-full py-3.5 text-[15px] sm:py-3"
                  >
                    Остановить авто ({auto})
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={play}
                    disabled={rolling || stake > balance}
                    className="btn-primary tap w-full py-3.5 text-[15px] sm:py-3"
                  >
                    {rolling ? (
                      "Крутим…"
                    ) : (
                      <>
                        <Zap size={16} /> Играть
                      </>
                    )}
                  </button>
                )}
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {[10, 25, 50].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => startAuto(n)}
                      disabled={rolling || stake > balance || auto > 0}
                      className="tap btn-soft h-9 py-2 text-[12px]"
                    >
                      Авто {n}
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 hidden text-center text-[10px] text-white/30 sm:block">
                  Пробел — быстрый запуск
                </p>
              </>
            }
          >
            <Field
              label="Целевой множитель"
              hint="Минимум 1.01× · максимум 100 000×"
            >
              <div className="flex gap-1.5">
                <input
                  className="input num text-center font-bold"
                  inputMode="decimal"
                  disabled={rolling || auto > 0}
                  value={targetInput}
                  onChange={(e) => {
                    setTargetInput(e.target.value);
                    const v = Number(e.target.value.replace(",", "."));
                    if (Number.isFinite(v) && v >= 1.01)
                      setTarget(Math.min(100000, v));
                  }}
                  onBlur={() =>
                    applyTarget(Number(targetInput.replace(",", ".")) || 2)
                  }
                />
                <span className="grid shrink-0 place-items-center rounded-lg border border-gold-400/20 bg-black/40 px-3 text-[12px] font-bold text-gold-300">
                  ×
                </span>
              </div>
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {[1.5, 2, 5, 10].map((v) => (
                  <button
                    key={v}
                    type="button"
                    disabled={rolling || auto > 0}
                    onClick={() => applyTarget(v)}
                    className={cn(
                      "tap h-9 rounded-lg border text-[11px] font-bold",
                      target === v
                        ? "border-gold-400/60 bg-gold-400/15 text-gold-200"
                        : "border-white/[0.08] bg-white/[0.03] text-white/45 hover:text-white",
                    )}
                  >
                    {v}×
                  </button>
                ))}
              </div>
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {[25, 100, 500, 1000].map((v) => (
                  <button
                    key={v}
                    type="button"
                    disabled={rolling || auto > 0}
                    onClick={() => applyTarget(v)}
                    className={cn(
                      "tap h-9 num rounded-lg border text-[11px] font-bold",
                      target === v
                        ? "border-gold-400/60 bg-gold-400/15 text-gold-200"
                        : "border-white/[0.08] bg-white/[0.03] text-white/45 hover:text-white",
                    )}
                  >
                    {v}×
                  </button>
                ))}
              </div>
            </Field>
          </BetPanel>

          <div className="border-t border-gold-400/15 pt-3">
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-gold-300/65">
              <Target size={12} className="text-gold-300" /> Математика раунда
            </p>
            <div className="space-y-1.5 text-[12px]">
              {[
                ["Шанс победы", `${winChance.toFixed(2)}%`],
                ["Выплата при победе", formatCoins(potential)],
                ["Дом. преимущество", "1.00%"],
                ["Макс. множитель", "100 000×"],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between">
                  <span className="text-white/35">{k}</span>
                  <span className="num font-semibold text-white/80">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      }
    >
      <div className="relative flex min-h-[225px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#1B1E2B] via-[#13151F] to-[#0D0F17] px-3 py-4 sm:min-h-[380px] sm:px-4 sm:py-8">
        {/* Precision Casino Radar Dial */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
          <svg
            viewBox="0 0 360 360"
            className="h-[215px] w-[215px] sm:h-[360px] sm:w-[360px]"
            style={{
              transform: `rotate(${dialAngle}deg)`,
              transition: rolling ? "none" : "transform 0.6s cubic-bezier(0.22,1,0.36,1)",
            }}
          >
            <defs>
              <radialGradient id="astro-glow" cx="50%" cy="50%" r="50%">
                <stop
                  offset="0%"
                  stopColor={won ? "#10D981" : lost ? "#F43F5E" : "#FFA200"}
                  stopOpacity="0.16"
                />
                <stop offset="100%" stopColor="#13151F" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx="180" cy="180" r="170" fill="url(#astro-glow)" />
            <circle
              cx="180"
              cy="180"
              r="164"
              fill="none"
              stroke="rgba(255,162,0,0.22)"
              strokeWidth="1"
              strokeDasharray="4 6"
            />
            <circle
              cx="180"
              cy="180"
              r="138"
              fill="none"
              stroke="rgba(255,162,0,0.35)"
              strokeWidth="1.2"
            />
            <circle
              cx="180"
              cy="180"
              r="108"
              fill="none"
              stroke={
                won
                  ? "rgba(16,217,129,0.45)"
                  : lost
                    ? "rgba(244,63,94,0.4)"
                    : "rgba(255,255,255,0.08)"
              }
              strokeWidth="1"
            />
            {ASTROLABE_TICKS.map((deg) => {
              const rad = (deg * Math.PI) / 180;
              const major = deg % 30 === 0;
              const r1 = major ? 130 : 134;
              const r2 = 142;
              return (
                <line
                  key={deg}
                  x1={180 + Math.cos(rad) * r1}
                  y1={180 + Math.sin(rad) * r1}
                  x2={180 + Math.cos(rad) * r2}
                  y2={180 + Math.sin(rad) * r2}
                  stroke={major ? "#FFA200" : "rgba(255,162,0,0.35)"}
                  strokeWidth={major ? "1.6" : "0.9"}
                />
              );
            })}
            <circle cx="180" cy="42" r="3" fill="#FFF3D1" />
            <circle cx="180" cy="318" r="2.5" fill="#FFA200" />
          </svg>
        </div>

        {/* Laser Horizon Beam */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-x-8 top-1/2 h-px -translate-y-1/2 transition-all duration-300",
            won
              ? "bg-gradient-to-r from-transparent via-[#10D981]/75 to-transparent shadow-[0_0_24px_rgba(16,217,129,0.65)]"
              : lost
                ? "bg-gradient-to-r from-transparent via-rose-400/65 to-transparent"
                : "bg-gradient-to-r from-transparent via-[#FFA200]/35 to-transparent",
          )}
        />

        <p className="relative mb-2 flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.24em] text-[#FFA200]">
          <Compass size={12} className="text-[#FFA200]" /> LUMEN CASINO · LIMBO
        </p>

        <div className="relative my-1">
          <AnimatePresence mode="popLayout">
            <motion.div
              key={
                result === null
                  ? "idle"
                  : rolling
                    ? "rolling"
                    : won
                      ? "win"
                      : "lose"
              }
              initial={{ opacity: 0, y: 14, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -14, scale: 0.94 }}
              transition={{ duration: 0.2 }}
              className={cn(
                "num font-display text-[54px] font-extrabold tracking-tighter sm:text-[78px]",
                result === null
                  ? "text-gold-200/30"
                  : rolling
                    ? "text-gold-100"
                    : won
                      ? "text-jade-300"
                      : "text-ruby-400",
              )}
              style={
                result !== null && !rolling
                  ? {
                      textShadow: won
                        ? "0 0 44px rgba(0,229,138,0.5)"
                        : "0 0 42px rgba(244,63,94,0.4)",
                    }
                  : undefined
              }
            >
              {result === null ? "1.00×" : formatMultiplier(result)}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="relative mt-4 flex flex-wrap items-center justify-center gap-5 border-y border-gold-400/15 px-4 py-2 text-[12px] text-white/50">
          <span>
            Цель:{" "}
            <strong className="num text-gold-200">
              {formatMultiplier(target)}
            </strong>
          </span>
          <span>
            Ставка:{" "}
            <strong className="num text-white/85">{formatCoins(stake)}</strong>
          </span>
          {result !== null && !rolling && (
            <strong
              className={cn("num", won ? "text-[#10D981]" : "text-rose-400")}
            >
              {won ? `+${formatCoins(recentPayout!)}` : `−${formatCoins(settledStake)}`}
            </strong>
          )}
        </div>

        {/* Precision Brass Horizon Gauge */}
        <div className="relative mt-6 w-full max-w-sm">
          <div className="mb-1 flex justify-between text-[10px] font-semibold uppercase tracking-wider text-gold-300/55">
            <span>1.00×</span>
            <span>
              Порог: {formatMultiplier(target)}
            </span>
            <span>
              {formatMultiplier(Math.max(10, Math.min(1000, target * 2)))}
            </span>
          </div>
          <div className="relative h-2.5 overflow-hidden rounded-full border border-gold-400/20 bg-black/60">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-jade-500 via-gold-400 to-gold-200"
              style={{
                width: `${Math.min(100, (target / Math.max(10, target * 2)) * 100)}%`,
              }}
            />
            <div
              className="absolute inset-y-0 w-0.5 bg-white shadow-[0_0_8px_#fff]"
              style={{
                left: `${Math.min(100, (target / Math.max(10, target * 2)) * 100)}%`,
              }}
            />
          </div>
          <p className="mt-1.5 flex items-center justify-between text-[10px] text-white/35">
            <span className="text-gold-300/75">метка — целевой горизонт</span>
            <span className="num">макс ставка {formatCoins(max)}</span>
          </p>
        </div>
      </div>
    </GameShell>
  );
}

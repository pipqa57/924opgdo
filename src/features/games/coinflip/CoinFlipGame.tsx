import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { GameShell } from "../GameShell";
import { BetPanel, Field, ResultBadge, useStakeBounds } from "../BetPanel";
import { GAMES_BY_ID } from "@/data/games";
import { useStore } from "@/store/store";
import { cn, formatCoins, formatMultiplier } from "@/lib/format";
import { sfx } from "@/lib/sound";
import { randomInt } from "@/lib/rng";
import { Coins, Crown, Sparkles } from "lucide-react";

type CoinSide = "heads" | "tails";
const MAX_STREAK = 10;

export function coinFlipMultiplier(streak: number): number {
  if (streak <= 0) return 1;
  return Math.floor(0.98 * 2 ** streak * 100) / 100;
}

export function CoinFlipGame() {
  const game = GAMES_BY_ID.coinflip;
  const { max } = useStakeBounds(game);
  const balance = useStore((s) => s.balance);
  const startBet = useStore((s) => s.startBet);
  const finishBet = useStore((s) => s.finishBet);
  const pushToast = useStore((s) => s.pushToast);

  const [stake, setStake] = useState(100);
  const [pick, setPick] = useState<CoinSide>("heads");
  const [coinFace, setCoinFace] = useState<CoinSide>("heads");
  const [phase, setPhase] = useState<"idle" | "flipping" | "streak" | "settled">(
    "idle",
  );
  const [streak, setStreak] = useState(0);
  const [flipCount, setFlipCount] = useState(0);
  const [lastResult, setLastResult] = useState<{
    won: boolean;
    payout: number;
    multiplier: number;
  } | null>(null);
  const [history, setHistory] = useState<
    { id: string; side: CoinSide; won: boolean; multiplier: number }[]
  >([]);

  const betIdRef = useRef<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (
        betIdRef.current &&
        (phaseRef.current === "flipping" || phaseRef.current === "streak")
      ) {
        useStore.getState().refundBet(betIdRef.current);
        betIdRef.current = null;
      }
    };
  }, []);

  const currentMult = coinFlipMultiplier(streak);
  const nextMult = coinFlipMultiplier(Math.min(MAX_STREAK, streak + 1));
  const currentPayout = Math.round(stake * currentMult * 100) / 100;

  const cashoutStreak = (finalStreak: number) => {
    const betId = betIdRef.current;
    if (!betId || finalStreak <= 0) return;
    betIdRef.current = null;
    const mult = coinFlipMultiplier(finalStreak);
    const payout = Math.round(stake * mult * 100) / 100;
    setPhase("settled");
    setLastResult({ won: true, payout, multiplier: mult });
    finishBet(betId, {
      payout,
      multiplier: mult,
      meta: { streak: finalStreak },
    });
    setHistory((h) =>
      [
        {
          id: `${Date.now()}`,
          side: coinFace,
          won: true,
          multiplier: mult,
        },
        ...h,
      ].slice(0, 18),
    );
    if (mult >= 7) sfx.jackpot();
    else if (mult >= 3) sfx.bigWin();
    else sfx.win();
  };

  const flip = () => {
    if (phase === "flipping") return;
    let activeBetId = betIdRef.current;
    let currentStreak = streak;

    if (phase !== "streak") {
      if (stake > balance) {
        pushToast({
          title: "Недостаточно монет",
          description: "Пополните виртуальный баланс",
          variant: "lose",
        });
        sfx.error();
        return;
      }
      const res = startBet(game.id, stake);
      if (!res.ok || !res.betId) return;
      activeBetId = res.betId;
      betIdRef.current = activeBetId;
      currentStreak = 0;
      setStreak(0);
      setLastResult(null);
    }

    setPhase("flipping");
    setFlipCount((c) => c + 1);
    sfx.spin();

    const outcome: CoinSide = randomInt(2) === 0 ? "heads" : "tails";

    timerRef.current = window.setTimeout(() => {
      setCoinFace(outcome);
      if (outcome === pick) {
        const nextStreak = currentStreak + 1;
        setStreak(nextStreak);
        if (nextStreak >= MAX_STREAK) {
          cashoutStreak(nextStreak);
        } else {
          setPhase("streak");
          sfx.reveal();
        }
      } else {
        const lostBetId = betIdRef.current;
        betIdRef.current = null;
        setPhase("settled");
        setStreak(0);
        setLastResult({ won: false, payout: 0, multiplier: 0 });
        if (lostBetId) {
          finishBet(lostBetId, {
            payout: 0,
            multiplier: 0,
            meta: { pick, outcome, lostAtStreak: currentStreak + 1 },
          });
        }
        setHistory((h) =>
          [
            {
              id: `${Date.now()}`,
              side: outcome,
              won: false,
              multiplier: 0,
            },
            ...h,
          ].slice(0, 18),
        );
        sfx.lose();
      }
    }, 520);
  };

  return (
    <GameShell
      game={game}
      history={
        <div className="flex flex-wrap gap-1.5">
          {history.length === 0 && (
            <span className="px-1 py-2 text-[12px] text-white/30">
              Броски появятся здесь
            </span>
          )}
          {history.map((h) => (
            <span
              key={h.id}
              className={cn(
                "num rounded-md border px-2 py-1 text-[11px] font-bold",
                h.won
                  ? "border-gold-400/40 bg-gold-400/12 text-gold-200"
                  : "border-white/10 bg-white/[0.03] text-white/40",
              )}
            >
              {h.side === "heads" ? "Орёл" : "Решка"}{" "}
              {h.won ? `· ${formatMultiplier(h.multiplier)}` : ""}
            </span>
          ))}
        </div>
      }
      info={
        <>
          <p>{game.description}</p>
          <ul className="space-y-1 text-[12px] text-white/45">
            <li>• Вероятность каждой стороны ровно 50% (CSPRNG)</li>
            <li>• После угадывания можно забрать банк или бросить снова</li>
            <li>• Максимальная серия — 10 удвоений подряд (1003.52×)</li>
            <li>• Теоретический RTP — 98%</li>
          </ul>
        </>
      }
      side={
        <>
          <BetPanel
            game={game}
            stake={stake}
            onStake={(v) => setStake(Math.min(max, v))}
            disabled={phase !== "streak" && phase !== "flipping" && stake > balance}
            footer={
              phase === "streak" ? (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => cashoutStreak(streak)}
                    className="btn-gold tap w-full py-3.5 text-[15px] sm:py-3"
                  >
                    <Coins size={16} /> Забрать · {formatCoins(currentPayout)}
                  </button>
                  <button
                    type="button"
                    onClick={flip}
                    className="btn-primary tap w-full py-3 text-[14px]"
                  >
                    <Sparkles size={15} /> Бросить ещё ·{" "}
                    {formatMultiplier(nextMult)}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={flip}
                  disabled={phase === "flipping" || stake > balance}
                  className="btn-primary tap w-full py-3.5 text-[15px] sm:py-3"
                >
                  {phase === "flipping"
                    ? "Монета в воздухе…"
                    : `Бросить монету · ${formatCoins(stake)}`}
                </button>
              )
            }
          >
            <Field label="Выбор стороны">
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: "heads" as const, label: "Орёл", sub: "LUMEN" },
                    { id: "tails" as const, label: "Решка", sub: "Корона" },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    disabled={phase === "flipping"}
                    onClick={() => {
                      sfx.click();
                      setPick(s.id);
                    }}
                    className={cn(
                      "tap flex min-h-[48px] flex-col items-center justify-center rounded-xl border px-3 py-2 transition-all",
                      pick === s.id
                        ? "border-gold-400/65 bg-gold-400/15 text-gold-100"
                        : "border-white/[0.08] bg-white/[0.025] text-white/55 hover:border-gold-400/30",
                    )}
                  >
                    <span className="text-[13px] font-bold">{s.label}</span>
                    <span className="text-[10px] text-gold-300/70">{s.sub}</span>
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Множитель серии">
              <div className="flex items-center justify-between rounded-xl border border-gold-400/15 bg-black/30 px-3 py-2">
                <span className="text-[12px] text-white/50">
                  Серия: {streak} / {MAX_STREAK}
                </span>
                <span className="num font-display text-[16px] font-extrabold text-gold-300">
                  {formatMultiplier(phase === "streak" ? currentMult : nextMult)}
                </span>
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
      <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-gold-400/20 bg-gradient-to-b from-[#15111c] via-[#0c0a12] to-[#070609] px-4 py-8 sm:py-12">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(229,191,115,0.12),transparent_62%)]" />

        {/* Линейка множителей серии */}
        <div className="relative mb-7 flex flex-wrap justify-center gap-1.5">
          {[1, 2, 3, 4, 5, 6].map((step) => {
            const reached = streak >= step;
            const active = phase === "streak" && streak + 1 === step;
            return (
              <span
                key={step}
                className={cn(
                  "num rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-all",
                  reached
                    ? "border-jade-400/50 bg-jade-500/15 text-jade-300"
                    : active
                      ? "border-gold-400/55 bg-gold-400/15 text-gold-200"
                      : "border-white/[0.08] bg-white/[0.025] text-white/40",
                )}
              >
                {formatMultiplier(coinFlipMultiplier(step))}
              </span>
            );
          })}
        </div>

        {/* 3D Суверенная монета */}
        <motion.div
          key={flipCount}
          initial={flipCount > 0 ? { rotateY: 0, scale: 0.92 } : false}
          animate={
            phase === "flipping"
              ? { rotateY: [0, 720], scale: [1, 1.12, 1] }
              : { rotateY: 0, scale: 1 }
          }
          transition={{ duration: 0.52, ease: "easeInOut" }}
          className={cn(
            "relative grid h-44 w-44 place-items-center rounded-full border-4 shadow-[0_24px_60px_-15px_rgba(229,191,115,0.45)] sm:h-52 sm:w-52",
            coinFace === "heads"
              ? "border-gold-300 bg-gradient-to-br from-[#2a200d] via-[#171109] to-[#0b0804]"
              : "border-jade-400/75 bg-gradient-to-br from-[#0e261d] via-[#091612] to-[#050b09]",
          )}
        >
          <div className="pointer-events-none absolute inset-3 rounded-full border border-dashed border-gold-300/40" />
          <div className="text-center">
            {coinFace === "heads" ? (
              <>
                <span className="font-display text-[54px] font-extrabold leading-none text-gold-200 drop-shadow">
                  L
                </span>
                <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.26em] text-gold-300/80">
                  Орёл
                </p>
              </>
            ) : (
              <>
                <Crown
                  size={48}
                  className="mx-auto text-jade-300 drop-shadow"
                />
                <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.26em] text-jade-300/85">
                  Решка
                </p>
              </>
            )}
          </div>
        </motion.div>

        <p className="relative mt-6 text-center text-[13px] font-semibold text-white/65">
          {phase === "flipping"
            ? "Вращение монеты…"
            : phase === "streak"
              ? `Угадано! Банк ${formatCoins(currentPayout)} — заберите или удвойте`
              : `Ставка на: ${pick === "heads" ? "Орёл (LUMEN)" : "Решка (Корона)"} · 1.96×`}
        </p>
      </div>
    </GameShell>
  );
}

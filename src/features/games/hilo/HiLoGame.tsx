import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GameShell } from "../GameShell";
import { BetPanel, Field, ResultBadge, useStakeBounds } from "../BetPanel";
import { GAMES_BY_ID } from "@/data/games";
import { useStore } from "@/store/store";
import { cn, formatCoins, formatMultiplier } from "@/lib/format";
import { sfx } from "@/lib/sound";
import { randomInt } from "@/lib/rng";
import { PlayingCard } from "../cards/PlayingCard";
import type { Card, Suit } from "../cards/deck";
import {
  ArrowDown,
  ArrowUp,
  Coins,
  Equal,
  Play,
  RefreshCw,
  SkipForward,
} from "lucide-react";

const RANKS = [
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "J",
  "Q",
  "K",
  "A",
] as const;
const SUITS: Suit[] = ["♠", "♥", "♦", "♣"];

let cardSeq = 0;

export function rankScore(rank: string): number {
  const idx = RANKS.indexOf(rank as (typeof RANKS)[number]);
  return idx >= 0 ? idx + 2 : 2;
}

function drawSingleCard(): Card {
  const rank = RANKS[randomInt(RANKS.length)];
  const suit = SUITS[randomInt(SUITS.length)];
  const score = rankScore(rank);
  return {
    id: `hilo_${cardSeq++}_${rank}${suit}`,
    rank,
    suit,
    value: rank === "A" ? 11 : Math.min(10, score),
    baccaratValue: rank === "A" ? 1 : score >= 10 ? 0 : score,
  };
}

export function hiloStepOdds(currentRank: string) {
  const v = rankScore(currentRank); // 2..14
  if (v === 14) {
    return {
      highLabel: "Та же (Туз)",
      highShort: "= A",
      highChance: 1 / 13,
      highMult: (0.98 * 13),
      highMatch: (nextRank: string) => rankScore(nextRank) === 14,
      lowLabel: "Ниже",
      lowShort: "< A",
      lowChance: 12 / 13,
      lowMult: (0.98 * 13) / 12,
      lowMatch: (nextRank: string) => rankScore(nextRank) < 14,
    };
  }
  if (v === 2) {
    return {
      highLabel: "Выше",
      highShort: "> 2",
      highChance: 12 / 13,
      highMult: (0.98 * 13) / 12,
      highMatch: (nextRank: string) => rankScore(nextRank) > 2,
      lowLabel: "Та же (2)",
      lowShort: "= 2",
      lowChance: 1 / 13,
      lowMult: 0.98 * 13,
      lowMatch: (nextRank: string) => rankScore(nextRank) === 2,
    };
  }
  const highCount = 15 - v; // >= v
  const lowCount = v - 1; // <= v
  return {
    highLabel: "Выше или равно",
    highShort: `≥ ${currentRank}`,
    highChance: highCount / 13,
    highMult: (0.98 * 13) / highCount,
    highMatch: (nextRank: string) => rankScore(nextRank) >= v,
    lowLabel: "Ниже или равно",
    lowShort: `≤ ${currentRank}`,
    lowChance: lowCount / 13,
    lowMult: (0.98 * 13) / lowCount,
    lowMatch: (nextRank: string) => rankScore(nextRank) <= v,
  };
}

interface TrailItem {
  card: Card;
  stepMult?: number;
  skipped?: boolean;
  busted?: boolean;
}

export function HiLoGame() {
  const game = GAMES_BY_ID.hilo;
  const { max } = useStakeBounds(game);
  const balance = useStore((s) => s.balance);
  const startBet = useStore((s) => s.startBet);
  const finishBet = useStore((s) => s.finishBet);
  const pushToast = useStore((s) => s.pushToast);

  const [stake, setStake] = useState(100);
  const [phase, setPhase] = useState<"idle" | "playing" | "lost" | "cashed">(
    "idle",
  );
  const [currentCard, setCurrentCard] = useState<Card>(() => drawSingleCard());
  const [trail, setTrail] = useState<TrailItem[]>([]);
  const [multiplier, setMultiplier] = useState(1);
  const [skipsLeft, setSkipsLeft] = useState(3);
  const [steps, setSteps] = useState(0);
  const [lastResult, setLastResult] = useState<{
    won: boolean;
    payout: number;
    multiplier: number;
  } | null>(null);
  const [history, setHistory] = useState<
    { id: string; multiplier: number; won: boolean }[]
  >([]);

  const betIdRef = useRef<string | null>(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const roundStakeRef = useRef(stake);

  useEffect(() => {
    return () => {
      if (betIdRef.current && phaseRef.current === "playing") {
        useStore.getState().refundBet(betIdRef.current);
        betIdRef.current = null;
      }
    };
  }, []);

  const odds = useMemo(
    () => hiloStepOdds(currentCard.rank),
    [currentCard.rank],
  );

  const activeStake = phase === "playing" ? roundStakeRef.current : stake;
  const currentPayout = Math.round(activeStake * multiplier * 100) / 100;

  const startRound = () => {
    if (phase === "playing") return;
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
    betIdRef.current = res.betId;
    roundStakeRef.current = stake;
    const starter = drawSingleCard();
    setCurrentCard(starter);
    setTrail([{ card: starter }]);
    setMultiplier(1);
    setSkipsLeft(3);
    setSteps(0);
    setLastResult(null);
    setPhase("playing");
    sfx.card();
  };

  const handleGuess = (dir: "high" | "low") => {
    if (phase !== "playing" || !betIdRef.current) return;
    const next = drawSingleCard();
    const matched =
      dir === "high" ? odds.highMatch(next.rank) : odds.lowMatch(next.rank);
    const stepMult = dir === "high" ? odds.highMult : odds.lowMult;
    sfx.card();

    if (matched) {
      const nextMult = Math.round(multiplier * stepMult * 100) / 100;
      setCurrentCard(next);
      setTrail((t) => [...t, { card: next, stepMult }].slice(-10));
      setMultiplier(nextMult);
      setSteps((s) => s + 1);
      sfx.reveal();
    } else {
      const betId = betIdRef.current;
      betIdRef.current = null;
      setCurrentCard(next);
      setTrail((t) => [...t, { card: next, busted: true }].slice(-10));
      setPhase("lost");
      setLastResult({ won: false, payout: 0, multiplier: 0 });
      finishBet(betId, {
        payout: 0,
        multiplier: 0,
        meta: { steps, bustedOn: `${next.rank}${next.suit}` },
      });
      setHistory((h) =>
        [{ id: `${Date.now()}`, multiplier: 0, won: false }, ...h].slice(0, 18),
      );
      sfx.lose();
    }
  };

  const handleSkip = () => {
    if (phase !== "playing" || skipsLeft <= 0) return;
    const next = drawSingleCard();
    setCurrentCard(next);
    setTrail((t) => [...t, { card: next, skipped: true }].slice(-10));
    setSkipsLeft((s) => s - 1);
    sfx.click();
  };

  const handleCashout = () => {
    if (phase !== "playing" || steps === 0 || !betIdRef.current) return;
    const betId = betIdRef.current;
    betIdRef.current = null;
    const payout = Math.round(roundStakeRef.current * multiplier * 100) / 100;
    const mult = Math.round(multiplier * 100) / 100;
    setPhase("cashed");
    setLastResult({ won: true, payout, multiplier: mult });
    finishBet(betId, {
      payout,
      multiplier: mult,
      meta: { steps, lastCard: `${currentCard.rank}${currentCard.suit}` },
    });
    setHistory((h) =>
      [{ id: `${Date.now()}`, multiplier: mult, won: true }, ...h].slice(0, 18),
    );
    if (mult >= 5) sfx.bigWin();
    else sfx.win();
  };

  return (
    <GameShell
      game={game}
      history={
        <div className="flex flex-wrap gap-1.5">
          {history.length === 0 && (
            <span className="px-1 py-2 text-[12px] text-white/30">
              Завершённые серии появятся здесь
            </span>
          )}
          {history.map((h) => (
            <span
              key={h.id}
              className={cn(
                "num rounded-md border px-2 py-1 text-[11px] font-bold",
                h.won
                  ? "border-jade-400/35 bg-jade-400/12 text-jade-300"
                  : "border-ruby-400/30 bg-ruby-500/10 text-ruby-400",
              )}
            >
              {h.won ? formatMultiplier(h.multiplier) : "Проигрыш"}
            </span>
          ))}
        </div>
      }
      info={
        <>
          <p>{game.description}</p>
          <ul className="space-y-1 text-[12px] text-white/45">
            <li>• Доступно до 3 бесплатных пропусков карты за раунд</li>
            <li>• Множитель перемножается с каждым верным прогнозом</li>
            <li>• Забрать выигрыш можно после любого угаданного шага</li>
            <li>• RTP 98% на каждом шаге</li>
          </ul>
        </>
      }
      side={
        <>
          <BetPanel
            game={game}
            stake={stake}
            onStake={(v) => setStake(Math.min(max, v))}
            locked={phase === "playing"}
            disabled={phase === "playing" || stake > balance}
            footer={
              phase === "playing" ? (
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={steps === 0}
                    onClick={handleCashout}
                    className="btn-gold tap w-full py-3.5 text-[15px] disabled:opacity-45 sm:py-3"
                  >
                    <Coins size={16} />
                    {steps > 0
                      ? `Забрать · ${formatCoins(currentPayout)}`
                      : "Сделайте первый ход"}
                  </button>
                  <button
                    type="button"
                    disabled={skipsLeft <= 0}
                    onClick={handleSkip}
                    className="btn-soft tap w-full py-2.5 text-[12.5px] disabled:opacity-40"
                  >
                    <SkipForward size={14} /> Пропустить карту ({skipsLeft})
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={startRound}
                  disabled={stake > balance}
                  className="btn-primary tap w-full py-3.5 text-[15px] sm:py-3"
                >
                  <Play size={16} fill="currentColor" />
                  Начать игру · {formatCoins(stake)}
                </button>
              )
            }
          >
            <Field label="Текущая серия">
              <div className="grid grid-cols-2 divide-x divide-gold-400/15 rounded-xl border border-gold-400/15 bg-black/30 py-2.5">
                <div className="px-3">
                  <p className="text-[10px] uppercase tracking-wider text-white/40">
                    Множитель
                  </p>
                  <p className="num font-display text-lg font-extrabold text-gold-300">
                    {formatMultiplier(multiplier)}
                  </p>
                </div>
                <div className="px-3">
                  <p className="text-[10px] uppercase tracking-wider text-white/40">
                    Шагов
                  </p>
                  <p className="num font-display text-lg font-extrabold text-white">
                    {steps}
                  </p>
                </div>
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
      <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#1B1E2B] via-[#13151F] to-[#0D0F17] p-3 sm:p-6">
        {/* Верхняя лента показателей */}
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-2 sm:mb-4 sm:pb-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FFA200]">
              LUMEN CASINO · HI-LO
            </p>
            <p className="num font-display text-lg font-extrabold text-white sm:text-xl">
              {phase === "playing"
                ? `Банк ${formatCoins(currentPayout)}`
                : "Выберите ставку и начните серию"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {phase === "idle" && (
              <button
                type="button"
                onClick={() => {
                  sfx.card();
                  setCurrentCard(drawSingleCard());
                }}
                className="btn-soft tap h-9 px-3 text-[12px]"
              >
                <RefreshCw size={13} /> Новая карта
              </button>
            )}
            <span className="num rounded-lg border border-[#FFA200]/30 bg-[#FFA200]/10 px-2.5 py-1 text-[12px] font-bold text-[#FFA200]">
              {formatMultiplier(multiplier)}
            </span>
          </div>
        </div>

        {/* Шкала вероятностей Выше / Ниже */}
        <div className="mb-3 sm:mb-5">
          <div className="mb-1 flex items-center justify-between text-[11px] font-semibold sm:mb-1.5">
            <span className="text-[#10D981]">
              {odds.highShort} · {(odds.highChance * 100).toFixed(0)}%
            </span>
            <span className="text-rose-400">
              {odds.lowShort} · {(odds.lowChance * 100).toFixed(0)}%
            </span>
          </div>
          <div className="flex h-2 overflow-hidden rounded-full bg-[#232738]">
            <div
              className="bg-[#10D981] transition-all duration-300"
              style={{ width: `${odds.highChance * 100}%` }}
            />
            <div
              className="bg-rose-500 transition-all duration-300"
              style={{ width: `${odds.lowChance * 100}%` }}
            />
          </div>
        </div>

        {/* Центральная карта и кнопки прогноза */}
        <div className="grid items-center gap-2.5 sm:grid-cols-[1fr_auto_1fr] sm:gap-5">
          <button
            type="button"
            disabled={phase !== "playing"}
            onClick={() => handleGuess("high")}
            className={cn(
              "tap group flex min-h-[56px] flex-col items-center justify-center rounded-2xl border p-2.5 text-center transition-all sm:min-h-[78px] sm:p-4",
              phase === "playing"
                ? "border-jade-400/35 bg-jade-500/[0.08] hover:border-jade-400/70 hover:bg-jade-500/15 active:scale-[0.98]"
                : "border-white/[0.06] bg-white/[0.02] opacity-45",
            )}
          >
            <div className="flex items-center gap-1.5 text-[14px] font-bold text-jade-300">
              <ArrowUp size={16} />
              <span>{odds.highLabel}</span>
            </div>
            <p className="num mt-1 text-[12px] font-semibold text-white/75">
              {odds.highShort} · {(odds.highChance * 100).toFixed(1)}%
            </p>
            <span className="num mt-1 text-[11px] font-bold text-gold-300">
              ×{odds.highMult.toFixed(2)}
            </span>
          </button>

          <div className="flex flex-col items-center justify-center">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentCard.id}
                initial={{ opacity: 0, y: -14, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                transition={{ duration: 0.2 }}
                className="relative"
              >
                <PlayingCard card={currentCard} />
              </motion.div>
            </AnimatePresence>
            <span className="mt-2 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-white/40">
              {phase === "lost"
                ? "Не угадано"
                : phase === "cashed"
                  ? "Выигрыш забран"
                  : "Текущая карта"}
            </span>
          </div>

          <button
            type="button"
            disabled={phase !== "playing"}
            onClick={() => handleGuess("low")}
            className={cn(
              "tap group flex min-h-[56px] flex-col items-center justify-center rounded-2xl border p-2.5 text-center transition-all sm:min-h-[78px] sm:p-4",
              phase === "playing"
                ? "border-ruby-400/35 bg-ruby-500/[0.08] hover:border-ruby-400/70 hover:bg-ruby-500/15 active:scale-[0.98]"
                : "border-white/[0.06] bg-white/[0.02] opacity-45",
            )}
          >
            <div className="flex items-center gap-1.5 text-[14px] font-bold text-ruby-300">
              {rankScore(currentCard.rank) === 2 ? (
                <Equal size={16} />
              ) : (
                <ArrowDown size={16} />
              )}
              <span>{odds.lowLabel}</span>
            </div>
            <p className="num mt-1 text-[12px] font-semibold text-white/75">
              {odds.lowShort} · {(odds.lowChance * 100).toFixed(1)}%
            </p>
            <span className="num mt-1 text-[11px] font-bold text-gold-300">
              ×{odds.lowMult.toFixed(2)}
            </span>
          </button>
        </div>

        {/* История карт текущей серии */}
        <div className="mt-3 border-t border-gold-400/15 pt-2.5 sm:mt-6 sm:pt-3">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-white/35">
            История карт в раунде
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {(trail.length > 0 ? trail : [{ card: currentCard }]).map(
              (item, idx) => (
                <div
                  key={`${item.card.id}-${idx}`}
                  className={cn(
                    "flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-bold",
                    item.busted
                      ? "border-ruby-400/45 bg-ruby-500/15 text-ruby-300"
                      : item.skipped
                        ? "border-white/10 bg-white/[0.03] text-white/45"
                        : item.stepMult
                          ? "border-jade-400/35 bg-jade-500/10 text-jade-300"
                          : "border-gold-400/30 bg-gold-400/10 text-gold-200",
                  )}
                >
                  <span>
                    {item.card.rank}
                    {item.card.suit}
                  </span>
                  {item.stepMult && (
                    <span className="num text-[10px] opacity-80">
                      ×{item.stepMult.toFixed(2)}
                    </span>
                  )}
                  {item.skipped && (
                    <span className="text-[10px] opacity-70">пропуск</span>
                  )}
                  {item.busted && (
                    <span className="text-[10px]">мимо</span>
                  )}
                </div>
              ),
            )}
          </div>
        </div>
      </div>
    </GameShell>
  );
}

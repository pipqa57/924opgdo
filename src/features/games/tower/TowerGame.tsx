import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { GameShell } from "../GameShell";
import {
  BetPanel,
  Field,
  OptionRow,
  ResultBadge,
  useStakeBounds,
} from "../BetPanel";
import { GAMES_BY_ID } from "@/data/games";
import { useStore } from "@/store/store";
import { cn, formatCoins, formatMultiplier } from "@/lib/format";
import { sfx } from "@/lib/sound";
import { shuffle } from "@/lib/rng";
import { Coins, Crown, Flame, Gem, Lock, Play, ShieldAlert } from "lucide-react";

export type TowerDiff = "easy" | "medium" | "hard" | "expert";

export const TOWER_DIFFS: Record<
  TowerDiff,
  { label: string; doors: number; safe: number; floors: number }
> = {
  easy: { label: "Легко", doors: 4, safe: 3, floors: 8 },
  medium: { label: "Средне", doors: 3, safe: 2, floors: 8 },
  hard: { label: "Сложно", doors: 3, safe: 1, floors: 8 },
  expert: { label: "Экстрим", doors: 4, safe: 1, floors: 8 },
};

export function towerMultiplier(diff: TowerDiff, clearedFloors: number): number {
  if (clearedFloors <= 0) return 1;
  const { doors, safe } = TOWER_DIFFS[diff];
  const raw = 0.98 * (doors / safe) ** clearedFloors;
  return Math.floor(raw * 100) / 100;
}

interface FloorPlan {
  traps: Set<number>;
  picked?: number;
}

function buildTower(diff: TowerDiff): FloorPlan[] {
  const { doors, safe, floors } = TOWER_DIFFS[diff];
  const trapCount = doors - safe;
  return Array.from({ length: floors }, () => {
    const indices = shuffle(Array.from({ length: doors }, (_, i) => i));
    return {
      traps: new Set(indices.slice(0, trapCount)),
    };
  });
}

export function TowerGame() {
  const game = GAMES_BY_ID.tower;
  const { max } = useStakeBounds(game);
  const balance = useStore((s) => s.balance);
  const startBet = useStore((s) => s.startBet);
  const finishBet = useStore((s) => s.finishBet);
  const pushToast = useStore((s) => s.pushToast);

  const [stake, setStake] = useState(100);
  const [diff, setDiff] = useState<TowerDiff>("medium");
  const [phase, setPhase] = useState<"idle" | "playing" | "lost" | "won">(
    "idle",
  );
  const [tower, setTower] = useState<FloorPlan[]>(() => buildTower("medium"));
  const [currentFloor, setCurrentFloor] = useState(0);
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

  const cfg = TOWER_DIFFS[diff];
  const currentMult = useMemo(
    () => towerMultiplier(diff, currentFloor),
    [diff, currentFloor],
  );
  const nextMult = useMemo(
    () => towerMultiplier(diff, Math.min(cfg.floors, currentFloor + 1)),
    [diff, cfg.floors, currentFloor],
  );
  const activeStake = phase === "playing" ? roundStakeRef.current : stake;
  const cashoutValue = Math.round(activeStake * currentMult * 100) / 100;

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
    setTower(buildTower(diff));
    setCurrentFloor(0);
    setLastResult(null);
    setPhase("playing");
    sfx.click();
  };

  const settleWin = (floorCount: number) => {
    const betId = betIdRef.current;
    if (!betId) return;
    betIdRef.current = null;
    const mult = towerMultiplier(diff, floorCount);
    const payout = Math.round(roundStakeRef.current * mult * 100) / 100;
    setPhase("won");
    setLastResult({ won: true, payout, multiplier: mult });
    finishBet(betId, {
      payout,
      multiplier: mult,
      meta: { diff, floors: floorCount },
    });
    setHistory((h) =>
      [{ id: `${Date.now()}`, multiplier: mult, won: true }, ...h].slice(0, 18),
    );
    if (mult >= 10) sfx.jackpot();
    else if (mult >= 3) sfx.bigWin();
    else sfx.win();
  };

  const pickDoor = (floorIdx: number, doorIdx: number) => {
    if (phase !== "playing" || floorIdx !== currentFloor) return;
    const plan = tower[floorIdx];
    const updated = tower.map((f, idx) =>
      idx === floorIdx ? { ...f, picked: doorIdx } : f,
    );
    setTower(updated);

    if (plan.traps.has(doorIdx)) {
      const betId = betIdRef.current;
      betIdRef.current = null;
      setPhase("lost");
      setLastResult({ won: false, payout: 0, multiplier: 0 });
      if (betId) {
        finishBet(betId, {
          payout: 0,
          multiplier: 0,
          meta: { diff, bustedFloor: floorIdx + 1 },
        });
      }
      setHistory((h) =>
        [{ id: `${Date.now()}`, multiplier: 0, won: false }, ...h].slice(0, 18),
      );
      sfx.explosion();
      return;
    }

    sfx.reveal();
    const nextFloor = currentFloor + 1;
    setCurrentFloor(nextFloor);
    if (nextFloor >= cfg.floors) {
      settleWin(nextFloor);
    }
  };

  const floorIndexesTopToBottom = useMemo(
    () => Array.from({ length: cfg.floors }, (_, i) => cfg.floors - 1 - i),
    [cfg.floors],
  );

  return (
    <GameShell
      game={game}
      history={
        <div className="flex flex-wrap gap-1.5">
          {history.length === 0 && (
            <span className="px-1 py-2 text-[12px] text-white/30">
              Восхождения появятся здесь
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
              {h.won ? formatMultiplier(h.multiplier) : "Ловушка"}
            </span>
          ))}
        </div>
      }
      info={
        <>
          <p>{game.description}</p>
          <ul className="space-y-1 text-[12px] text-white/45">
            <li>• 8 этажей от основания к золотой короне</li>
            <li>• Выбирайте уровень риска: от 3 безопасных дверей до 1 из 4</li>
            <li>• Забрать выигрыш можно на любом пройденном этаже</li>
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
            locked={phase === "playing"}
            disabled={phase === "playing" || stake > balance}
            footer={
              phase === "playing" ? (
                <button
                  type="button"
                  disabled={currentFloor === 0}
                  onClick={() => settleWin(currentFloor)}
                  className="btn-gold tap w-full py-3.5 text-[15px] disabled:opacity-45 sm:py-3"
                >
                  <Coins size={16} />
                  {currentFloor > 0
                    ? `Забрать · ${formatCoins(cashoutValue)}`
                    : "Откройте 1-й этаж"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startRound}
                  disabled={stake > balance}
                  className="btn-primary tap w-full py-3.5 text-[15px] sm:py-3"
                >
                  <Play size={16} fill="currentColor" />
                  Начать восхождение · {formatCoins(stake)}
                </button>
              )
            }
          >
            <Field label="Сложность башни">
              <OptionRow
                disabled={phase === "playing"}
                value={diff}
                onChange={(v) => {
                  setDiff(v);
                  if (phase !== "playing") {
                    setTower(buildTower(v));
                    setCurrentFloor(0);
                    setLastResult(null);
                  }
                }}
                options={[
                  { value: "easy", label: "3/4" },
                  { value: "medium", label: "2/3" },
                  { value: "hard", label: "1/3" },
                  { value: "expert", label: "1/4" },
                ]}
              />
              <p className="mt-1.5 text-[11px] text-white/45">
                {cfg.label}: {cfg.safe} безоп. / {cfg.doors - cfg.safe} ловуш.
                на этаже
              </p>
            </Field>
            <Field label="Следующий этаж">
              <div className="flex items-center justify-between rounded-xl border border-gold-400/15 bg-black/30 px-3 py-2">
                <span className="text-[12px] text-white/50">
                  Этаж {Math.min(cfg.floors, currentFloor + 1)} из {cfg.floors}
                </span>
                <span className="num font-display text-[15px] font-extrabold text-gold-300">
                  {formatMultiplier(nextMult)}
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
      <div className="rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#1B1E2B] via-[#13151F] to-[#0D0F17] p-2 sm:p-5">
        <div className="mb-2 flex items-center justify-between border-b border-white/[0.08] pb-1.5 sm:mb-3 sm:pb-2.5">
          <div className="flex items-center gap-2">
            <Crown size={15} className="text-[#FFA200]" />
            <span className="font-display text-[12px] font-bold uppercase tracking-[0.14em] text-white sm:text-[13px] sm:tracking-[0.16em]">
              LUMEN TOWER · {cfg.label}
            </span>
          </div>
          <span className="num rounded-lg border border-[#10D981]/30 bg-[#10D981]/10 px-2.5 py-0.5 text-[12px] font-bold text-[#10D981] sm:text-[12.5px]">
            {currentFloor > 0 ? formatMultiplier(currentMult) : "Старт"}
          </span>
        </div>

        <div className="space-y-1 sm:space-y-1.5">
          {floorIndexesTopToBottom.map((floorIdx) => {
            const floorPlan = tower[floorIdx];
            const isActive = phase === "playing" && floorIdx === currentFloor;
            const isCleared = floorIdx < currentFloor;
            const revealed = phase === "lost" || phase === "won" || isCleared;
            const floorMult = towerMultiplier(diff, floorIdx + 1);

            return (
              <div
                key={floorIdx}
                className={cn(
                  "flex items-center gap-1.5 rounded-xl border px-1.5 py-0.5 transition-all sm:gap-2 sm:px-2 sm:py-1.5",
                  isActive
                    ? "border-[#FFA200]/65 bg-[#FFA200]/[0.09] shadow-[0_0_24px_-10px_rgba(255,162,0,0.55)]"
                    : isCleared
                      ? "border-[#10D981]/30 bg-[#10D981]/[0.06]"
                      : "border-white/[0.06] bg-[#161925]",
                )}
              >
                <span className="num w-6 shrink-0 text-center text-[11px] font-bold text-white/40">
                  {floorIdx + 1}
                </span>

                <div
                  className="grid flex-1 gap-1.5"
                  style={{
                    gridTemplateColumns: `repeat(${cfg.doors}, minmax(0, 1fr))`,
                  }}
                >
                  {Array.from({ length: cfg.doors }).map((_, doorIdx) => {
                    const isTrap = floorPlan?.traps.has(doorIdx);
                    const isPicked = floorPlan?.picked === doorIdx;
                    const showTrap = revealed && isTrap;
                    const showSafe = revealed && !isTrap;

                    return (
                      <motion.button
                        key={doorIdx}
                        type="button"
                        disabled={!isActive}
                        aria-label={`Этаж ${floorIdx + 1}, дверь ${doorIdx + 1}`}
                        onClick={() => pickDoor(floorIdx, doorIdx)}
                        whileTap={isActive ? { scale: 0.96 } : undefined}
                        className={cn(
                          "tap flex min-h-[44px] items-center justify-center rounded-lg border text-[13px] font-bold transition-all",
                          showTrap && isPicked
                            ? "border-ruby-400 bg-ruby-500/25 text-ruby-300"
                            : showTrap
                              ? "border-ruby-400/25 bg-ruby-500/10 text-ruby-400/70"
                              : showSafe && isPicked
                                ? "border-jade-400 bg-jade-500/20 text-jade-300"
                                : showSafe
                                  ? "border-jade-400/20 bg-jade-500/[0.06] text-jade-300/60"
                                  : isActive
                                    ? "border-[#FFA200]/50 bg-[#232738] text-[#FFA200] hover:border-[#FFA200] hover:bg-[#FFA200]/15"
                                    : "border-white/[0.06] bg-[#11141E] text-white/25",
                        )}
                      >
                        {showTrap ? (
                          isPicked ? (
                            <Flame size={16} />
                          ) : (
                            <ShieldAlert size={14} />
                          )
                        ) : showSafe ? (
                          <Gem size={15} />
                        ) : (
                          <Lock size={13} className="opacity-55" />
                        )}
                      </motion.button>
                    );
                  })}
                </div>

                <span
                  className={cn(
                    "num w-14 shrink-0 text-right text-[11px] font-bold sm:w-16",
                    isActive
                      ? "text-gold-200"
                      : isCleared
                        ? "text-jade-300"
                        : "text-white/35",
                  )}
                >
                  {floorMult >= 1000
                    ? `${Math.round(floorMult)}×`
                    : formatMultiplier(floorMult)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </GameShell>
  );
}

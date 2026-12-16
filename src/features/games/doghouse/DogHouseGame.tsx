import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  Coins,
  Crown,
  Gauge,
  Info,
  Lock,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import { GameShell } from "../GameShell";
import { BetPanel, Field, useStakeBounds } from "../BetPanel";
import { GAMES_BY_ID } from "@/data/games";
import { useStore } from "@/store/store";
import { cn, formatCoins, formatMultiplier } from "@/lib/format";
import { sfx } from "@/lib/sound";
import { Modal } from "@/components/ui";
import {
  DOG_BUY_BONUS_COST,
  DOG_MAX_WIN_MULTIPLIER,
  DOG_PAYLINES,
  DOG_SYMBOL_LIST,
  DOG_SYMBOLS,
  INITIAL_DEMO_GRID,
  PAYLINE_COLORS,
  SPLASH_PREVIEW_GRID,
  evaluateDogHouseSpin,
  rollBonusWheelGrid,
  spinDogHouseGrid,
  type DogCell,
  type DogGrid,
  type DogSpinEvaluation,
  type StickyWildMap,
} from "./dogHouseMath";
import {
  DogHouseBonePlaque,
  DogSymbolArt,
  RoofPeekingDogs,
} from "./DogHouseArt";

const SPLASH_PREF_KEY = "lumen.doghouse.hideSplash.v1";

function readHideSplash(): boolean {
  try {
    return localStorage.getItem(SPLASH_PREF_KEY) === "1";
  } catch {
    return false;
  }
}

const SPLASH_SLIDES = [
  {
    title: "WIN UP TO 6,750 X BET",
    subtitle: "Липкие будки WILD 2X и 3X на барабанах 2, 3 и 4 складываются!",
  },
  {
    title: "STICKY WILDS FREE SPINS",
    subtitle: "Каждый WILD во фриспинах прилипает к клетке до конца бонус-раунда",
  },
  {
    title: "ДО 27 ФРИСПИНОВ",
    subtitle: "3 лапки BONUS запускают сетку 3×3 для розыгрыша числа вращений",
  },
];

const REEL_POOL: DogCell[] = [
  { id: "rottweiler" },
  { id: "yorkie" },
  { id: "wild", multiplier: 3 },
  { id: "pug" },
  { id: "collar" },
  { id: "a" },
  { id: "bonus" },
  { id: "k" },
];

function DogHouseReel({
  column,
  reelIndex,
  spinning,
  landSeq,
  winCells,
  stickyWilds,
  anticipation,
  isFreeSpin,
}: {
  column: DogCell[];
  reelIndex: number;
  spinning: boolean;
  landSeq: number;
  winCells: Set<string>;
  stickyWilds: StickyWildMap;
  anticipation: boolean;
  isFreeSpin: boolean;
}) {
  return (
    <div
      className={cn(
        "relative h-[196px] overflow-hidden rounded-lg border border-[#431F09] bg-gradient-to-b from-[#512512] via-[#663119] to-[#461E0D] shadow-[inset_0_12px_20px_rgba(0,0,0,0.65),inset_0_-12px_20px_rgba(0,0,0,0.65)] sm:h-[264px]",
        anticipation &&
          spinning &&
          "ring-2 ring-[#FACC15] shadow-[0_0_24px_rgba(250,204,21,0.65)]",
      )}
    >
      {/* Деревянная вертикальная фактура */}
      <div className="pointer-events-none absolute inset-x-0 top-1/3 h-px bg-black/25" />
      <div className="pointer-events-none absolute inset-x-0 top-2/3 h-px bg-black/25" />

      {spinning ? (
        <div className="relative h-full">
          <div className="animate-reel-scroll reel-blur">
            {[...REEL_POOL, ...REEL_POOL].map((cell, i) => (
              <div
                key={i}
                className="grid h-[65px] place-items-center p-1 sm:h-[88px] sm:p-1.5"
              >
                <DogSymbolArt cell={cell} className="h-14 w-14 sm:h-[72px] sm:w-[72px]" />
              </div>
            ))}
          </div>
          {/* Зафиксированные Sticky Wilds поверх крутящегося барабана */}
          {isFreeSpin &&
            [0, 1, 2].map((row) => {
              const mult = stickyWilds[`${reelIndex}-${row}`];
              if (!mult) return null;
              return (
                <div
                  key={`sticky-${row}`}
                  className="absolute inset-x-0 z-20 grid place-items-center p-1 sm:p-1.5"
                  style={{
                    top: `${(row / 3) * 100}%`,
                    height: "33.3333%",
                  }}
                >
                  <div className="relative grid h-full w-full place-items-center rounded-lg bg-[#3B180A]/90 ring-2 ring-[#FACC15] shadow-[0_0_16px_rgba(250,204,21,0.55)]">
                    <DogSymbolArt
                      cell={{ id: "wild", multiplier: mult }}
                      sticky
                      highlighted
                      className="h-14 w-14 sm:h-[72px] sm:w-[72px]"
                    />
                  </div>
                </div>
              );
            })}
        </div>
      ) : (
        <div
          key={`dh-land-${reelIndex}-${landSeq}`}
          className={cn("grid h-full grid-rows-3", landSeq > 0 && "animate-reel-land")}
        >
          {column.map((cell, row) => {
            const key = `${reelIndex}-${row}`;
            const isWin = winCells.has(key);
            const stickyMult = isFreeSpin ? stickyWilds[key] : undefined;
            const effectiveCell: DogCell = stickyMult
              ? { id: "wild", multiplier: stickyMult }
              : cell;
            return (
              <div
                key={row}
                className={cn(
                  "relative grid place-items-center p-0.5 transition-transform duration-200 sm:p-1.5",
                  isWin && "z-10 scale-[1.06]",
                )}
              >
                <DogSymbolArt
                  cell={effectiveCell}
                  highlighted={isWin || Boolean(stickyMult)}
                  sticky={Boolean(stickyMult)}
                  className="h-14 w-14 sm:h-[74px] sm:w-[74px]"
                />
                {isWin && (
                  <motion.span
                    initial={{ opacity: 0, scale: 0.78 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="pointer-events-none absolute inset-0.5 rounded-lg border-2 border-[#FDE047] shadow-[0_0_16px_rgba(250,204,21,0.85),inset_0_0_10px_rgba(250,204,21,0.35)]"
                  />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Пейзаж пригорода как на скриншотах The Dog House (день / закат фриспинов) */
function BackyardBackdrop({ evening = false }: { evening?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden transition-colors duration-700",
        evening
          ? "bg-gradient-to-b from-[#3B1D5E] via-[#B45309] to-[#4ADE80]"
          : "bg-gradient-to-b from-[#67C6F7] via-[#A9E3FD] to-[#7AD77D]",
      )}
    >
      {/* Облака */}
      <div className="absolute left-[8%] top-4 h-7 w-24 rounded-full bg-white/65 blur-[1px]" />
      <div className="absolute right-[12%] top-6 h-8 w-28 rounded-full bg-white/55 blur-[1px]" />

      {/* Соседские домики вдалеке */}
      <svg
        viewBox="0 0 800 300"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
      >
        {/* Дерево справа */}
        <circle cx="715" cy="95" r="78" fill={evening ? "#166534" : "#4D9E39"} opacity="0.85" />
        <circle cx="670" cy="115" r="56" fill={evening ? "#15803D" : "#62B844"} opacity="0.9" />
        {/* Дальний домик */}
        <polygon points="620,170 700,122 780,170" fill="#B95D3A" opacity="0.7" />
        <rect x="635" y="170" width="130" height="72" fill="#E9D8C8" opacity="0.7" />
        {/* Белый деревянный забор */}
        <g opacity="0.92">
          <rect x="0" y="190" width="800" height="10" fill="#F8FAFC" />
          <rect x="0" y="216" width="800" height="10" fill="#E2E8F0" />
          {Array.from({ length: 24 }).map((_, idx) => {
            const x = idx * 34 + 4;
            return (
              <polygon
                key={idx}
                points={`${x},168 ${x + 11},156 ${x + 22},168 ${x + 22},235 ${x},235`}
                fill="#FFFFFF"
                stroke="#CBD5E1"
                strokeWidth="1"
              />
            );
          })}
        </g>
        {/* Зелёная лужайка */}
        <path
          d="M0 222 Q400 208 800 224 L800 300 L0 300 Z"
          fill={evening ? "#15803D" : "#44A82B"}
        />
        <path
          d="M0 245 Q380 234 800 246 L800 300 L0 300 Z"
          fill={evening ? "#14532D" : "#348920"}
        />
      </svg>
    </div>
  );
}

export function DogHouseGame() {
  const game = GAMES_BY_ID["dog-house"];
  const { max } = useStakeBounds(game);
  const balance = useStore((s) => s.balance);
  const startBet = useStore((s) => s.startBet);
  const finishBet = useStore((s) => s.finishBet);
  const deposit = useStore((s) => s.deposit);
  const pushToast = useStore((s) => s.pushToast);

  const [showSplash, setShowSplash] = useState(() => !readHideSplash());
  const [dontShowAgain, setDontShowAgain] = useState(() => readHideSplash());
  const [splashSlide, setSplashSlide] = useState(0);

  const [stake, setStake] = useState(200);
  const [grid, setGrid] = useState<DogGrid>(() => INITIAL_DEMO_GRID);
  const [spinning, setSpinning] = useState(false);
  const [stoppedReels, setStoppedReels] = useState<boolean[]>([
    true,
    true,
    true,
    true,
    true,
  ]);
  const [reelLandSeq, setReelLandSeq] = useState<number[]>([0, 0, 0, 0, 0]);
  const [evaluation, setEvaluation] = useState<DogSpinEvaluation | null>(null);
  const [lastWin, setLastWin] = useState<number | null>(null);
  const [activeWinLineIdx, setActiveWinLineIdx] = useState(0);

  const [turbo, setTurbo] = useState(false);
  const [auto, setAuto] = useState(0);
  const [paytableOpen, setPaytableOpen] = useState(false);
  const [betSheetOpen, setBetSheetOpen] = useState(false);

  // Free Spins & 3x3 Bonus Wheel state
  const [bonusWheelOpen, setBonusWheelOpen] = useState(false);
  const [bonusWheelCells, setBonusWheelCells] = useState<number[]>(
    Array(9).fill(0),
  );
  const [bonusWheelRevealed, setBonusWheelRevealed] = useState(0);
  const [freeSpinsLeft, setFreeSpinsLeft] = useState(0);
  const [freeSpinsTotal, setFreeSpinsTotal] = useState(0);
  const [freeSpinsWin, setFreeSpinsWin] = useState(0);
  const [stickyWilds, setStickyWilds] = useState<StickyWildMap>({});

  const [history, setHistory] = useState<
    { id: string; multiplier: number; win: number; isBonus?: boolean }[]
  >([]);

  const spinningRef = useRef(false);
  const autoRef = useRef(0);
  const freeSpinsRef = useRef(0);
  const freeSpinStakeRef = useRef(stake);
  const freeSpinBetIdRef = useRef<string | null>(null);
  const freeSpinsWinRef = useRef(0);
  const stickyWildsRef = useRef<StickyWildMap>({});
  const stakeRef = useRef(stake);
  stakeRef.current = stake;
  const timersRef = useRef<number[]>([]);
  const betIdRef = useRef<string | null>(null);
  const runSpinRef = useRef<() => void>(() => {});

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearTimers();
      autoRef.current = 0;
      freeSpinsRef.current = 0;
      if (betIdRef.current && spinningRef.current) {
        useStore.getState().refundBet(betIdRef.current);
        betIdRef.current = null;
      }
      if (freeSpinBetIdRef.current) {
        useStore.getState().refundBet(freeSpinBetIdRef.current);
        freeSpinBetIdRef.current = null;
      }
    };
  }, []);

  // Цикл поочерёдного показа выигравших линий в нижней плашке
  useEffect(() => {
    if (!evaluation || evaluation.lineWins.length <= 1) {
      setActiveWinLineIdx(0);
      return;
    }
    const id = window.setInterval(() => {
      setActiveWinLineIdx((prev) => (prev + 1) % evaluation.lineWins.length);
    }, 1700);
    return () => window.clearInterval(id);
  }, [evaluation]);

  // Авто-слайдер на заставке
  useEffect(() => {
    if (!showSplash) return;
    const id = window.setInterval(() => {
      setSplashSlide((s) => (s + 1) % SPLASH_SLIDES.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, [showSplash]);

  const dismissSplash = () => {
    sfx.click();
    try {
      if (dontShowAgain) {
        localStorage.setItem(SPLASH_PREF_KEY, "1");
      } else {
        localStorage.removeItem(SPLASH_PREF_KEY);
      }
    } catch {
      /* ignore */
    }
    setShowSplash(false);
  };

  const launchBonusWheel = useCallback(
    (betAmount: number, buyBetId: string | null) => {
      const cells = rollBonusWheelGrid();
      const totalAwarded = cells.reduce((a, b) => a + b, 0);
      setBonusWheelCells(cells);
      setBonusWheelRevealed(0);
      setBonusWheelOpen(true);
      stickyWildsRef.current = {};
      setStickyWilds({});
      freeSpinStakeRef.current = betAmount;
      freeSpinBetIdRef.current = buyBetId;
      freeSpinsWinRef.current = 0;
      setFreeSpinsWin(0);
      setFreeSpinsTotal(totalAwarded);
      setFreeSpinsLeft(totalAwarded);
      freeSpinsRef.current = totalAwarded;

      for (let i = 1; i <= 9; i++) {
        const t = window.setTimeout(() => {
          setBonusWheelRevealed(i);
          sfx.chip();
        }, i * 190);
        timersRef.current.push(t);
      }

      const startTimer = window.setTimeout(() => {
        setBonusWheelOpen(false);
        sfx.jackpot();
        pushToast({
          title: `Бонус: ${totalAwarded} фриспинов!`,
          description: "Все будки WILD 2X/3X становятся липкими до конца раунда",
          variant: "win",
        });
        runSpinRef.current();
      }, 2500);
      timersRef.current.push(startTimer);
    },
    [pushToast],
  );

  const runSpin = useCallback(() => {
    if (spinningRef.current || bonusWheelOpen) return;
    if (showSplash) setShowSplash(false);

    const isFreeSpin = freeSpinsRef.current > 0;
    const bet = isFreeSpin
      ? freeSpinStakeRef.current || stakeRef.current
      : stakeRef.current;

    let betId: string | null = null;
    if (!isFreeSpin) {
      if (bet > useStore.getState().balance) {
        setAuto(0);
        autoRef.current = 0;
        pushToast({
          title: "Недостаточно монет",
          description: "Пополните виртуальный баланс",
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
      betId = res.betId;
    } else {
      freeSpinsRef.current -= 1;
      setFreeSpinsLeft(freeSpinsRef.current);
    }

    clearTimers();
    betIdRef.current = betId;
    spinningRef.current = true;
    setSpinning(true);
    setStoppedReels([false, false, false, false, false]);
    setEvaluation(null);
    if (!isFreeSpin) setLastWin(null);
    sfx.spin();

    const nextGrid = spinDogHouseGrid(
      isFreeSpin ? stickyWildsRef.current : undefined,
      { isFreeSpin },
    );

    const baseDelay = turbo ? 180 : 420;
    const gap = turbo ? 85 : 190;
    const reel1HasBonus = nextGrid[0].some((c) => c.id === "bonus");
    const reel3HasBonus = nextGrid[2].some((c) => c.id === "bonus");
    const hasAnticipation = !isFreeSpin && reel1HasBonus && reel3HasBonus;

    nextGrid.forEach((_, r) => {
      const extraWait = r === 4 && hasAnticipation ? (turbo ? 180 : 520) : 0;
      const t = window.setTimeout(() => {
        sfx.reelStop(r);
        setGrid((prev) =>
          prev.map((col, idx) => (idx === r ? nextGrid[r] : col)),
        );
        setStoppedReels((prev) => prev.map((s, idx) => (idx === r ? true : s)));
        setReelLandSeq((prev) =>
          prev.map((seq, idx) => (idx === r ? seq + 1 : seq)),
        );
      }, baseDelay + r * gap + extraWait);
      timersRef.current.push(t);
    });

    const totalDelay =
      baseDelay + 4 * gap + (hasAnticipation ? (turbo ? 180 : 520) : 0) + 120;

    const doneTimer = window.setTimeout(() => {
      // Фиксируем новые липкие Wilds во фриспинах
      let mergedGrid = nextGrid;
      if (isFreeSpin) {
        const nextSticky = { ...stickyWildsRef.current };
        let addedSticky = false;
        for (let r = 1; r <= 3; r++) {
          for (let row = 0; row < 3; row++) {
            const key = `${r}-${row}`;
            if (!nextSticky[key] && nextGrid[r][row].id === "wild") {
              nextSticky[key] = nextGrid[r][row].multiplier ?? 2;
              addedSticky = true;
            }
          }
        }
        if (addedSticky) {
          stickyWildsRef.current = nextSticky;
          setStickyWilds(nextSticky);
          sfx.chip();
        }
        mergedGrid = nextGrid.map((col, r) =>
          col.map((cell, row) => {
            const mult = nextSticky[`${r}-${row}`];
            return mult ? { id: "wild", multiplier: mult } : cell;
          }),
        );
      }

      const ev = evaluateDogHouseSpin(mergedGrid, bet);
      setGrid(mergedGrid);
      setStoppedReels([true, true, true, true, true]);
      setSpinning(false);
      spinningRef.current = false;
      betIdRef.current = null;
      setEvaluation(ev);
      setLastWin(ev.totalPayout);

      if (!isFreeSpin && betId) {
        finishBet(betId, {
          payout: ev.totalPayout,
          multiplier: ev.totalMultiplier,
          meta: { lines: ev.lineWins.length, bonus: ev.bonusTriggered ? 1 : 0 },
        });
      } else if (isFreeSpin) {
        const nextFsTotal =
          Math.round((freeSpinsWinRef.current + ev.totalPayout) * 100) / 100;
        freeSpinsWinRef.current = nextFsTotal;
        setFreeSpinsWin(nextFsTotal);
        if (ev.totalPayout > 0 && !freeSpinBetIdRef.current) {
          deposit(ev.totalPayout, "The Dog House · Фриспин");
        }
        if (freeSpinsRef.current === 0) {
          // Если раунд запускался через Buy Bonus — закрываем открытую ставку с полным выигрышем
          if (freeSpinBetIdRef.current) {
            const buyBetCost = bet * DOG_BUY_BONUS_COST;
            finishBet(freeSpinBetIdRef.current, {
              payout: nextFsTotal,
              multiplier:
                buyBetCost > 0
                  ? Math.round((nextFsTotal / buyBetCost) * 100) / 100
                  : 0,
              meta: { buyBonus: 1 },
            });
            freeSpinBetIdRef.current = null;
          }
          if (nextFsTotal > 0) {
            pushToast({
              title: "Бонус-раунд завершён!",
              description: `Суммарный выигрыш: +${formatCoins(nextFsTotal)} L`,
              variant: "win",
              amount: nextFsTotal,
            });
          }
          setFreeSpinsTotal(0);
          stickyWildsRef.current = {};
          setStickyWilds({});
        }
      }

      setHistory((h) =>
        [
          {
            id: `${Date.now()}-${Math.random()}`,
            multiplier: ev.totalMultiplier,
            win: ev.totalPayout,
            isBonus: ev.bonusTriggered,
          },
          ...h,
        ].slice(0, 20),
      );

      if (ev.totalPayout > 0) {
        if (ev.totalMultiplier >= 25) sfx.jackpot();
        else if (ev.totalMultiplier >= 8) sfx.bigWin();
        else sfx.win();
      } else {
        sfx.tick();
      }

      if (ev.bonusTriggered && !isFreeSpin) {
        sfx.jackpot();
        setAuto(0);
        autoRef.current = 0;
        const wheelTimer = window.setTimeout(() => {
          launchBonusWheel(bet, null);
        }, 650);
        timersRef.current.push(wheelTimer);
        return;
      }

      if (freeSpinsRef.current > 0) {
        const nextFs = window.setTimeout(
          () => runSpinRef.current(),
          turbo ? 420 : 950,
        );
        timersRef.current.push(nextFs);
      } else if (autoRef.current > 0) {
        autoRef.current -= 1;
        setAuto(autoRef.current);
        if (autoRef.current > 0) {
          const nextAuto = window.setTimeout(
            () => runSpinRef.current(),
            turbo ? 350 : 880,
          );
          timersRef.current.push(nextAuto);
        }
      }
    }, totalDelay);
    timersRef.current.push(doneTimer);
  }, [
    bonusWheelOpen,
    deposit,
    finishBet,
    game.id,
    launchBonusWheel,
    pushToast,
    showSplash,
    startBet,
    turbo,
  ]);
  runSpinRef.current = runSpin;

  const buyBonusRound = () => {
    if (spinningRef.current || freeSpinsRef.current > 0 || bonusWheelOpen)
      return;
    const cost = stake * DOG_BUY_BONUS_COST;
    if (cost > balance) {
      pushToast({
        title: "Недостаточно монет",
        description: `Покупка бонуса стоит ${formatCoins(cost)} L`,
        variant: "lose",
      });
      sfx.error();
      return;
    }
    const res = startBet(game.id, cost);
    if (!res.ok || !res.betId) return;
    if (showSplash) setShowSplash(false);
    setAuto(0);
    autoRef.current = 0;
    setEvaluation(null);
    // Показываем 3 бонусные лапки на барабанах 1, 3, 5 и запускаем колесо 3x3
    const bonusGrid = spinDogHouseGrid(undefined, { forceBonus: true });
    setGrid(bonusGrid);
    sfx.jackpot();
    launchBonusWheel(stake, res.betId);
  };

  const startAuto = (count: number) => {
    if (spinningRef.current || freeSpinsRef.current > 0 || bonusWheelOpen)
      return;
    autoRef.current = count;
    setAuto(count);
    runSpin();
  };

  const stopAuto = () => {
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
      if (!spinningRef.current && autoRef.current === 0 && !bonusWheelOpen) {
        runSpinRef.current();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [bonusWheelOpen]);

  const winCells = useMemo(() => {
    const set = new Set<string>();
    if (!evaluation) return set;
    evaluation.lineWins.forEach((w) =>
      w.positions.forEach((p) => set.add(`${p.reel}-${p.row}`)),
    );
    evaluation.bonusPositions.forEach((p) => set.add(`${p.reel}-${p.row}`));
    return set;
  }, [evaluation]);

  const activeLineWin =
    evaluation && evaluation.lineWins.length > 0
      ? evaluation.lineWins[activeWinLineIdx % evaluation.lineWins.length]
      : null;

  const isFreeSpinActive = freeSpinsLeft > 0 || freeSpinsTotal > 0;
  const maxWinCoins = Math.min(
    stake * DOG_MAX_WIN_MULTIPLIER,
    max * DOG_MAX_WIN_MULTIPLIER,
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
                h.isBonus
                  ? "border-[#F43F5E]/60 bg-[#F43F5E]/15 text-[#FDA4AF]"
                  : h.win > 0
                    ? h.multiplier >= 10
                      ? "border-[#FFA200]/55 bg-[#FFA200]/15 text-[#FFD166]"
                      : "border-[#10D981]/35 bg-[#10D981]/10 text-[#6EE7B7]"
                    : "border-white/[0.07] bg-white/[0.03] text-white/35",
              )}
            >
              {h.isBonus
                ? "BONUS"
                : h.win > 0
                  ? formatMultiplier(h.multiplier)
                  : "—"}
            </span>
          ))}
        </div>
      }
      info={
        <div className="space-y-4">
          <p>{game.description}</p>
          <ul className="space-y-1 text-[12px] text-[#C5CCE2]/80">
            <li>• 5 барабанов, 3 ряда, 20 фиксированных линий выплат слева направо</li>
            <li>• Будка WILD (2× или 3×) падает на барабанах 2, 3 и 4. Несколько WILD на одной линии складывают множители!</li>
            <li>• 3 лапки BONUS на барабанах 1, 3 и 5 дают 5× от ставки и запускают сетку 3×3 (от 9 до 27 фриспинов)</li>
            <li>• Во время фриспинов каждый выпавший WILD становится липким (Sticky Wild) до конца бонус-раунда</li>
            <li>• Максимальный выигрыш: {DOG_MAX_WIN_MULTIPLIER}× · RTP {game.rtp}%</li>
          </ul>
          <div className="rounded-xl border border-[#FFA200]/25 bg-black/30 p-3">
            <p className="mb-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#FFA200]">
              Таблица выплат (в долях линейной ставки = Ставка / 20)
            </p>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {DOG_SYMBOL_LIST.filter(
                (s) => s.tier !== "wild" && s.tier !== "bonus",
              ).map((s) => (
                <div
                  key={s.id}
                  className="flex items-center gap-2 rounded-lg bg-white/[0.03] px-2 py-1.5 text-[11.5px]"
                >
                  <DogSymbolArt cell={{ id: s.id }} className="h-7 w-7 shrink-0" />
                  <span className="truncate font-semibold text-white">
                    {s.labelRu}
                  </span>
                  <span className="num ml-auto font-mono text-[10.5px] text-[#D6DDF0]">
                    3:{s.pays[0]} · 4:{s.pays[1]} · 5:{s.pays[2]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      }
      side={
        <>
          <BetPanel
            game={game}
            stake={stake}
            onStake={(v) => setStake(Math.max(game.minBet, v))}
            locked={spinning || auto > 0 || isFreeSpinActive || bonusWheelOpen}
            disabled={(stake > balance && !isFreeSpinActive) || spinning}
            title="Общая ставка (20 линий)"
            footer={
              <>
                <div className="mb-2 grid grid-cols-2 divide-x divide-[#FFA200]/15 border-y border-[#FFA200]/15 py-2">
                  <div className="pr-2.5">
                    <p className="text-[10px] uppercase tracking-wider text-white/40">
                      На линию
                    </p>
                    <p className="num text-[13px] font-bold text-white">
                      {formatCoins(stake / 20)}
                    </p>
                  </div>
                  <div className="pl-2.5">
                    <p className="text-[10px] uppercase tracking-wider text-white/40">
                      Макс. занос
                    </p>
                    <p className="num text-[13px] font-bold text-[#FFA200]">
                      {formatCoins(maxWinCoins, { compact: true })}
                    </p>
                  </div>
                </div>

                {isFreeSpinActive ? (
                  <button
                    type="button"
                    onClick={runSpin}
                    disabled={spinning || bonusWheelOpen}
                    className="tap flex w-full items-center justify-center gap-2 rounded-xl border border-[#34D399]/60 bg-gradient-to-b from-[#10D981] to-[#059669] py-3.5 text-[15px] font-extrabold text-[#03170D] shadow-[0_6px_22px_-6px_rgba(16,217,129,0.75)]"
                  >
                    <Sparkles size={16} />
                    {spinning
                      ? "Фриспин…"
                      : `Фриспин (${freeSpinsLeft}/${freeSpinsTotal})`}
                  </button>
                ) : auto > 0 ? (
                  <button
                    type="button"
                    onClick={stopAuto}
                    className="btn-danger tap w-full py-3.5 text-[15px]"
                  >
                    Остановить авто ({auto})
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={runSpin}
                    disabled={spinning || stake > balance || bonusWheelOpen}
                    className="btn-primary tap w-full py-3.5 text-[15px] sm:py-3"
                  >
                    <RotateCw
                      size={17}
                      className={spinning ? "animate-spin" : ""}
                    />
                    {spinning ? "Вращение…" : `Крутить · ${formatCoins(stake)}`}
                  </button>
                )}

                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {[10, 25, 50].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => startAuto(n)}
                      disabled={
                        (spinning && auto === 0) ||
                        isFreeSpinActive ||
                        bonusWheelOpen
                      }
                      className="tap btn-soft h-9 py-2 text-[12px]"
                    >
                      Авто {n}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={
                    spinning ||
                    isFreeSpinActive ||
                    bonusWheelOpen ||
                    stake * DOG_BUY_BONUS_COST > balance
                  }
                  onClick={buyBonusRound}
                  className="tap mt-2 flex h-11 w-full items-center justify-between rounded-xl border border-[#F43F5E]/45 bg-gradient-to-r from-[#4C0519]/90 via-[#881337]/75 to-[#4C0519]/90 px-3.5 text-[12px] font-extrabold text-white transition-all hover:border-[#FB7185] disabled:opacity-40"
                >
                  <span className="flex items-center gap-1.5">
                    <Crown size={14} className="text-[#FDE047]" />
                    Купить бонус (3×3)
                  </span>
                  <span className="num font-mono text-[#FDE047]">
                    {formatCoins(stake * DOG_BUY_BONUS_COST, { compact: true })} L
                  </span>
                </button>
              </>
            }
          >
            <Field label="Режим кабинета">
              <button
                type="button"
                onClick={() => {
                  setTurbo((t) => !t);
                  sfx.click();
                }}
                className={cn(
                  "tap flex h-10 w-full items-center justify-between rounded-lg border px-3 text-[12px] font-semibold",
                  turbo
                    ? "border-[#FFA200]/55 bg-[#FFA200]/14 text-[#FFD166]"
                    : "border-white/[0.08] bg-white/[0.03] text-white/60",
                )}
              >
                <span className="flex items-center gap-1.5">
                  <Gauge size={14} /> Турбо-спин
                </span>
                <span>{turbo ? "ВКЛ" : "ВЫКЛ"}</span>
              </button>
            </Field>
            <Field
              label="Выплаты символов"
              hint="WILD 2×/3× складываются"
            >
              <div className="max-h-[164px] space-y-1 overflow-y-auto pr-1">
                {DOG_SYMBOL_LIST.filter(
                  (s) => s.tier !== "wild" && s.tier !== "bonus",
                ).map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center gap-2 rounded-md bg-white/[0.03] px-2 py-1 text-[11px]"
                  >
                    <DogSymbolArt
                      cell={{ id: s.id }}
                      className="h-6 w-6 shrink-0"
                    />
                    <span className="truncate text-white/75">{s.labelRu}</span>
                    <span className="num ml-auto font-mono text-white/85">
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
                  "border-t pt-3",
                  lastWin > 0 ? "border-[#FFA200]/35" : "border-white/[0.08]",
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#FFA200]">
                    {lastWin > 0 ? (
                      <Trophy size={12} />
                    ) : (
                      <Sparkles size={12} />
                    )}{" "}
                    Последний спин
                  </span>
                  <span className="num font-mono text-[11px] text-white/50">
                    {evaluation?.totalMultiplier
                      ? formatMultiplier(evaluation.totalMultiplier)
                      : "—"}
                  </span>
                </div>
                <p
                  className={cn(
                    "num mt-1 font-display text-2xl font-extrabold",
                    lastWin > 0 ? "text-[#FDE047]" : "text-white/40",
                  )}
                >
                  {lastWin > 0 ? `+${formatCoins(lastWin)}` : "0"}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      }
    >
      {/* ПОЛНАЯ СЦЕНА THE DOG HOUSE */}
      <div className="relative overflow-hidden rounded-2xl border-2 border-[#7C3F16] shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
        <BackyardBackdrop evening={isFreeSpinActive} />

        {/* РЕЖИМ ЗАСТАВКИ (SPLASH INTRO, КАК НА СКРИНШОТЕ 2) */}
        {showSplash ? (
          <div className="relative z-10 flex flex-col items-center justify-between px-3 pb-4 pt-3 sm:px-6 sm:pb-6 sm:pt-4">
            {/* Собачки на крыше домика + деревянная вывеска */}
            <div className="relative z-20 -mb-2 flex flex-col items-center">
              <RoofPeekingDogs />
              <div className="-mt-3">
                <DogHouseBonePlaque />
              </div>
            </div>

            {/* Деревянный домик-витрина со 3X дверями */}
            <div className="relative w-full max-w-[600px] rounded-2xl border-[4px] border-[#854D1E] bg-gradient-to-b from-[#6B3418] to-[#3B180A] p-2 shadow-[0_20px_40px_rgba(0,0,0,0.65)] sm:p-3">
              {/* Верхний статус-бар фриспинов / заставки */}
              <div className="grid grid-cols-5 gap-1 sm:gap-1.5">
                {SPLASH_PREVIEW_GRID.map((col, r) => (
                  <div
                    key={r}
                    className="grid grid-rows-3 gap-1 rounded-lg bg-[#2C1207]/90 p-1"
                  >
                    {col.map((cell, row) => (
                      <div
                        key={row}
                        className="grid aspect-square place-items-center"
                      >
                        <DogSymbolArt
                          cell={cell}
                          highlighted={cell.id === "wild"}
                          className="h-10 w-10 sm:h-14 sm:w-14"
                        />
                      </div>
                    ))}
                  </div>
                ))}
              </div>

              {/* Справа большая кнопка SPIN / PLAY как на скриншоте 2 */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-black/45 px-3 py-2.5 backdrop-blur-sm">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FACC15]/50 bg-black/75 px-2.5 py-1 font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#FACC15]">
                    <Zap size={11} /> MEDIUM VOLATILITY
                  </span>
                  <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-bold text-white drop-shadow">
                    <input
                      type="checkbox"
                      checked={dontShowAgain}
                      onChange={(e) => setDontShowAgain(e.target.checked)}
                      className="h-4 w-4 rounded border-[#FACC15] accent-[#FACC15]"
                    />
                    <span className="hidden sm:inline">НЕ ПОКАЗЫВАТЬ СНОВА</span>
                    <span className="sm:hidden">СКРЫТЬ</span>
                  </label>
                </div>

                <button
                  type="button"
                  onClick={dismissSplash}
                  aria-label="Начать игру The Dog House"
                  className="tap flex h-12 items-center gap-2 rounded-full border-2 border-white bg-[#0B0D12] px-5 font-display text-[13px] font-black uppercase tracking-wider text-white shadow-[0_0_24px_rgba(255,255,255,0.45)] transition-transform hover:scale-105"
                >
                  <RotateCw size={18} />
                  <span>Играть</span>
                </button>
              </div>
            </div>

            {/* 3 точки слайдера и заголовок WIN UP TO 6,750 X BET */}
            <div className="mt-3 flex flex-col items-center text-center">
              <div className="flex items-center gap-2">
                {SPLASH_SLIDES.map((s, idx) => (
                  <button
                    key={s.title}
                    type="button"
                    aria-label={`Слайд ${idx + 1}`}
                    onClick={() => setSplashSlide(idx)}
                    className={cn(
                      "h-3 w-3 rounded-full border transition-all",
                      splashSlide === idx
                        ? "scale-110 border-white bg-[#FACC15] shadow-[0_0_10px_#FACC15]"
                        : "border-[#FACC15]/70 bg-black/40",
                    )}
                  />
                ))}
              </div>
              <p
                className="mt-2 font-display text-[20px] font-black uppercase tracking-wide text-[#FDE047] sm:text-[26px]"
                style={{
                  textShadow:
                    "0 2px 0 #7C2D12, 0 4px 12px rgba(0,0,0,0.85)",
                }}
              >
                {SPLASH_SLIDES[splashSlide].title}
              </p>
              <p className="mt-0.5 max-w-md rounded-full bg-black/55 px-3 py-0.5 text-[11px] font-semibold text-white">
                {SPLASH_SLIDES[splashSlide].subtitle}
              </p>
            </div>
          </div>
        ) : (
          /* АКТИВНЫЙ ИГРОВОЙ ЭКРАН (КАК НА СКРИНШОТАХ 3 И 4) */
          <div className="relative z-10 flex flex-col">
            {/* Верхняя крыша домика + косточка THE DOG HOUSE */}
            <div className="relative flex flex-col items-center px-2 pt-1.5 sm:px-4 sm:pt-2.5">
              {isFreeSpinActive && (
                <div className="mb-1 flex flex-wrap items-center justify-center gap-2 rounded-full border border-[#FDE047]/65 bg-[#451A03]/90 px-3.5 py-1 text-[11px] font-extrabold text-[#FDE047] shadow-lg">
                  <Sparkles size={13} />
                  <span>
                    ФРИСПИНЫ: {freeSpinsLeft} / {freeSpinsTotal}
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-[#34D399]">
                    <Lock size={11} /> Sticky Wilds:{" "}
                    {Object.keys(stickyWilds).length}
                  </span>
                  <span>·</span>
                  <span className="num text-white">
                    +{formatCoins(freeSpinsWin)} L
                  </span>
                </div>
              )}
              <div className="relative z-20 -mb-3">
                <DogHouseBonePlaque compact />
              </div>
            </div>

            {/* ОСНОВНОЙ ДЕРЕВЯННЫЙ КОРПУС 5×3 БАРАБАНОВ */}
            <div className="relative mx-1.5 rounded-2xl border-[4px] border-[#9A5B25] bg-gradient-to-b from-[#6F3618] via-[#4D220D] to-[#3A1708] p-1.5 shadow-[inset_0_2px_0_rgba(255,220,170,0.28),0_16px_38px_rgba(0,0,0,0.75)] sm:mx-4 sm:border-[6px] sm:p-2.5">
              {/* Золотые заклёпки по углам деревянной рамы */}
              <span className="pointer-events-none absolute left-1.5 top-1.5 h-2 w-2 rounded-full bg-[#FDE047] shadow" />
              <span className="pointer-events-none absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#FDE047] shadow" />
              <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-2 w-2 rounded-full bg-[#FDE047] shadow" />
              <span className="pointer-events-none absolute bottom-1.5 right-1.5 h-2 w-2 rounded-full bg-[#FDE047] shadow" />

              {/* Декоративный плющ по бокам */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-2 bottom-4 top-8 w-3 rounded-full bg-gradient-to-b from-[#22C55E] via-[#16A34A] to-[#15803D] opacity-75 blur-[0.5px]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-2 bottom-4 top-8 w-3 rounded-full bg-gradient-to-b from-[#22C55E] via-[#16A34A] to-[#15803D] opacity-75 blur-[0.5px]"
              />

              {/* Отсек 5 барабанов + плавающая кнопка Spin справа (как на скриншотах 3-4) */}
              <div className="relative">
                <div className="grid grid-cols-5 gap-1 sm:gap-2">
                  {grid.map((column, r) => (
                    <DogHouseReel
                      key={r}
                      column={column}
                      reelIndex={r}
                      spinning={spinning && !stoppedReels[r]}
                      landSeq={reelLandSeq[r] ?? 0}
                      winCells={winCells}
                      stickyWilds={stickyWilds}
                      anticipation={
                        r === 4 &&
                        !isFreeSpinActive &&
                        stoppedReels[0] &&
                        stoppedReels[2] &&
                        grid[0].some((c) => c.id === "bonus") &&
                        grid[2].some((c) => c.id === "bonus")
                      }
                      isFreeSpin={isFreeSpinActive}
                    />
                  ))}
                </div>

                {/* SVG-линии выплат */}
                {!spinning && evaluation && evaluation.lineWins.length > 0 && (
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 z-10 h-full w-full"
                    aria-hidden="true"
                  >
                    {evaluation.lineWins.map((lw) => {
                      const rows = DOG_PAYLINES[lw.lineIndex];
                      const color =
                        PAYLINE_COLORS[lw.lineIndex % PAYLINE_COLORS.length];
                      const d = rows
                        .map(
                          (row, i) =>
                            `${i === 0 ? "M" : "L"}${((i + 0.5) / 5) * 100} ${((row + 0.5) / 3) * 100}`,
                        )
                        .join(" ");
                      return (
                        <g key={lw.lineIndex}>
                          <path
                            d={d}
                            fill="none"
                            stroke={color}
                            strokeWidth="2.4"
                            strokeLinecap="round"
                            opacity="0.7"
                          />
                          <path
                            d={d}
                            fill="none"
                            stroke="#FFFFFF"
                            strokeWidth="0.8"
                            strokeLinecap="round"
                            opacity="0.95"
                          />
                        </g>
                      );
                    })}
                  </svg>
                )}

                {/* Плавающая круглая кнопка Spin на правой стороне экрана (как на скриншотах 3-4) */}
                <button
                  type="button"
                  onClick={runSpin}
                  disabled={
                    spinning ||
                    bonusWheelOpen ||
                    (!isFreeSpinActive && stake > balance)
                  }
                  aria-label="Быстрый спин на экране"
                  className="tap absolute right-1.5 top-1/2 z-20 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full border-2 border-white/90 bg-black/75 text-white shadow-[0_6px_22px_rgba(0,0,0,0.85)] backdrop-blur-sm transition-transform hover:scale-105 disabled:opacity-45 sm:right-2.5 sm:h-14 sm:w-14"
                >
                  <RotateCw
                    size={22}
                    className={spinning ? "animate-spin text-[#FACC15]" : ""}
                  />
                </button>

                {/* Оверлей крупного выигрыша */}
                <AnimatePresence>
                  {!spinning &&
                    evaluation &&
                    evaluation.totalMultiplier >= 10 && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 1.05 }}
                        className="pointer-events-none absolute inset-0 z-30 grid place-items-center bg-black/35"
                      >
                        <div className="rounded-2xl border-2 border-[#FDE047] bg-gradient-to-b from-[#451A03]/95 to-[#1F0A02]/95 px-6 py-3.5 text-center shadow-[0_0_60px_rgba(250,204,21,0.75)]">
                          <p className="font-mono text-[10.5px] font-black uppercase tracking-[0.22em] text-[#FDE047]">
                            {evaluation.totalMultiplier >= 50
                              ? "SENSATIONAL WIN!"
                              : evaluation.totalMultiplier >= 25
                                ? "MEGA WIN!"
                                : "BIG WIN!"}
                          </p>
                          <p className="num mt-0.5 font-display text-[30px] font-black leading-none text-white sm:text-[38px]">
                            +{formatCoins(evaluation.totalPayout)} L
                          </p>
                          <p className="num mt-1 font-mono text-[11px] font-bold text-[#FACC15]">
                            {formatMultiplier(evaluation.totalMultiplier)} от ставки
                          </p>
                        </div>
                      </motion.div>
                    )}
                </AnimatePresence>

                {/* Модалка 3x3 Колеса Бонусных Фриспинов */}
                <AnimatePresence>
                  {bonusWheelOpen && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 z-40 grid place-items-center bg-black/75 p-3 backdrop-blur-sm"
                    >
                      <div className="w-full max-w-[300px] rounded-2xl border-2 border-[#FDE047] bg-gradient-to-b from-[#5B250C] to-[#2C1004] p-4 text-center shadow-[0_0_50px_rgba(250,204,21,0.6)]">
                        <p className="font-mono text-[10.5px] font-black uppercase tracking-[0.2em] text-[#FDE047]">
                          РОЗЫГРЫШ ФРИСПИНОВ
                        </p>
                        <div className="mt-3 grid grid-cols-3 gap-2">
                          {bonusWheelCells.map((val, idx) => {
                            const revealed = idx < bonusWheelRevealed;
                            return (
                              <div
                                key={idx}
                                className={cn(
                                  "grid h-14 place-items-center rounded-xl border-2 font-display text-xl font-black transition-all",
                                  revealed
                                    ? "scale-100 border-[#FDE047] bg-[#F59E0B] text-[#2C1004] shadow-[0_0_16px_rgba(250,204,21,0.6)]"
                                    : "border-[#9A5B25] bg-[#1F0A02]/80 text-[#FDE047]/40",
                                )}
                              >
                                {revealed ? `+${val}` : "?"}
                              </div>
                            );
                          })}
                        </div>
                        <p className="mt-3 font-display text-base font-black text-white">
                          Всего:{" "}
                          <span className="text-[#FDE047]">
                            {bonusWheelCells
                              .slice(0, bonusWheelRevealed)
                              .reduce((a, b) => a + b, 0)}{" "}
                            спинов
                          </span>
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* НИЖНИЙ ТРАВЯНОЙ HUD КАК НА СКРИНШОТАХ 3 И 4 */}
            <div className="mt-1.5 flex items-center justify-between gap-2 bg-gradient-to-t from-[#14330C] via-[#1E4D12]/90 to-transparent px-2.5 py-2 sm:px-4">
              {/* Левый блок: (i) + CREDIT / BET */}
              <div className="flex items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={() => {
                    sfx.click();
                    setPaytableOpen(true);
                  }}
                  aria-label="Таблица выплат и линии"
                  className="tap grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/25 bg-black/55 text-white hover:border-[#FACC15]"
                >
                  <Info size={16} />
                </button>
                <div className="leading-tight">
                  <p className="num font-mono text-[10.5px] font-bold text-white sm:text-[12px]">
                    <span className="text-[#FACC15]">CREDIT</span>{" "}
                    {formatCoins(balance)} L
                  </p>
                  <p className="num font-mono text-[10.5px] font-bold text-white sm:text-[12px]">
                    <span className="text-[#FACC15]">BET</span>{" "}
                    {formatCoins(stake)} L
                  </p>
                </div>
              </div>

              {/* Центр: PLACE YOUR BETS! или WIN + LINE PAYS с мини-иконкой */}
              <div className="min-w-0 flex-1 text-center">
                {evaluation && evaluation.totalPayout > 0 ? (
                  <div className="flex flex-col items-center">
                    <p className="num font-display text-[13px] font-black leading-none text-[#FDE047] sm:text-[16px]">
                      WIN {formatCoins(evaluation.totalPayout)} L
                    </p>
                    {activeLineWin && (
                      <div className="mt-0.5 flex items-center justify-center gap-1 text-[10px] font-bold text-white sm:text-[11px]">
                        <span className="inline-flex items-center gap-0.5">
                          {Array.from({ length: Math.min(3, activeLineWin.count) }).map(
                            (_, i) => (
                              <DogSymbolArt
                                key={i}
                                cell={{ id: activeLineWin.symbolId }}
                                className="h-3.5 w-3.5"
                              />
                            ),
                          )}
                        </span>
                        <span className="truncate">
                          LINE {activeLineWin.lineIndex + 1} PAYS{" "}
                          {formatCoins(activeLineWin.payout)}
                          {activeLineWin.wildMultiplier > 1 &&
                            ` (${activeLineWin.wildMultiplier}× WILD)`}
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="truncate font-display text-[12px] font-black uppercase tracking-wide text-white drop-shadow sm:text-[14px]">
                    {spinning
                      ? "GOOD LUCK!"
                      : isFreeSpinActive
                        ? `FREE SPINS (${freeSpinsLeft})`
                        : "PLACE YOUR BETS!"}
                  </p>
                )}
              </div>

              {/* Правый блок: Настройка ставки + заставка */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    sfx.click();
                    setBetSheetOpen(true);
                  }}
                  aria-label="Настроить ставку"
                  className="tap grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/25 bg-black/55 text-white hover:border-[#FACC15]"
                >
                  <Coins size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sfx.click();
                    setShowSplash(true);
                  }}
                  aria-label="Показать заставку"
                  title="Заставка игры"
                  className="tap grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/25 bg-black/55 text-white hover:border-[#FACC15]"
                >
                  <SlidersHorizontal size={15} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Модалка таблицы выплат и 20 линий */}
      <Modal
        open={paytableOpen}
        onClose={() => setPaytableOpen(false)}
        title="The Dog House · Выплаты"
        subtitle="20 фиксированных линий · множители Wild 2× и 3×"
        maxWidth="max-w-xl"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-[#FACC15]/35 bg-[#3B180A]/60 p-3">
              <div className="flex items-center gap-2.5">
                <DogSymbolArt
                  cell={{ id: "wild", multiplier: 3 }}
                  className="h-12 w-12 shrink-0"
                />
                <div>
                  <p className="font-display text-[13px] font-bold text-[#FDE047]">
                    WILD 2× / 3×
                  </p>
                  <p className="text-[11px] text-[#D6DDF0]">
                    На барабанах 2, 3, 4. Складывает множители в линии и прилипает во фриспинах.
                  </p>
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-[#F43F5E]/35 bg-[#3B0A18]/60 p-3">
              <div className="flex items-center gap-2.5">
                <DogSymbolArt
                  cell={{ id: "bonus" }}
                  className="h-12 w-12 shrink-0"
                />
                <div>
                  <p className="font-display text-[13px] font-bold text-[#FDA4AF]">
                    BONUS Лапка
                  </p>
                  <p className="text-[11px] text-[#D6DDF0]">
                    На барабанах 1, 3, 5. 3 лапки платят 5× и дают 9–27 фриспинов!
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-1.5 sm:grid-cols-2">
            {DOG_SYMBOL_LIST.filter(
              (s) => s.tier !== "wild" && s.tier !== "bonus",
            ).map((s) => (
              <div
                key={s.id}
                className="flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-[#151824] px-2.5 py-2 text-[12px]"
              >
                <DogSymbolArt cell={{ id: s.id }} className="h-8 w-8 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-white">{s.labelRu}</p>
                  <p className="num font-mono text-[10.5px] text-[#FFA200]">
                    3:{formatCoins(s.pays[0] * (stake / 20))} · 4:
                    {formatCoins(s.pays[1] * (stake / 20))} · 5:
                    {formatCoins(s.pays[2] * (stake / 20))}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Modal>

      {/* Модалка быстрой настройки ставки */}
      <Modal
        open={betSheetOpen}
        onClose={() => setBetSheetOpen(false)}
        title="Настройка ставки"
        subtitle={`Текущая ставка: ${formatCoins(stake)} L (20 линий)`}
      >
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {[20, 100, 200, 500, 1000, 5000].map((v) => (
              <button
                key={v}
                type="button"
                disabled={spinning || isFreeSpinActive}
                onClick={() => {
                  sfx.chip();
                  setStake(v);
                }}
                className={cn(
                  "tap h-11 rounded-xl border font-mono text-[13px] font-bold transition-colors",
                  stake === v
                    ? "border-[#FFA200] bg-[#FFA200] text-[#140D02]"
                    : "border-white/12 bg-[#232738] text-white",
                )}
              >
                {formatCoins(v)}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setBetSheetOpen(false)}
            className="btn-primary tap w-full py-3"
          >
            Готово
          </button>
        </div>
      </Modal>
    </GameShell>
  );
}

import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  ChevronRight,
  Crown,
  Dices,
  Flame,
  Gift,
  Play,
  Sparkles,
  Target,
  Trophy,
} from "lucide-react";
import { GAMES } from "@/data/games";
import { useStore } from "@/store/store";
import { cn, formatCoins, formatMultiplier } from "@/lib/format";
import { pick } from "@/lib/rng";
import { sfx } from "@/lib/sound";
import type { GameMeta } from "@/types";

const QUESTS_STORAGE_KEY = "lumen.arena.quests.v1";
const CHEST_STORAGE_KEY = "lumen.arena.chest.v1";

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

interface QuestStorage {
  date: string;
  claimed: string[];
}

interface ChestStorage {
  date: string;
  pickedIndex: number;
  reward: number;
}

function readQuestStorage(): QuestStorage {
  try {
    const raw = localStorage.getItem(QUESTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as QuestStorage;
      if (parsed.date === todayIso() && Array.isArray(parsed.claimed)) {
        return parsed;
      }
    }
  } catch {
    /* ignore */
  }
  return { date: todayIso(), claimed: [] };
}

function readChestStorage(): ChestStorage | null {
  try {
    const raw = localStorage.getItem(CHEST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ChestStorage;
      if (parsed.date === todayIso()) return parsed;
    }
  } catch {
    /* ignore */
  }
  return null;
}

/** Бегущая лента заносов казино */
export function ArenaLiveTicker({
  items,
}: {
  items: {
    id: number;
    player: string;
    game: GameMeta;
    multiplier: number;
    payout: number;
  }[];
}) {
  if (items.length === 0) return null;
  const doubled = [...items, ...items];
  return (
    <div className="relative overflow-hidden rounded-xl border border-white/[0.08] bg-[#181B27] py-2">
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-[#181B27] to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-[#181B27] to-transparent" />
      <div className="flex w-max animate-marquee items-center gap-2.5 px-3 hover:[animation-play-state:paused]">
        {doubled.map((item, idx) => (
          <Link
            key={`${item.id}-${idx}`}
            to={`/game/${item.game.id}`}
            onClick={() => sfx.click()}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-white/[0.08] bg-[#212536] px-2.5 py-1.5 text-[12px] transition-colors hover:border-[#FFA200]/55 hover:bg-[#292E42]"
          >
            <Flame size={12} className="text-[#FFA200]" />
            <span className="font-bold text-white">{item.game.name}</span>
            <span className="text-[#8F96B2]">{item.player}</span>
            <span
              className={cn(
                "num rounded px-1.5 py-0.5 font-mono text-[10.5px] font-extrabold",
                item.multiplier >= 5
                  ? "bg-[#FFA200]/20 text-[#FFA200]"
                  : "bg-[#10D981]/15 text-[#10D981]",
              )}
            >
              {formatMultiplier(item.multiplier)}
            </span>
            <span className="num font-mono text-[11px] font-bold text-[#10D981]">
              +{formatCoins(item.payout, { compact: true })}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

/** Рулетка случайного выбора игры казино */
export function LuckyGamePicker({ compact = false }: { compact?: boolean }) {
  const navigate = useNavigate();
  const [spinning, setSpinning] = useState(false);
  const [candidate, setCandidate] = useState<GameMeta>(GAMES[0]);
  const [pickedReady, setPickedReady] = useState(false);

  const spin = () => {
    if (spinning) return;
    sfx.chip();
    setSpinning(true);
    setPickedReady(false);
    let step = 0;
    const totalSteps = 12;
    const interval = window.setInterval(() => {
      step += 1;
      setCandidate(pick(GAMES));
      sfx.click();
      if (step >= totalSteps) {
        window.clearInterval(interval);
        const finalGame = pick(GAMES);
        setCandidate(finalGame);
        setSpinning(false);
        setPickedReady(true);
        sfx.coin();
      }
    }, 65);
  };

  return (
    <div
      className={cn(
        "surface-gold relative overflow-hidden p-4 sm:p-5",
        compact && "p-3.5",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#FFA200]">
            <Dices size={13} /> Колесо фортуны казино
          </p>
          <h3 className="mt-1 font-display text-[17px] font-extrabold text-white">
            {spinning
              ? `Крутим: ${candidate.name}…`
              : pickedReady
                ? `Выпало: ${candidate.name} (${candidate.nameRu})`
                : "Во что сыграть прямо сейчас?"}
          </h3>
          <p className="mt-0.5 text-[12px] text-[#8F96B2]">
            {pickedReady
              ? `${candidate.tagline} · RTP ${candidate.rtp}%`
              : "Подберём случайный автомат или настольную игру из 15 режимов"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={spinning}
            onClick={spin}
            className="btn-primary tap h-10 whitespace-nowrap px-4 text-[12.5px]"
          >
            <Dices size={15} className={spinning ? "animate-spin" : ""} />
            {spinning ? "Крутим…" : pickedReady ? "Ещё раз" : "Мне повезёт"}
          </button>
          {pickedReady && (
            <button
              type="button"
              onClick={() => {
                sfx.click();
                navigate(`/game/${candidate.id}`);
              }}
              className="btn-emerald tap h-10 whitespace-nowrap px-4 text-[12.5px]"
            >
              <Play size={14} fill="currentColor" /> Старт
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Ежедневные задания казино с выплатами виртуальных монет (сброс каждый день) */
export function DailyArenaQuests() {
  const stats = useStore((s) => s.stats);
  const deposit = useStore((s) => s.deposit);
  const [claimed, setClaimed] = useState<string[]>(() => readQuestStorage().claimed);

  const dayKey = todayIso();
  const todayStats = stats.daily[dayKey];
  const todayPlays = todayStats?.plays ?? 0;
  const todayWins = todayStats?.wins ?? 0;
  const todayDistinctGames = todayStats?.games?.length ?? 0;

  useEffect(() => {
    if (stats.gamesPlayed === 0) {
      setClaimed(readQuestStorage().claimed);
    }
  }, [stats.gamesPlayed]);

  const quests = useMemo(
    () => [
      {
        id: "q-play-3",
        title: "Разогрев за столом",
        desc: "Сыграй 3 раунда сегодня",
        progress: Math.min(3, todayPlays),
        goal: 3,
        reward: 500,
      },
      {
        id: "q-win-2",
        title: "Двойной занос",
        desc: "Выиграй 2 ставки сегодня",
        progress: Math.min(2, todayWins),
        goal: 2,
        reward: 1000,
      },
      {
        id: "q-explore-3",
        title: "Знаток зала",
        desc: "Попробуй 3 разных игры сегодня",
        progress: Math.min(3, todayDistinctGames),
        goal: 3,
        reward: 1500,
      },
    ],
    [todayPlays, todayWins, todayDistinctGames],
  );

  const claimQuest = (id: string, title: string, reward: number) => {
    if (claimed.includes(id)) return;
    const next = [...claimed, id];
    setClaimed(next);
    try {
      localStorage.setItem(
        QUESTS_STORAGE_KEY,
        JSON.stringify({ date: todayIso(), claimed: next }),
      );
    } catch {
      /* ignore */
    }
    deposit(reward, `Задание казино: ${title}`);
    sfx.jackpot();
  };

  return (
    <section className="surface p-5">
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
        <div>
          <p className="flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#FFA200]">
            <Target size={13} /> Акции дня
          </p>
          <h3 className="mt-0.5 font-display text-[17px] font-extrabold text-white">
            Задания казино
          </h3>
        </div>
        <span className="rounded-lg bg-[#FFA200]/15 px-2.5 py-1 font-mono text-[11px] font-bold text-[#FFA200]">
          {claimed.length} / {quests.length}
        </span>
      </div>

      <div className="mt-3.5 space-y-2.5">
        {quests.map((q) => {
          const done = q.progress >= q.goal;
          const isClaimed = claimed.includes(q.id);
          const pct = Math.round((q.progress / q.goal) * 100);
          return (
            <div
              key={q.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#212536] px-3.5 py-3"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate font-display text-[13.5px] font-bold text-white">
                    {q.title}
                  </p>
                  <span className="num font-mono text-[10.5px] font-bold text-[#8F96B2]">
                    {q.progress}/{q.goal}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[11.5px] text-[#8F96B2]">
                  {q.desc}
                </p>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className="h-full rounded-full bg-[#FFA200] transition-all duration-300"
                    style={{ width: `${Math.max(5, pct)}%` }}
                  />
                </div>
              </div>

              {isClaimed ? (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#10D981]/30 bg-[#10D981]/12 px-3 py-2 font-mono text-[11px] font-bold text-[#10D981]">
                  <CheckCircle2 size={14} /> Взято
                </span>
              ) : (
                <button
                  type="button"
                  disabled={!done}
                  onClick={() => claimQuest(q.id, q.title, q.reward)}
                  className={cn(
                    "tap shrink-0 whitespace-nowrap rounded-xl px-3 py-2 font-mono text-[11.5px] font-extrabold",
                    done
                      ? "btn-primary h-9"
                      : "border border-white/10 bg-[#181B27] text-[#8F96B2]/75",
                  )}
                >
                  +{formatCoins(q.reward)} L
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** Мини-розыгрыш «Сундук Лисы» (выбор 1 из 3 сейфов дня) */
export function FoxMysteryChest() {
  const deposit = useStore((s) => s.deposit);
  const [opened, setOpened] = useState<ChestStorage | null>(() => readChestStorage());

  const rewards = [350, 750, 1500];

  const pickChest = (index: number) => {
    if (opened) return;
    const reward = pick(rewards);
    const next: ChestStorage = { date: todayIso(), pickedIndex: index, reward };
    setOpened(next);
    try {
      localStorage.setItem(CHEST_STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    deposit(reward, "Сундук Лисы · бонус казино");
    sfx.jackpot();
  };

  return (
    <section className="surface-gold p-5">
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
        <div>
          <p className="flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#FFA200]">
            <Sparkles size={13} /> Розыгрыш талисмана
          </p>
          <h3 className="mt-0.5 font-display text-[17px] font-extrabold text-white">
            Сундук Лисы
          </h3>
        </div>
        <span className="rounded-lg bg-[#FFA200]/15 px-2.5 py-1 font-mono text-[11px] font-bold text-[#FFA200]">
          {opened ? `+${formatCoins(opened.reward)} L` : "Готов сегодня"}
        </span>
      </div>

      <p className="mt-3 text-[12.5px] text-[#C5CCE2]">
        {opened
          ? `Вы открыли сейф №${opened.pickedIndex + 1} и забрали ${formatCoins(opened.reward)} виртуальных монет!`
          : "Выберите один из трёх сейфов талисмана — внутри до 1 500 монет."}
      </p>

      <div className="mt-4 grid grid-cols-3 gap-2.5">
        {[0, 1, 2].map((i) => {
          const isPicked = opened?.pickedIndex === i;
          return (
            <button
              key={i}
              type="button"
              disabled={Boolean(opened)}
              onClick={() => pickChest(i)}
              className={cn(
                "tap flex flex-col items-center justify-center gap-1.5 rounded-2xl border py-4 transition-all",
                isPicked
                  ? "border-[#FFA200] bg-gradient-to-b from-[#FFA200]/25 to-[#FFA200]/10 text-white shadow-[0_0_24px_-6px_rgba(255,162,0,0.6)]"
                  : opened
                    ? "border-white/[0.06] bg-[#161925] text-[#8F96B2]/45"
                    : "border-white/12 bg-[#212536] text-white hover:-translate-y-0.5 hover:border-[#FFA200] hover:bg-[#282D42]",
              )}
            >
              <Gift
                size={22}
                className={
                  isPicked
                    ? "text-[#FFA200]"
                    : opened
                      ? "text-[#8F96B2]/40"
                      : "text-[#FFA200]"
                }
              />
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider">
                {isPicked ? `+${formatCoins(opened!.reward)}` : `Сейф #${i + 1}`}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/** Прогрессивный джекпот зала */
export function HallJackpotBar({ compact = false }: { compact?: boolean }) {
  const hallJackpot = useStore((s) => s.hallJackpot ?? 148_500);

  return (
    <Link
      to="/tournaments"
      onClick={() => sfx.click()}
      className={cn(
        "tap group relative flex items-center justify-between gap-3 overflow-hidden rounded-2xl border border-[#FFA200]/35 bg-gradient-to-r from-[#231E20] via-[#1C1F2E] to-[#171A26] transition-colors hover:border-[#FFA200]/60",
        compact ? "p-3.5" : "p-5",
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-[#FFA200]/40 bg-[#FFA200]/16 text-[#FFA200]">
          <Crown size={20} />
        </span>
        <div className="min-w-0">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#FFA200]">
            Джекпот зала · Турнир 15M L
          </p>
          <p className="num mt-0.5 truncate font-display text-xl font-black text-white sm:text-2xl">
            {formatCoins(hallJackpot)} <span className="text-[#FFA200]">L</span>
          </p>
        </div>
      </div>

      <span className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#FFA200]/35 bg-[#FFA200]/15 px-3 py-2 font-mono text-[11px] font-extrabold text-[#FFC65C] group-hover:bg-[#FFA200] group-hover:text-[#140D02]">
        <Trophy size={13} /> Гонка <ChevronRight size={13} />
      </span>
    </Link>
  );
}

/** Компактный превью-блок заданий и сундука дня (полный экран — в /bonuses) */
export function DailyQuestsPreviewCard() {
  const stats = useStore((s) => s.stats);
  const dayKey = todayIso();
  const todayStats = stats.daily[dayKey];
  const plays = todayStats?.plays ?? 0;
  const wins = todayStats?.wins ?? 0;
  const claimedCount = readQuestStorage().claimed.length;
  const chestOpened = Boolean(readChestStorage());

  return (
    <Link
      to="/bonuses"
      onClick={() => sfx.click()}
      className="surface tap flex items-center justify-between gap-3 p-4 transition-colors hover:border-[#FFA200]/45 sm:p-5"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-[#10D981]/35 bg-[#10D981]/12 text-[#10D981]">
          <Target size={19} />
        </span>
        <div className="min-w-0">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#10D981]">
            Задания и Сундук Лисы
          </p>
          <p className="mt-0.5 truncate font-display text-[15px] font-extrabold text-white">
            Сегодня: {plays} игр · {wins} побед
          </p>
          <p className="truncate font-mono text-[11px] text-[#8F96B2]">
            Квестов {claimedCount}/3 · Сундук {chestOpened ? "открыт" : "готов"}
          </p>
        </div>
      </div>
      <span className="btn-gold h-9 shrink-0 px-3 text-[11.5px]">
        Бонусы <ChevronRight size={13} />
      </span>
    </Link>
  );
}

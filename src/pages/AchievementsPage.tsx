import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Trophy,
  Lock,
  Check,
  TrendingUp,
  Rocket,
  Flame,
  Waves,
  Crown,
  Medal,
  Wallet,
  Gem,
  Sparkles,
  Zap,
  Star,
  BarChart3,
  LineChart,
  ShieldCheck,
  BadgeCheck,
  Compass,
  LayoutGrid,
  CalendarCheck,
  CalendarHeart,
} from "lucide-react";
import {
  ACHIEVEMENTS,
  TIER_STYLE,
  levelFromXp,
  totalXpForLevel,
} from "@/data/achievements";
import { useStore } from "@/store/store";
import { GAMES } from "@/data/games";
import { cn, formatCoins, formatDate } from "@/lib/format";
import { Segmented } from "@/components/ui";
import type { AchievementDef } from "@/types";

const ICONS: Record<string, typeof Trophy> = {
  Rocket,
  Flame,
  Waves,
  Crown,
  Trophy,
  Medal,
  Wallet,
  Gem,
  Sparkles,
  Zap,
  Star,
  BarChart3,
  LineChart,
  TrendingUp,
  ShieldCheck,
  BadgeCheck,
  Compass,
  LayoutGrid,
  CalendarCheck,
  CalendarHeart,
};

export function AchievementsPage() {
  const achievements = useStore((s) => s.achievements);
  const stats = useStore((s) => s.stats);
  const xp = useStore((s) => s.xp);
  const daily = useStore((s) => s.daily);
  const transactions = useStore((s) => s.transactions);
  const [filter, setFilter] = useState<"all" | "unlocked" | "locked">("all");

  const level = levelFromXp(xp);
  const unlockedCount = Object.keys(achievements).length;

  const metrics: Record<AchievementDef["metric"], number> = useMemo(
    () => ({
      gamesPlayed: stats.gamesPlayed,
      wins: stats.wins,
      deposits: transactions.filter((t) => t.type === "deposit").length,
      biggestWin: stats.biggestWin,
      totalWagered: stats.totalWagered,
      level: level.level,
      distinctGames: Object.keys(stats.perGame).length,
      dailyStreak: daily.streak,
      allGames: GAMES.filter((g) => (stats.perGame[g.id]?.plays ?? 0) > 0)
        .length,
    }),
    [stats, transactions, level.level, daily.streak],
  );

  const list = useMemo(() => {
    let l = ACHIEVEMENTS;
    if (filter === "unlocked") l = l.filter((a) => achievements[a.id]);
    if (filter === "locked") l = l.filter((a) => !achievements[a.id]);
    return [...l].sort((a, b) => {
      const ua = achievements[a.id] ? 0 : 1;
      const ub = achievements[b.id] ? 0 : 1;
      return ua - ub;
    });
  }, [filter, achievements]);

  const totalRewards = ACHIEVEMENTS.reduce((a, x) => a + x.reward, 0);
  const earnedRewards = ACHIEVEMENTS.filter((a) => achievements[a.id]).reduce(
    (a, x) => a + x.reward,
    0,
  );

  return (
    <div className="mx-auto max-w-[1500px] px-3 pb-10 sm:px-5">
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight text-text-1 sm:text-3xl">
            <Trophy size={22} className="text-money" /> Достижения
          </h1>
          <p className="mt-1 text-body-sm text-text-3">
            Открыто {unlockedCount} из {ACHIEVEMENTS.length} · награды{" "}
            {formatCoins(earnedRewards)} / {formatCoins(totalRewards)}
          </p>
        </div>
        <Segmented
          options={[
            { value: "all", label: "Все" },
            { value: "unlocked", label: `Открыто ${unlockedCount}` },
            {
              value: "locked",
              label: `Закрыто ${ACHIEVEMENTS.length - unlockedCount}`,
            },
          ]}
          value={filter}
          onChange={(v) => setFilter(v)}
        />
      </div>

      {/* LEVEL CARD */}
      <div className="relative mt-4 overflow-hidden rounded-2xl border border-line-strong bg-gradient-to-br from-brand/[0.12] via-surface/80 to-surface/80 p-5">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand/20 blur-[80px]" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative grid h-16 w-16 place-items-center rounded-2xl border border-brand/30 bg-brand/10">
              <span className="font-display text-2xl font-extrabold text-brand">
                {level.level}
              </span>
              <span className="absolute -bottom-1 rounded-full border border-brand/40 bg-surface px-1.5 py-0.5 text-body font-bold uppercase tracking-wider text-brand">
                уровень
              </span>
            </div>
            <div>
              <p className="font-display text-body font-bold text-text-1">
                Прогресс уровня
              </p>
              <p className="num text-body-sm text-text-3">
                {formatCoins(xp)} XP · до {level.level + 1} уровня{" "}
                {formatCoins(
                  Math.max(0, totalXpForLevel(level.level + 1) - xp),
                )}{" "}
                XP
              </p>
            </div>
          </div>
          <div className="w-full max-w-xs">
            <div className="mb-1 flex justify-between text-caption text-text-3">
              <span>{level.current}</span>
              <span>{level.needed}</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-overlay">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.max(2, level.progress * 100)}%` }}
                transition={{ duration: 0.9, ease: "easeOut" }}
                className="h-full rounded-full bg-orchid-grad"
                style={{ boxShadow: "0 0 18px rgba(167,139,250,0.6)" }}
              />
            </div>
            <p className="mt-1 text-caption text-text-3">
              XP начисляется за каждую ставку и победу
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {list.map((a, i) => {
          const unlockedAt = achievements[a.id];
          const isUnlocked = Boolean(unlockedAt);
          const tier = TIER_STYLE[a.tier];
          const Icon = ICONS[a.icon] ?? Trophy;
          const current = metrics[a.metric] ?? 0;
          const progress = Math.min(1, current / a.goal);
          return (
            <motion.div
              key={a.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.02, 0.3) }}
              className={cn(
                "relative overflow-hidden rounded-2xl border p-4 transition-all",
                isUnlocked
                  ? "border-line-strong bg-gradient-to-br"
                  : "border-line-strong bg-surface/50",
                isUnlocked && tier.bg,
              )}
            >
              {isUnlocked && (
                <div
                  className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full opacity-25 blur-2xl"
                  style={{ background: tier.color }}
                />
              )}
              <div className="relative flex items-start gap-3">
                <span
                  className={cn(
                    "grid h-11 w-11 shrink-0 place-items-center rounded-xl border",
                    isUnlocked
                      ? "border-transparent"
                      : "border-line-strong bg-overlay",
                  )}
                  style={
                    isUnlocked
                      ? { background: `${tier.color}22`, color: tier.color }
                      : { color: "rgba(255,255,255,0.2)" }
                  }
                >
                  {isUnlocked ? <Icon size={19} /> : <Lock size={16} />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p
                      className={cn(
                        "truncate font-display text-body font-bold",
                        isUnlocked ? "text-text-1" : "text-text-2",
                      )}
                    >
                      {a.title}
                    </p>
                    <span
                      className="shrink-0 rounded px-1.5 py-0.5 text-body font-bold uppercase tracking-wider"
                      style={{
                        background: `${tier.color}1f`,
                        color: tier.color,
                      }}
                    >
                      {tier.label}
                    </span>
                  </div>
                  <p className="mt-0.5 text-caption leading-snug text-text-3">
                    {a.description}
                  </p>
                </div>
              </div>

              <div className="relative mt-3">
                <div className="mb-1 flex items-center justify-between text-caption">
                  <span className="text-text-3">
                    {isUnlocked
                      ? "Получено"
                      : `${formatCoins(Math.min(current, a.goal), { compact: true })} / ${formatCoins(a.goal, { compact: true })}`}
                  </span>
                  <span
                    className="num font-semibold"
                    style={{
                      color: isUnlocked ? tier.color : "rgba(255,255,255,0.3)",
                    }}
                  >
                    {isUnlocked
                      ? formatDate(unlockedAt, { short: true })
                      : `${Math.round(progress * 100)}%`}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-overlay">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.max(2, progress * 100)}%`,
                      background: isUnlocked
                        ? tier.color
                        : "rgba(255,255,255,0.2)",
                    }}
                  />
                </div>
              </div>

              <div className="relative mt-3 flex items-center gap-2 border-t border-line-strong pt-2.5">
                <span className="flex items-center gap-1 text-caption font-semibold text-money/80">
                  <Gem size={11} /> {formatCoins(a.reward)}
                </span>
                <span className="flex items-center gap-1 text-caption font-semibold text-brand/70">
                  <TrendingUp size={11} /> {a.xp} XP
                </span>
                {isUnlocked && (
                  <span className="ml-auto flex items-center gap-1 text-caption font-bold text-win">
                    <Check size={11} /> открыто
                  </span>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

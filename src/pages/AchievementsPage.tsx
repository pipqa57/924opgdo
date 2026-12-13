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
    <div className="mx-auto max-w-[1460px] px-4 pb-12 sm:px-6 lg:px-8">
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-b border-[#F1F5FF]/10 pb-4">
        <div>
          <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.22em] text-[#FF6B2B]">
            Коллекция почёта
          </p>
          <h1 className="mt-1 flex items-center gap-2.5 font-display text-2xl font-extrabold tracking-tight text-[#F1F5FF] sm:text-3xl">
            <Trophy size={22} style={{ color: "var(--accent)" }} /> Достижения
          </h1>
          <p className="mt-0.5 text-[12px] text-[#F1F5FF]/55">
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

      {/* Уровень и прогресс */}
      <div className="surface-gold mt-5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative grid h-16 w-16 place-items-center rounded-2xl border border-[#F1F5FF]/18 bg-[#090D18]">
              <span
                className="font-display text-2xl font-extrabold"
                style={{ color: "var(--accent)" }}
              >
                {level.level}
              </span>
              <span className="absolute -bottom-2 rounded-lg border border-[#F1F5FF]/18 bg-[#070910] px-1.5 py-0.5 font-mono text-[8.5px] font-bold uppercase tracking-wider text-[#F1F5FF]/75">
                уровень
              </span>
            </div>
            <div>
              <p className="font-display text-[15.5px] font-bold text-[#F1F5FF]">
                Зал трофеев · Прогресс уровня
              </p>
              <p className="num font-mono text-[12px] text-[#F1F5FF]/60">
                {formatCoins(xp)} XP · до {level.level + 1} уровня{" "}
                {formatCoins(
                  Math.max(0, totalXpForLevel(level.level + 1) - xp),
                )}{" "}
                XP
              </p>
            </div>
          </div>
          <div className="w-full max-w-xs">
            <div className="mb-1 flex justify-between font-mono text-[10.5px] text-[#F1F5FF]/55">
              <span>{level.current}</span>
              <span>{level.needed}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#192338]">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.max(2, level.progress * 100)}%` }}
                transition={{ duration: 0.7, ease: "easeOut" }}
                className="h-full rounded-full"
                style={{ backgroundColor: "var(--accent)" }}
              />
            </div>
            <p className="mt-1 text-[10.5px] text-[#F1F5FF]/45">
              XP начисляется за каждую ставку и победу
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.02, 0.25) }}
              className={cn(
                "rounded-2xl border p-4 transition-colors",
                isUnlocked
                  ? "border-[#F1F5FF]/20 bg-[#12192A]"
                  : "border-[#F1F5FF]/10 bg-[#0B0F1A]",
              )}
            >
              <div className="flex items-start gap-3">
                <span
                  className={cn(
                    "grid h-11 w-11 shrink-0 place-items-center rounded-xl border",
                    isUnlocked
                      ? "border-transparent"
                      : "border-[#F1F5FF]/12 bg-[#141B2D]",
                  )}
                  style={
                    isUnlocked
                      ? { background: `${tier.color}22`, color: tier.color }
                      : { color: "rgba(241,245,255,0.35)" }
                  }
                >
                  {isUnlocked ? <Icon size={19} /> : <Lock size={16} />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p
                      className={cn(
                        "truncate font-display text-[13.5px] font-bold",
                        isUnlocked ? "text-[#F1F5FF]" : "text-[#F1F5FF]/70",
                      )}
                    >
                      {a.title}
                    </p>
                    <span
                      className="shrink-0 font-mono text-[9px] font-bold uppercase tracking-wider"
                      style={{ color: tier.color }}
                    >
                      {tier.label}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#F1F5FF]/50">
                    {a.description}
                  </p>
                </div>
              </div>

              <div className="mt-3">
                <div className="mb-1 flex items-center justify-between font-mono text-[10px]">
                  <span className="text-[#F1F5FF]/50">
                    {isUnlocked
                      ? "Получено"
                      : `${formatCoins(Math.min(current, a.goal), { compact: true })} / ${formatCoins(a.goal, { compact: true })}`}
                  </span>
                  <span
                    className="num font-semibold"
                    style={{
                      color: isUnlocked ? tier.color : "rgba(241,245,255,0.5)",
                    }}
                  >
                    {isUnlocked
                      ? formatDate(unlockedAt, { short: true })
                      : `${Math.round(progress * 100)}%`}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#192338]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.max(2, progress * 100)}%`,
                      background: isUnlocked
                        ? tier.color
                        : "rgba(241,245,255,0.25)",
                    }}
                  />
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2 border-t border-[#F1F5FF]/10 pt-2.5 font-mono text-[10.5px]">
                <span className="flex items-center gap-1 font-semibold text-[#FFC145]">
                  <Gem size={11} /> {formatCoins(a.reward)}
                </span>
                <span className="flex items-center gap-1 font-semibold text-[#B47EFF]">
                  <TrendingUp size={11} /> {a.xp} XP
                </span>
                {isUnlocked && (
                  <span className="ml-auto flex items-center gap-1 text-[10px] font-bold text-[#10E88A]">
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

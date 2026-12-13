import type { AchievementDef } from "@/types";

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: "first-bet",
    title: "Первый шаг",
    description: "Сделайте первую ставку",
    icon: "Rocket",
    tier: "bronze",
    xp: 60,
    reward: 250,
    goal: 1,
    metric: "gamesPlayed",
  },
  {
    id: "ten-games",
    title: "Разогрев",
    description: "Сыграйте 10 раундов",
    icon: "Flame",
    tier: "bronze",
    xp: 120,
    reward: 600,
    goal: 10,
    metric: "gamesPlayed",
  },
  {
    id: "hundred-games",
    title: "В потоке",
    description: "Сыграйте 100 раундов",
    icon: "Waves",
    tier: "silver",
    xp: 320,
    reward: 2500,
    goal: 100,
    metric: "gamesPlayed",
  },
  {
    id: "five-hundred-games",
    title: "Завсегдатай",
    description: "Сыграйте 500 раундов",
    icon: "Crown",
    tier: "gold",
    xp: 700,
    reward: 9000,
    goal: 500,
    metric: "gamesPlayed",
  },
  {
    id: "first-win",
    title: "Вкус победы",
    description: "Выиграйте впервые",
    icon: "Trophy",
    tier: "bronze",
    xp: 80,
    reward: 300,
    goal: 1,
    metric: "wins",
  },
  {
    id: "fifty-wins",
    title: "Серия побед",
    description: "Одержите 50 побед",
    icon: "Medal",
    tier: "silver",
    xp: 260,
    reward: 2000,
    goal: 50,
    metric: "wins",
  },
  {
    id: "depositor",
    title: "Пополнение",
    description: "Пополните виртуальный баланс",
    icon: "Wallet",
    tier: "bronze",
    xp: 40,
    reward: 200,
    goal: 1,
    metric: "deposits",
  },
  {
    id: "whale",
    title: "Кит",
    description: "Пополните баланс 10 раз",
    icon: "Gem",
    tier: "silver",
    xp: 180,
    reward: 1500,
    goal: 10,
    metric: "deposits",
  },
  {
    id: "big-win",
    title: "Крупный занос",
    description: "Выиграйте 25 000 за один раунд",
    icon: "Sparkles",
    tier: "silver",
    xp: 240,
    reward: 1800,
    goal: 25000,
    metric: "biggestWin",
  },
  {
    id: "mega-win",
    title: "Мега-занос",
    description: "Выиграйте 250 000 за один раунд",
    icon: "Zap",
    tier: "gold",
    xp: 600,
    reward: 12000,
    goal: 250000,
    metric: "biggestWin",
  },
  {
    id: "legend-win",
    title: "Легенда LUMEN",
    description: "Выиграйте 1 000 000 за один раунд",
    icon: "Star",
    tier: "diamond",
    xp: 1200,
    reward: 50000,
    goal: 1000000,
    metric: "biggestWin",
  },
  {
    id: "wager-100k",
    title: "Оборот 100K",
    description: "Наберите оборот в 100 000 монет",
    icon: "BarChart3",
    tier: "silver",
    xp: 280,
    reward: 3000,
    goal: 100000,
    metric: "totalWagered",
  },
  {
    id: "wager-1m",
    title: "Оборот 1M",
    description: "Наберите оборот в 1 000 000 монет",
    icon: "LineChart",
    tier: "gold",
    xp: 640,
    reward: 15000,
    goal: 1000000,
    metric: "totalWagered",
  },
  {
    id: "level-5",
    title: "Уровень 5",
    description: "Достигните 5 уровня",
    icon: "TrendingUp",
    tier: "bronze",
    xp: 150,
    reward: 1200,
    goal: 5,
    metric: "level",
  },
  {
    id: "level-10",
    title: "Уровень 10",
    description: "Достигните 10 уровня",
    icon: "ShieldCheck",
    tier: "silver",
    xp: 400,
    reward: 5000,
    goal: 10,
    metric: "level",
  },
  {
    id: "level-20",
    title: "Уровень 20",
    description: "Достигните 20 уровня",
    icon: "BadgeCheck",
    tier: "diamond",
    xp: 900,
    reward: 20000,
    goal: 20,
    metric: "level",
  },
  {
    id: "explorer",
    title: "Исследователь",
    description: "Сыграйте в 5 разных играх",
    icon: "Compass",
    tier: "silver",
    xp: 220,
    reward: 1800,
    goal: 5,
    metric: "distinctGames",
  },
  {
    id: "all-games",
    title: "Коллекционер",
    description: "Сыграйте во все игры каталога",
    icon: "LayoutGrid",
    tier: "diamond",
    xp: 1000,
    reward: 30000,
    goal: 15,
    metric: "allGames",
  },
  {
    id: "streak-3",
    title: "Три дня подряд",
    description: "Заберите бонус 3 дня подряд",
    icon: "CalendarCheck",
    tier: "bronze",
    xp: 100,
    reward: 800,
    goal: 3,
    metric: "dailyStreak",
  },
  {
    id: "streak-7",
    title: "Неделя удачи",
    description: "Заберите бонус 7 дней подряд",
    icon: "CalendarHeart",
    tier: "gold",
    xp: 450,
    reward: 6000,
    goal: 7,
    metric: "dailyStreak",
  },
  {
    id: "fox-first",
    title: "Первая обновка",
    description: "Купите первый аксессуар в магазине лисы",
    icon: "Shirt",
    tier: "bronze",
    xp: 90,
    reward: 500,
    goal: 1,
    metric: "foxItems",
  },
  {
    id: "fox-style",
    title: "Стильная лиса",
    description: "Соберите 3 вещи в гардеробе лисы",
    icon: "Sparkles",
    tier: "silver",
    xp: 240,
    reward: 2200,
    goal: 3,
    metric: "foxItems",
  },
  {
    id: "fox-vip",
    title: "Кешбек +25%",
    description: "Достигните +25% кешбека нарядом лисы",
    icon: "Crown",
    tier: "gold",
    xp: 550,
    reward: 8500,
    goal: 25,
    metric: "foxCashback",
  },
];

export const ACHIEVEMENTS_BY_ID = Object.fromEntries(
  ACHIEVEMENTS.map((a) => [a.id, a]),
);

export const TIER_STYLE: Record<
  AchievementDef["tier"],
  { label: string; color: string; ring: string; bg: string }
> = {
  bronze: {
    label: "Бронза",
    color: "#E8A06A",
    ring: "ring-[#E8A06A]/30",
    bg: "from-[#E8A06A]/20 to-[#8a4b22]/10",
  },
  silver: {
    label: "Серебро",
    color: "#CBD5E1",
    ring: "ring-[#CBD5E1]/30",
    bg: "from-[#CBD5E1]/20 to-[#64748b]/10",
  },
  gold: {
    label: "Золото",
    color: "#F2CE74",
    ring: "ring-[#F2CE74]/35",
    bg: "from-[#F2CE74]/20 to-[#C69333]/10",
  },
  diamond: {
    label: "Алмаз",
    color: "#93C5FD",
    ring: "ring-[#93C5FD]/35",
    bg: "from-[#93C5FD]/20 to-[#7C3AED]/10",
  },
};

/** Уровни: суммарный XP, необходимый для достижения уровня L. */
export function totalXpForLevel(level: number): number {
  const l = Math.max(1, level);
  return Math.round(500 * (l - 1) + 55 * (l - 1) ** 2);
}

export function levelFromXp(xp: number): {
  level: number;
  current: number;
  needed: number;
  progress: number;
} {
  let level = 1;
  while (level < 200 && totalXpForLevel(level + 1) <= xp) level++;
  const base = totalXpForLevel(level);
  const next = totalXpForLevel(level + 1);
  const current = xp - base;
  const needed = next - base;
  return {
    level,
    current,
    needed,
    progress: Math.min(1, needed > 0 ? current / needed : 1),
  };
}

export interface VipTier {
  id: string;
  name: string;
  minLevel: number;
  rakebackPct: number;
  color: string;
  perk: string;
}

export const VIP_TIERS: VipTier[] = [
  {
    id: "obsidian",
    name: "Obsidian",
    minLevel: 1,
    rakebackPct: 0.01,
    color: "#94A3B8",
    perk: "1.0% рейкбек с оборота",
  },
  {
    id: "silver",
    name: "Silver Club",
    minLevel: 4,
    rakebackPct: 0.015,
    color: "#E2E8F0",
    perk: "1.5% рейкбек + бонусы серии",
  },
  {
    id: "gold",
    name: "Brass Gold",
    minLevel: 8,
    rakebackPct: 0.02,
    color: "#E5BF73",
    perk: "2.0% рейкбек + высокий лимит",
  },
  {
    id: "platinum",
    name: "Noir Platinum",
    minLevel: 14,
    rakebackPct: 0.025,
    color: "#A78BFA",
    perk: "2.5% рейкбек + статус зала",
  },
  {
    id: "diamond",
    name: "Privé Diamond",
    minLevel: 22,
    rakebackPct: 0.032,
    color: "#7BF0C0",
    perk: "3.2% рейкбек · высшая лига",
  },
];

export function vipTierForLevel(level: number): VipTier {
  let current = VIP_TIERS[0];
  for (const tier of VIP_TIERS) {
    if (level >= tier.minLevel) current = tier;
  }
  return current;
}


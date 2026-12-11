export type GameCategory = "originals" | "slots" | "table";

export type AccentKey = "indigo" | "azure" | "fuchsia" | "lime";

export type GameArtKind =
  | "plinko"
  | "rocket"
  | "dice"
  | "mines"
  | "limbo"
  | "keno"
  | "wheel"
  | "slots"
  | "baccarat"
  | "blackjack";

export interface GameMeta {
  id: string;
  name: string;
  nameRu: string;
  tagline: string;
  description: string;
  category: GameCategory;
  art: GameArtKind;
  accent: AccentKey;
  rtp: number;
  minBet: number;
  maxBet: number;
  badge?: "Хит" | "Новое" | "Топ" | "Эксклюзив";
  volatility: "Низкая" | "Средняя" | "Высокая";
  /** Для слотов — конфиг автомата */
  slotId?: string;
  /**
   * Отличие по механике (барабаны/линии/особые правила). Нужно, чтобы
   * варианты одного автомата не выдавались за самостоятельные игры.
   */
  mechanics?: string;
  /** Семейство: варианты одной семьи группируются в каталоге. */
  family?: "slots";
}

export type TxType =
  "deposit" | "bet" | "win" | "bonus" | "adjust" | "achievement" | "refund";

export interface Transaction {
  id: string;
  type: TxType;
  amount: number;
  balanceAfter: number;
  note: string;
  gameId?: string;
  createdAt: string;
}

/** Три исхода раунда: ничья больше не считается поражением. */
export type BetOutcome = "win" | "push" | "loss";

export interface BetRecord {
  id: string;
  gameId: string;
  gameName: string;
  stake: number;
  payout: number;
  multiplier: number;
  /** true только для победы (выплата строго больше ставки). */
  won: boolean;
  /** Полный исход, включая ничью. */
  outcome?: BetOutcome;
  createdAt: string;
  meta?: Record<string, string | number>;
}

/** Исход раунда, известный до анимации (сохраняется в activeRounds). */
export interface RoundOutcomeSnapshot {
  payout: number;
  multiplier: number;
  meta?: Record<string, string | number>;
}

/**
 * Открытый раунд, который переживает перезагрузку страницы.
 * `kind: "instant"` — исход уже определён, `"interactive"` — раунд живой.
 */
export interface ActiveRound {
  betId: string;
  gameId: string;
  stake: number;
  createdAt: string;
  kind: "instant" | "interactive";
  outcome?: RoundOutcomeSnapshot;
  resume?: Record<string, string | number | boolean | number[] | string[]>;
}

/** Решение о судьбе открытого раунда при сверке. */
export type SettlementDecision =
  | {
      kind: "settle";
      betId: string;
      gameId: string;
      stake: number;
      payout: number;
      multiplier: number;
      meta?: Record<string, string | number>;
      reason: "outcome";
    }
  | {
      kind: "resume";
      betId: string;
      gameId: string;
      stake: number;
      resume: NonNullable<ActiveRound["resume"]>;
      reason: "resume";
    }
  | {
      kind: "refund";
      betId: string;
      gameId: string;
      stake: number;
      reason: "refund";
    };

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  tier: "bronze" | "silver" | "gold" | "diamond";
  xp: number;
  reward: number;
  goal: number;
  metric:
    | "gamesPlayed"
    | "wins"
    | "deposits"
    | "biggestWin"
    | "totalWagered"
    | "level"
    | "distinctGames"
    | "dailyStreak"
    | "allGames";
}

export interface AchievementState {
  unlockedAt: string;
}

export interface Settings {
  soundEnabled: boolean;
  volume: number;
  accent: AccentKey;
  reducedMotion: boolean;
  compact: boolean;
  hideBalance: boolean;
  autoCashoutRocket: number | null;
  /** Клиентский сид для provably fair; меняется игроком. */
  clientSeed: string;
  /** Счётчик раундов для provably fair (растёт на 1 за раунд). */
  nonce: number;
}

export interface Profile {
  nickname: string;
  avatar: string;
  id: string;
  createdAt: string;
  bio: string;
}

export interface ActivityItem {
  id: string;
  kind: "level" | "achievement" | "deposit" | "bigwin" | "game" | "settings";
  title: string;
  detail?: string;
  createdAt: string;
}

export interface Stats {
  gamesPlayed: number;
  wins: number;
  losses: number;
  /** Ничьи (push): выплата ровно равна ставке. */
  pushes: number;
  totalWagered: number;
  totalWon: number;
  biggestWin: number;
  biggestMultiplier: number;
  netProfit: number;
  perGame: Record<
    string,
    { plays: number; wins: number; pushes: number; wagered: number; won: number }
  >;
  daily: Record<string, { wagered: number; won: number; plays: number }>;
  longestStreak: number;
  currentStreak: number;
}

export interface GameResultSummary {
  won: boolean;
  payout: number;
  multiplier: number;
}

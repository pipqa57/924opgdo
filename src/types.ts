export type GameCategory = "originals" | "slots" | "table";

export type AccentKey = "jade" | "gold" | "orchid" | "ruby" | "sky";

export type GameArtKind =
  | "plinko"
  | "rocket"
  | "dice"
  | "mines"
  | "limbo"
  | "keno"
  | "wheel"
  | "hilo"
  | "tower"
  | "coinflip"
  | "vault"
  | "roulette"
  | "slots"
  | "doghouse"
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
}

export type TxType =
  | "deposit"
  | "bet"
  | "win"
  | "bonus"
  | "adjust"
  | "achievement"
  | "refund"
  | "shop";

export type FoxSlot = "headwear" | "eyewear" | "neckwear" | "aura";

export interface FoxWardrobeState {
  owned: string[];
  equipped: Partial<Record<FoxSlot, string>>;
}

export interface Transaction {
  id: string;
  type: TxType;
  amount: number;
  balanceAfter: number;
  note: string;
  gameId?: string;
  createdAt: string;
}

export interface BetRecord {
  id: string;
  gameId: string;
  gameName: string;
  stake: number;
  payout: number;
  multiplier: number;
  won: boolean;
  createdAt: string;
  meta?: Record<string, string | number>;
  fair?: {
    clientSeed: string;
    nonce: number;
    hash: string;
  };
}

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
    | "allGames"
    | "foxItems"
    | "foxCashback";
}

export interface AchievementState {
  unlockedAt: string;
}

export interface Settings {
  soundEnabled: boolean;
  volume: number;
  musicEnabled: boolean;
  musicVolume: number;
  accent: AccentKey;
  reducedMotion: boolean;
  compact: boolean;
  hideBalance: boolean;
  autoCashoutRocket: number | null;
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
  totalWagered: number;
  totalWon: number;
  biggestWin: number;
  biggestMultiplier: number;
  netProfit: number;
  perGame: Record<
    string,
    { plays: number; wins: number; wagered: number; won: number }
  >;
  daily: Record<
    string,
    { wagered: number; won: number; plays: number; wins?: number; games?: string[] }
  >;
  longestStreak: number;
  currentStreak: number;
}

export interface GameResultSummary {
  won: boolean;
  payout: number;
  multiplier: number;
}

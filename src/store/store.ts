import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  ActivityItem,
  BetRecord,
  FoxSlot,
  FoxWardrobeState,
  Profile,
  Settings,
  Stats,
  Transaction,
} from "@/types";
import {
  ACHIEVEMENTS,
  levelFromXp,
  vipTierForLevel,
} from "@/data/achievements";
import {
  FOX_ITEMS_BY_ID,
  foxCashbackFromEquipped,
} from "@/data/foxWardrobe";
import { GAMES, GAMES_BY_ID } from "@/data/games";
import { randomHex, uid as rngUid } from "@/lib/rng";
import { configureMusic, configureSound } from "@/lib/sound";
import { applyAccent } from "@/lib/theme";

export const START_BALANCE = 10_000;
const MAX_TX = 400;
const MAX_BETS = 600;
const MAX_ACTIVITY = 150;

export interface PendingBet {
  id: string;
  gameId: string;
  stake: number;
  createdAt: string;
  settled: boolean;
}

export interface ToastPayload {
  title: string;
  description?: string;
  variant?: "win" | "lose" | "info" | "achievement" | "level" | "deposit";
  amount?: number;
  icon?: string;
  duration?: number;
}

export interface Toast extends ToastPayload {
  id: string;
}

export interface DailyState {
  lastClaim: string | null;
  streak: number;
  claims: number;
}

interface StartBetResult {
  ok: boolean;
  betId?: string;
  error?: string;
}

interface State {
  profile: Profile;
  balance: number;
  transactions: Transaction[];
  bets: BetRecord[];
  stats: Stats;
  favorites: string[];
  recent: string[];
  xp: number;
  achievements: Record<string, string>;
  daily: DailyState;
  rakebackClaimedWager: number;
  foxWardrobe: FoxWardrobeState;
  activity: ActivityItem[];
  settings: Settings;
  pending: Record<string, PendingBet>;
  hallJackpot: number;
  claimedRainIds: string[];
  fairNonce: number;
  toasts: Toast[];
  hydrated: boolean;

  // wallet
  deposit: (amount: number, note?: string) => void;
  setBalance: (amount: number) => void;
  startBet: (gameId: string, stake: number) => StartBetResult;
  doublePendingBet: (
    betId: string,
    extraStake: number,
  ) => { ok: boolean; error?: string };
  finishBet: (
    betId: string,
    result: {
      payout: number;
      multiplier: number;
      meta?: Record<string, string | number>;
    },
  ) => void;
  refundBet: (betId: string) => void;

  // meta
  buyFoxItem: (itemId: string) => { ok: boolean; error?: string };
  equipFoxItem: (slot: FoxSlot, itemId: string | null) => void;
  foxCashbackPct: () => number;
  claimChatRain: (dropId: string, amount: number) => { ok: boolean };
  claimDaily: () => {
    ok: boolean;
    amount?: number;
    streak?: number;
    nextIn?: number;
  };
  dailyReward: () => number;
  canClaimDaily: () => boolean;
  claimableRakeback: () => number;
  claimRakeback: () => { ok: boolean; amount: number };
  toggleFavorite: (gameId: string) => void;
  pushRecent: (gameId: string) => void;
  updateProfile: (patch: Partial<Profile>) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  resetAll: () => void;
  pushToast: (t: ToastPayload) => void;
  dismissToast: (id: string) => void;
  addActivity: (
    kind: ActivityItem["kind"],
    title: string,
    detail?: string,
  ) => void;
  evaluateAchievements: () => void;
}

function todayKey(d = new Date()) {
  return d.toISOString().slice(0, 10);
}

function dayDiff(a: string, b: string) {
  const d1 = new Date(`${a}T00:00:00Z`).getTime();
  const d2 = new Date(`${b}T00:00:00Z`).getTime();
  return Math.round((d2 - d1) / 86_400_000);
}

const emptyStats = (): Stats => ({
  gamesPlayed: 0,
  wins: 0,
  losses: 0,
  totalWagered: 0,
  totalWon: 0,
  biggestWin: 0,
  biggestMultiplier: 0,
  netProfit: 0,
  perGame: {},
  daily: {},
  longestStreak: 0,
  currentStreak: 0,
});

const defaultProfile = (): Profile => ({
  nickname: "LumenPlayer",
  avatar: "🦊",
  id: `LMN-${randomHex(4).toUpperCase()}`,
  createdAt: new Date().toISOString(),
  bio: "Играю на виртуальные монеты и собираю достижения.",
});

const defaultSettings = (): Settings => ({
  soundEnabled: true,
  volume: 0.5,
  musicEnabled: true,
  musicVolume: 0.35,
  accent: "gold",
  reducedMotion: false,
  compact: false,
  hideBalance: false,
  autoCashoutRocket: null,
});

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Возврат всех незавершённых ставок на баланс (вызывается после перезагрузки
 * страницы). Функция изолирована, чтобы её можно было проверить в тестах.
 */
export function refundOpenPending(api: {
  getState: () => State;
  setState: (partial: Partial<State>) => void;
}): number {
  const open = Object.values(api.getState().pending).filter((p) => !p.settled);
  if (!open.length) return 0;
  const refund = Math.round(open.reduce((a, p) => a + p.stake, 0) * 100) / 100;
  const balance = Math.round((api.getState().balance + refund) * 100) / 100;
  api.setState({
    balance,
    pending: {},
    transactions: [
      {
        id: rngUid("tx_"),
        type: "refund" as const,
        amount: refund,
        balanceAfter: balance,
        note: `Возврат незавершённых ставок (${open.length})`,
        createdAt: new Date().toISOString(),
      },
      ...api.getState().transactions,
    ].slice(0, MAX_TX),
  });
  return refund;
}

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      profile: defaultProfile(),
      balance: START_BALANCE,
      transactions: [
        {
          id: rngUid("tx_"),
          type: "bonus",
          amount: START_BALANCE,
          balanceAfter: START_BALANCE,
          note: "Приветственный бонус",
          createdAt: new Date().toISOString(),
        },
      ],
      bets: [],
      stats: emptyStats(),
      favorites: ["plinko", "rocket", "slots-classic"],
      recent: [],
      xp: 0,
      achievements: {},
      daily: { lastClaim: null, streak: 0, claims: 0 },
      rakebackClaimedWager: 0,
      foxWardrobe: { owned: [], equipped: {} },
      activity: [
        {
          id: rngUid("act_"),
          kind: "deposit",
          title: "Аккаунт создан",
          detail: "Начислен приветственный бонус 10 000 монет",
          createdAt: new Date().toISOString(),
        },
      ],
      settings: defaultSettings(),
      pending: {},
      hallJackpot: 148_500,
      claimedRainIds: [],
      fairNonce: 0,
      toasts: [],
      hydrated: false,

      pushToast: (t) => {
        const toast: Toast = { id: rngUid("t_"), duration: 4200, ...t };
        set((s) => ({ toasts: [...s.toasts.slice(-3), toast] }));
        const dur = toast.duration ?? 4200;
        if (dur > 0) {
          window.setTimeout(() => {
            set((s) => ({ toasts: s.toasts.filter((x) => x.id !== toast.id) }));
          }, dur);
        }
      },

      dismissToast: (id) =>
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

      addActivity: (kind, title, detail) =>
        set((s) => ({
          activity: [
            {
              id: rngUid("act_"),
              kind,
              title,
              detail,
              createdAt: new Date().toISOString(),
            },
            ...s.activity,
          ].slice(0, MAX_ACTIVITY),
        })),

      deposit: (amount, note = "Пополнение баланса") => {
        const value = Math.floor(Number(amount));
        if (!Number.isFinite(value) || value <= 0) return;
        set((s) => {
          const balance = round2(s.balance + value);
          const tx: Transaction = {
            id: rngUid("tx_"),
            type: "deposit",
            amount: value,
            balanceAfter: balance,
            note,
            createdAt: new Date().toISOString(),
          };
          return {
            balance,
            transactions: [tx, ...s.transactions].slice(0, MAX_TX),
            activity: [
              {
                id: rngUid("act_"),
                kind: "deposit" as const,
                title: "Пополнение баланса",
                detail: `+${value.toLocaleString("ru-RU")} виртуальных монет`,
                createdAt: new Date().toISOString(),
              },
              ...s.activity,
            ].slice(0, MAX_ACTIVITY),
          };
        });
        get().pushToast({
          title: "Баланс пополнен",
          description: `+${value.toLocaleString("ru-RU")} виртуальных монет`,
          variant: "deposit",
          amount: value,
        });
        get().evaluateAchievements();
      },

      setBalance: (amount) => {
        const target = Math.max(0, Math.floor(Number(amount)));
        if (!Number.isFinite(target)) return;
        set((s) => {
          const diff = round2(target - s.balance);
          if (diff === 0) return {};
          const tx: Transaction = {
            id: rngUid("tx_"),
            type: "adjust" as const,
            amount: diff,
            balanceAfter: target,
            note: "Корректировка баланса",
            createdAt: new Date().toISOString(),
          };
          return {
            balance: target,
            transactions: [tx, ...s.transactions].slice(0, MAX_TX),
            activity: [
              {
                id: rngUid("act_"),
                kind: "settings" as const,
                title: "Баланс изменён вручную",
                detail: `Новый баланс: ${target.toLocaleString("ru-RU")}`,
                createdAt: new Date().toISOString(),
              },
              ...s.activity,
            ].slice(0, MAX_ACTIVITY),
          };
        });
        get().pushToast({
          title: "Баланс обновлён",
          description: `Установлено ${target.toLocaleString("ru-RU")}`,
          variant: "info",
        });
      },

      startBet: (gameId, stake) => {
        const s = get();
        const amount = round2(stake);
        if (!Number.isFinite(amount) || amount <= 0)
          return { ok: false, error: "Некорректная ставка" };
        // защита от двойного списания: не более одного активного раунда на игру
        const active = Object.values(s.pending).filter((p) => !p.settled);
        if (active.some((p) => p.gameId === gameId))
          return { ok: false, error: "Раунд уже идёт" };
        if (s.balance < amount) {
          get().pushToast({
            title: "Недостаточно монет",
            description: "Пополните виртуальный баланс, чтобы продолжить",
            variant: "lose",
          });
          return { ok: false, error: "Недостаточно монет" };
        }
        const betId = rngUid("bet_");
        const balance = round2(s.balance - amount);
        const tx: Transaction = {
          id: rngUid("tx_"),
          type: "bet",
          amount: -amount,
          balanceAfter: balance,
          note: `Ставка · ${GAMES_BY_ID[gameId]?.name ?? gameId}`,
          gameId,
          createdAt: new Date().toISOString(),
        };
        set({
          balance,
          transactions: [tx, ...s.transactions].slice(0, MAX_TX),
          pending: {
            ...s.pending,
            [betId]: {
              id: betId,
              gameId,
              stake: amount,
              createdAt: new Date().toISOString(),
              settled: false,
            },
          },
        });
        return { ok: true, betId };
      },

      doublePendingBet: (betId, extraStake) => {
        const s = get();
        const pending = s.pending[betId];
        const extra = round2(extraStake);
        if (!pending || pending.settled || !Number.isFinite(extra) || extra <= 0) {
          return { ok: false, error: "Ставка недоступна для удвоения" };
        }
        if (s.balance < extra) {
          get().pushToast({
            title: "Недостаточно монет",
            description: "Пополните виртуальный баланс, чтобы удвоить ставку",
            variant: "lose",
          });
          return { ok: false, error: "Недостаточно монет" };
        }
        const balance = round2(s.balance - extra);
        const tx: Transaction = {
          id: rngUid("tx_"),
          type: "bet",
          amount: -extra,
          balanceAfter: balance,
          note: `Удвоение · ${GAMES_BY_ID[pending.gameId]?.name ?? pending.gameId}`,
          gameId: pending.gameId,
          createdAt: new Date().toISOString(),
        };
        set({
          balance,
          transactions: [tx, ...s.transactions].slice(0, MAX_TX),
          pending: {
            ...s.pending,
            [betId]: {
              ...pending,
              stake: round2(pending.stake + extra),
            },
          },
        });
        return { ok: true };
      },

      finishBet: (betId, result) => {
        const s = get();
        const pending = s.pending[betId];
        if (!pending || pending.settled) return; // идемпотентность: один расчёт на ставку
        const payout = round2(Math.max(0, result.payout));
        const multiplier = result.multiplier;
        const won = payout > pending.stake;
        const game = GAMES_BY_ID[pending.gameId];
        const winAmount = payout;

        set((st) => {
          const balance = round2(st.balance + payout);
          const transactions = [...st.transactions];
          if (payout > 0) {
            const winTx: Transaction = {
              id: rngUid("tx_"),
              type: "win",
              amount: payout,
              balanceAfter: balance,
              note: `Выигрыш · ${game?.name ?? pending.gameId} (${multiplier.toFixed(2)}×)`,
              gameId: pending.gameId,
              createdAt: new Date().toISOString(),
            };
            transactions.unshift(winTx);
          }

          const perGameEntry = st.stats.perGame[pending.gameId] ?? {
            plays: 0,
            wins: 0,
            wagered: 0,
            won: 0,
          };
          const dayKey = todayKey();
          const dayEntry = st.stats.daily[dayKey] ?? {
            wagered: 0,
            won: 0,
            plays: 0,
            wins: 0,
            games: [],
          };
          const streak = won ? st.stats.currentStreak + 1 : 0;
          const nonce = (st.fairNonce ?? 0) + 1;

          const bet: BetRecord = {
            id: betId,
            gameId: pending.gameId,
            gameName: game?.nameRu ?? pending.gameId,
            stake: pending.stake,
            payout,
            multiplier,
            won,
            createdAt: new Date().toISOString(),
            meta: result.meta,
            fair: {
              clientSeed: randomHex(6),
              nonce,
              hash: randomHex(12),
            },
          };

          const xpGain =
            Math.max(3, Math.round(pending.stake / 40)) +
            (won ? Math.max(5, Math.round(winAmount / 120)) : 0);
          const xp = st.xp + xpGain;
          const jackpotContribution = Math.max(
            2,
            Math.round(pending.stake * 0.02),
          );

          return {
            balance,
            xp,
            fairNonce: nonce,
            hallJackpot: round2((st.hallJackpot ?? 148_500) + jackpotContribution),
            transactions: transactions.slice(0, MAX_TX),
            bets: [bet, ...st.bets].slice(0, MAX_BETS),
            pending: { ...st.pending, [betId]: { ...pending, settled: true } },
            stats: {
              ...st.stats,
              gamesPlayed: st.stats.gamesPlayed + 1,
              wins: st.stats.wins + (won ? 1 : 0),
              losses: st.stats.losses + (won ? 0 : 1),
              totalWagered: round2(st.stats.totalWagered + pending.stake),
              totalWon: round2(st.stats.totalWon + payout),
              biggestWin: Math.max(st.stats.biggestWin, payout),
              biggestMultiplier: Math.max(
                st.stats.biggestMultiplier,
                multiplier,
              ),
              netProfit: round2(st.stats.netProfit + payout - pending.stake),
              currentStreak: streak,
              longestStreak: Math.max(st.stats.longestStreak, streak),
              perGame: {
                ...st.stats.perGame,
                [pending.gameId]: {
                  plays: perGameEntry.plays + 1,
                  wins: perGameEntry.wins + (won ? 1 : 0),
                  wagered: round2(perGameEntry.wagered + pending.stake),
                  won: round2(perGameEntry.won + payout),
                },
              },
              daily: {
                ...st.stats.daily,
                [dayKey]: {
                  wagered: round2(dayEntry.wagered + pending.stake),
                  won: round2(dayEntry.won + payout),
                  plays: dayEntry.plays + 1,
                  wins: (dayEntry.wins ?? 0) + (won ? 1 : 0),
                  games: Array.from(
                    new Set([...(dayEntry.games ?? []), pending.gameId]),
                  ),
                },
              },
            },
          };
        });

        const beforeLevel = levelFromXp(s.xp).level;
        const afterLevel = levelFromXp(get().xp).level;
        if (afterLevel > beforeLevel) {
          const reward = afterLevel * 750;
          get().deposit(reward, `Награда за ${afterLevel} уровень`);
          get().addActivity(
            "level",
            `Новый уровень: ${afterLevel}`,
            `Награда ${reward.toLocaleString("ru-RU")} монет`,
          );
          get().pushToast({
            title: `Уровень ${afterLevel}!`,
            description: `Награда: ${reward.toLocaleString("ru-RU")} монет`,
            variant: "level",
            icon: "TrendingUp",
          });
        }

        get().evaluateAchievements();
      },

      refundBet: (betId) => {
        const s = get();
        const pending = s.pending[betId];
        if (!pending || pending.settled) return;
        set({
          balance: round2(s.balance + pending.stake),
          pending: { ...s.pending, [betId]: { ...pending, settled: true } },
          transactions: [
            {
              id: rngUid("tx_"),
              type: "refund" as const,
              amount: pending.stake,
              balanceAfter: round2(s.balance + pending.stake),
              note: "Возврат ставки",
              gameId: pending.gameId,
              createdAt: new Date().toISOString(),
            },
            ...s.transactions,
          ].slice(0, MAX_TX),
        });
      },

      buyFoxItem: (itemId) => {
        const s = get();
        const item = FOX_ITEMS_BY_ID[itemId];
        if (!item) return { ok: false, error: "Предмет не найден" };
        const wardrobe = s.foxWardrobe ?? { owned: [], equipped: {} };
        if (wardrobe.owned.includes(itemId)) {
          return { ok: false, error: "Уже куплено" };
        }
        if (s.balance < item.price) {
          get().pushToast({
            title: "Недостаточно монет",
            description: `Нужно ${item.price.toLocaleString("ru-RU")} L`,
            variant: "lose",
          });
          return { ok: false, error: "Недостаточно монет" };
        }
        const balance = round2(s.balance - item.price);
        const nextWardrobe: FoxWardrobeState = {
          owned: [...wardrobe.owned, itemId],
          equipped: { ...wardrobe.equipped, [item.slot]: itemId },
        };
        const tx: Transaction = {
          id: rngUid("tx_"),
          type: "shop",
          amount: -item.price,
          balanceAfter: balance,
          note: `Гардероб лисы · ${item.name}`,
          createdAt: new Date().toISOString(),
        };
        set({
          balance,
          foxWardrobe: nextWardrobe,
          transactions: [tx, ...s.transactions].slice(0, MAX_TX),
          activity: [
            {
              id: rngUid("act_"),
              kind: "settings" as const,
              title: `Обновка для лисы: ${item.name}`,
              detail: `Кешбек к пополнению теперь +${foxCashbackFromEquipped(nextWardrobe.equipped)}%`,
              createdAt: new Date().toISOString(),
            },
            ...s.activity,
          ].slice(0, MAX_ACTIVITY),
        });
        get().pushToast({
          title: `Куплено: ${item.name}`,
          description: `Надето на лису · кешбек +${foxCashbackFromEquipped(nextWardrobe.equipped)}%`,
          variant: "achievement",
        });
        get().evaluateAchievements();
        return { ok: true };
      },

      equipFoxItem: (slot, itemId) => {
        const s = get();
        const wardrobe = s.foxWardrobe ?? { owned: [], equipped: {} };
        if (itemId !== null && !wardrobe.owned.includes(itemId)) return;
        const equipped = { ...wardrobe.equipped };
        if (itemId === null) {
          delete equipped[slot];
        } else {
          const item = FOX_ITEMS_BY_ID[itemId];
          if (!item || item.slot !== slot) return;
          equipped[slot] = itemId;
        }
        set({
          foxWardrobe: { ...wardrobe, equipped },
        });
        get().evaluateAchievements();
      },

      foxCashbackPct: () =>
        foxCashbackFromEquipped(get().foxWardrobe?.equipped),

      claimChatRain: (dropId, amount) => {
        const s = get();
        const value = Math.floor(Number(amount));
        if (!dropId || !Number.isFinite(value) || value <= 0) {
          return { ok: false };
        }
        const claimed = s.claimedRainIds ?? [];
        if (claimed.includes(dropId)) {
          return { ok: false };
        }
        const balance = round2(s.balance + value);
        set({
          balance,
          claimedRainIds: [...claimed.slice(-39), dropId],
          transactions: [
            {
              id: rngUid("tx_"),
              type: "bonus" as const,
              amount: value,
              balanceAfter: balance,
              note: "Дождь монет в чате",
              createdAt: new Date().toISOString(),
            },
            ...s.transactions,
          ].slice(0, MAX_TX),
          activity: [
            {
              id: rngUid("act_"),
              kind: "deposit" as const,
              title: "Дождь монет от Лисы",
              detail: `+${value.toLocaleString("ru-RU")} L из чата зала`,
              createdAt: new Date().toISOString(),
            },
            ...s.activity,
          ].slice(0, MAX_ACTIVITY),
        });
        get().pushToast({
          title: `Дождь монет: +${value.toLocaleString("ru-RU")} L`,
          description: "Забрано из чата зала",
          variant: "deposit",
          icon: "Sparkles",
        });
        return { ok: true };
      },

      dailyReward: () => {
        const { daily } = get();
        const nextStreak = Math.min(30, daily.streak + 1);
        return Math.min(5000, 500 + (nextStreak - 1) * 180);
      },

      canClaimDaily: () => get().daily.lastClaim !== todayKey(),

      claimDaily: () => {
        const s = get();
        const today = todayKey();
        if (s.daily.lastClaim === today) return { ok: false };
        const sameDay = s.daily.lastClaim
          ? dayDiff(s.daily.lastClaim, today)
          : 999;
        const streak = sameDay === 1 ? s.daily.streak + 1 : 1;
        const amount = Math.min(5000, 500 + (streak - 1) * 180);
        set({
          balance: round2(s.balance + amount),
          daily: { lastClaim: today, streak, claims: s.daily.claims + 1 },
          xp: s.xp + 50,
          transactions: [
            {
              id: rngUid("tx_"),
              type: "bonus" as const,
              amount,
              balanceAfter: round2(s.balance + amount),
              note: `Ежедневный бонус · день ${streak}`,
              createdAt: new Date().toISOString(),
            },
            ...s.transactions,
          ].slice(0, MAX_TX),
          activity: [
            {
              id: rngUid("act_"),
              kind: "achievement" as const,
              title: "Ежедневный бонус получен",
              detail: `+${amount.toLocaleString("ru-RU")} · серия ${streak} дн.`,
              createdAt: new Date().toISOString(),
            },
            ...s.activity,
          ].slice(0, MAX_ACTIVITY),
        });
        get().pushToast({
          title: `Бонус дня: +${amount.toLocaleString("ru-RU")}`,
          description: `Серия ${streak} ${streak === 1 ? "день" : streak < 5 ? "дня" : "дней"}. Возвращайтесь завтра!`,
          variant: "deposit",
          icon: "Gift",
        });
        get().evaluateAchievements();
        return { ok: true, amount, streak };
      },

      claimableRakeback: () => {
        const s = get();
        const lvl = levelFromXp(s.xp).level;
        const tier = vipTierForLevel(lvl);
        const unclaimed = Math.max(
          0,
          s.stats.totalWagered - (s.rakebackClaimedWager ?? 0),
        );
        return Math.floor(unclaimed * tier.rakebackPct);
      },

      claimRakeback: () => {
        const s = get();
        const amount = s.claimableRakeback();
        if (amount < 1) return { ok: false, amount: 0 };
        const lvl = levelFromXp(s.xp).level;
        const tier = vipTierForLevel(lvl);
        const balance = round2(s.balance + amount);
        set({
          balance,
          rakebackClaimedWager: s.stats.totalWagered,
          transactions: [
            {
              id: rngUid("tx_"),
              type: "bonus" as const,
              amount,
              balanceAfter: balance,
              note: `VIP рейкбек · ${tier.name}`,
              createdAt: new Date().toISOString(),
            },
            ...s.transactions,
          ].slice(0, MAX_TX),
          activity: [
            {
              id: rngUid("act_"),
              kind: "achievement" as const,
              title: `VIP рейкбек (${tier.name})`,
              detail: `+${amount.toLocaleString("ru-RU")} монет зачислено на счёт`,
              createdAt: new Date().toISOString(),
            },
            ...s.activity,
          ].slice(0, MAX_ACTIVITY),
        });
        get().pushToast({
          title: `Рейкбек получен: +${amount.toLocaleString("ru-RU")}`,
          description: `Статус ${tier.name} · ${(tier.rakebackPct * 100).toFixed(1)}% с оборота`,
          variant: "deposit",
          icon: "Crown",
        });
        return { ok: true, amount };
      },

      toggleFavorite: (gameId) =>
        set((s) => ({
          favorites: s.favorites.includes(gameId)
            ? s.favorites.filter((g) => g !== gameId)
            : [gameId, ...s.favorites],
        })),

      pushRecent: (gameId) =>
        set((s) => ({
          recent: [gameId, ...s.recent.filter((g) => g !== gameId)].slice(0, 8),
        })),

      updateProfile: (patch) =>
        set((s) => ({ profile: { ...s.profile, ...patch } })),

      updateSettings: (patch) => {
        set((s) => ({ settings: { ...s.settings, ...patch } }));
        const merged = { ...get().settings, ...patch };
        configureSound({ enabled: merged.soundEnabled, volume: merged.volume });
        configureMusic({
          enabled: merged.musicEnabled ?? true,
          volume: merged.musicVolume ?? 0.35,
        });
        if (patch.accent) applyAccent(patch.accent);
        document.documentElement.dataset.motion = merged.reducedMotion
          ? "reduced"
          : "full";
      },

      resetAll: () => {
        const profile = defaultProfile();
        set({
          profile,
          balance: START_BALANCE,
          transactions: [
            {
              id: rngUid("tx_"),
              type: "bonus" as const,
              amount: START_BALANCE,
              balanceAfter: START_BALANCE,
              note: "Приветственный бонус",
              createdAt: new Date().toISOString(),
            },
          ],
          bets: [],
          stats: emptyStats(),
          favorites: ["plinko", "rocket", "slots-classic"],
          recent: [],
          xp: 0,
          achievements: {},
          daily: { lastClaim: null, streak: 0, claims: 0 },
          rakebackClaimedWager: 0,
          foxWardrobe: { owned: [], equipped: {} },
          hallJackpot: 148_500,
          claimedRainIds: [],
          fairNonce: 0,
          activity: [
            {
              id: rngUid("act_"),
              kind: "settings",
              title: "Прогресс сброшен",
              detail: "Начислен новый приветственный бонус",
              createdAt: new Date().toISOString(),
            },
          ],
          pending: {},
        });
        get().pushToast({
          title: "Прогресс сброшен",
          description: "Баланс восстановлен до 10 000 монет",
          variant: "info",
        });
      },

      // внутренний метод, вызывается после событий
      evaluateAchievements: () => {
        const s = get();
        const metrics: Record<string, number> = {
          gamesPlayed: s.stats.gamesPlayed,
          wins: s.stats.wins,
          deposits: s.transactions.filter((t) => t.type === "deposit").length,
          biggestWin: s.stats.biggestWin,
          totalWagered: s.stats.totalWagered,
          level: levelFromXp(s.xp).level,
          distinctGames: Object.keys(s.stats.perGame).length,
          dailyStreak: s.daily.streak,
          allGames: Object.keys(s.stats.perGame).filter((id) =>
            GAMES.some((g) => g.id === id),
          ).length,
          foxItems: s.foxWardrobe?.owned.length ?? 0,
          foxCashback: foxCashbackFromEquipped(s.foxWardrobe?.equipped),
        };
        const newly: string[] = [];
        ACHIEVEMENTS.forEach((a) => {
          if (s.achievements[a.id]) return;
          const value = metrics[a.metric] ?? 0;
          if (value >= a.goal) newly.push(a.id);
        });
        if (!newly.length) return;
        let xpGain = 0;
        let reward = 0;
        const unlocked = { ...s.achievements };
        const activity = [...s.activity];
        newly.forEach((id) => {
          const a = ACHIEVEMENTS.find((x) => x.id === id)!;
          unlocked[id] = new Date().toISOString();
          xpGain += a.xp;
          reward += a.reward;
          activity.unshift({
            id: rngUid("act_"),
            kind: "achievement" as const,
            title: `Достижение: ${a.title}`,
            detail: `+${a.reward.toLocaleString("ru-RU")} монет · +${a.xp} XP`,
            createdAt: new Date().toISOString(),
          });
        });
        const balance = round2(s.balance + reward);
        set({
          achievements: unlocked,
          xp: s.xp + xpGain,
          balance,
          activity: activity.slice(0, MAX_ACTIVITY),
          transactions: [
            {
              id: rngUid("tx_"),
              type: "achievement" as const,
              amount: reward,
              balanceAfter: balance,
              note: `Достижения: ${newly.map((id) => ACHIEVEMENTS.find((a) => a.id === id)!.title).join(", ")}`,
              createdAt: new Date().toISOString(),
            },
            ...s.transactions,
          ].slice(0, MAX_TX),
        });
        newly.forEach((id) => {
          const a = ACHIEVEMENTS.find((x) => x.id === id)!;
          get().pushToast({
            title: `Достижение: ${a.title}`,
            description: `+${a.reward.toLocaleString("ru-RU")} монет`,
            variant: "achievement",
            icon: a.icon,
          });
        });
      },
    }),
    {
      name: "lumen.casino.v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => {
        const { toasts, hydrated, pending, ...rest } = s;
        return rest;
      },
      onRehydrateStorage: () => (state) => {
        useStore.setState({ hydrated: true });
        // Незавершённые ставки (перезагрузка/закрытие вкладки во время раунда)
        // возвращаются на баланс, чтобы монеты не «зависали».
        refundOpenPending(useStore);
        if (state) {
          const musicEnabled = state.settings.musicEnabled ?? true;
          const musicVolume = state.settings.musicVolume ?? 0.35;
          if (
            state.settings.musicEnabled === undefined ||
            state.settings.musicVolume === undefined ||
            !state.foxWardrobe ||
            state.hallJackpot === undefined ||
            !state.claimedRainIds ||
            state.fairNonce === undefined
          ) {
            useStore.setState({
              settings: { ...state.settings, musicEnabled, musicVolume },
              foxWardrobe: state.foxWardrobe ?? { owned: [], equipped: {} },
              hallJackpot: state.hallJackpot ?? 148_500,
              claimedRainIds: state.claimedRainIds ?? [],
              fairNonce: state.fairNonce ?? 0,
            });
          }
          configureSound({
            enabled: state.settings.soundEnabled,
            volume: state.settings.volume,
          });
          configureMusic({
            enabled: musicEnabled,
            volume: musicVolume,
          });
          applyAccent(state.settings.accent);
          document.documentElement.dataset.motion = state.settings.reducedMotion
            ? "reduced"
            : "full";
        }
      },
    },
  ),
);

export type StoreState = State;

/* ---------- селекторы ---------- */
export const useBalance = () => useStore((s) => s.balance);
export const useLevel = () => useStore((s) => levelFromXp(s.xp));
export const useFavorites = () => useStore((s) => s.favorites);
export const useSettings = () => useStore((s) => s.settings);

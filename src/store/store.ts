import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  ActiveRound,
  ActivityItem,
  BetOutcome,
  BetRecord,
  Profile,
  Settings,
  Stats,
  Transaction,
} from "@/types";
import { ACHIEVEMENTS, levelFromXp } from "@/data/achievements";
import { GAMES, GAMES_BY_ID } from "@/data/games";
import { randomHex, uid as rngUid } from "@/lib/rng";
import { configureSound } from "@/lib/sound";
import { applyAccent, normalizeBrand } from "@/lib/theme";
import { liveFeed } from "@/lib/liveFeed";
import {
  addMoney,
  clampMoney,
  compareMoney,
  mulMoney,
  round2,
  subMoney,
} from "@/lib/money";
import {
  classifyOutcome,
  decideRound,
  isInteractiveGame,
} from "@/lib/roundPolicy";
import type { SettlementDecision } from "@/types";

export const START_BALANCE = 10_000;
const MAX_TX = 400;
const MAX_BETS = 600;
const MAX_ACTIVITY = 150;
/** Версия схемы persist: v2 добавила activeRounds, pushes, clientSeed, nonce. */
export const STORE_VERSION = 3;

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

export interface StartBetOptions {
  /** instant — исход известен до анимации; interactive — раунд ведёт игрок. */
  kind?: "instant" | "interactive";
  /** Исход, известный заранее (для instant-игр). */
  outcome?: {
    payout: number;
    multiplier: number;
    meta?: Record<string, string | number>;
  };
  /** Данные для возобновления интерактивного раунда. */
  resume?: ActiveRound["resume"];
  /** Показывать тост при отказе (по умолчанию — да). */
  silent?: boolean;
}

export interface StartBetResult {
  ok: boolean;
  betId?: string;
  error?: string;
  /** Нормализованная ставка, которая реально списана. */
  stake?: number;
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
  activity: ActivityItem[];
  settings: Settings;
  /** Открытые раунды: переживают перезагрузку и сверяются при старте. */
  activeRounds: Record<string, ActiveRound>;
  /** Устаревшее зеркало для обратной совместимости кода игр. */
  pending: Record<string, ActiveRound>;
  toasts: Toast[];
  hydrated: boolean;
  lastFaucet: number;

  // wallet
  deposit: (amount: number, note?: string) => void;
  setBalance: (amount: number) => void;
  normalizeStake: (gameId: string, stake: number, balance?: number) => number;
  startBet: (
    gameId: string,
    stake: number,
    options?: StartBetOptions,
  ) => StartBetResult;
  finishBet: (
    betId: string,
    result: {
      payout: number;
      multiplier: number;
      meta?: Record<string, string | number>;
    },
  ) => void;
  refundBet: (betId: string, note?: string) => void;
  updateRound: (betId: string, patch: Partial<ActiveRound>) => void;
  reconcileOpenRounds: () => {
    settled: number;
    refunded: number;
    resumed: SettlementDecision[];
  };
  getActiveRound: (gameId: string) => ActiveRound | undefined;

  // meta
  claimDaily: () => {
    ok: boolean;
    amount?: number;
    streak?: number;
    nextIn?: number;
  };
  faucet: () => {
    ok: boolean;
    amount?: number;
    nextIn?: number;
    error?: string;
  };
  canClaimFaucet: () => boolean;
  faucetCooldownLeft: () => number;
  dailyReward: () => number;
  canClaimDaily: () => boolean;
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
  pushes: 0,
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
  accent: "indigo",
  reducedMotion: false,
  compact: false,
  hideBalance: false,
  autoCashoutRocket: null,
  clientSeed: randomHex(8),
  nonce: 0,
});

/**
 * Кран: сумма растёт с уровнем, кулдаун сокращается, если игрок на мели.
 * Награда считается от уровня, а не константой, чтобы возврат в игру был
 * осмысленным и после долгой сессии.
 */
export const FAUCET_BASE = 500;
export const FAUCET_MAX = 2500;
export const FAUCET_COOLDOWN = 3 * 60 * 1000;
export const FAUCET_FAST_COOLDOWN = 30 * 1000;
export const FAUCET_FAST_THRESHOLD = 10;

function faucetCooldownFor(balance: number): number {
  return balance < FAUCET_FAST_THRESHOLD ? FAUCET_FAST_COOLDOWN : FAUCET_COOLDOWN;
}

function faucetAmountFor(level: number): number {
  return Math.min(FAUCET_MAX, FAUCET_BASE + 50 * Math.max(0, level - 1));
}

/** Минимальная ставка платформы — используется как запасное значение. */
export const ABSOLUTE_MIN_STAKE = 10;
/** Максимальная ставка, если игра не задаёт свою. */
export const ABSOLUTE_MAX_STAKE = 1_000_000;

/**
 * Базовый id игры: «blackjack:double» → «blackjack».
 * Служебные суффиксы нужны играм с отдельной активной ставкой (удвоение).
 */
export function baseGameId(gameId: string): string {
  const index = gameId.indexOf(":");
  return index === -1 ? gameId : gameId.slice(0, index);
}

/**
 * Нормализация ставки: целые монеты в пределах [minBet, maxBet] и баланса.
 * Баланс не ограничивает снизу — иначе при балансе меньше минимума ставка
 * превращалась бы в 0 и игрок не получал понятной ошибки.
 */
export function normalizeStakeValue(
  gameId: string,
  stake: number,
  balance: number,
): number {
  const game = GAMES_BY_ID[baseGameId(gameId)];
  const min = game?.minBet ?? ABSOLUTE_MIN_STAKE;
  const tableMax = game?.maxBet ?? ABSOLUTE_MAX_STAKE;
  void balance;
  const raw = Number(stake);
  const safe = Number.isFinite(raw) ? Math.round(raw) : min;
  const cents = Math.min(Math.round(tableMax * 100), Math.max(Math.round(min * 100), Math.round(safe * 100)));
  return cents / 100;
}

/**
 * Ставка, которую реально можно списать при текущем балансе.
 * Отличается от нормализации тем, что учитывает баланс — нужна панели ставок,
 * чтобы кнопки MAX/½ не предлагали сумму больше баланса.
 */
export function affordableStake(
  gameId: string,
  stake: number,
  balance: number,
): number {
  const normalized = normalizeStakeValue(gameId, stake, balance);
  const game = GAMES_BY_ID[baseGameId(gameId)];
  const min = game?.minBet ?? ABSOLUTE_MIN_STAKE;
  const available = Math.floor(Math.max(0, Number.isFinite(balance) ? balance : 0));
  if (available < min) return 0;
  return Math.min(normalized, available);
}

/** Единая классификация: совместимый адаптер вокруг classifyOutcome. */
function outcomeOf(stake: number, payout: number): BetOutcome {
  return classifyOutcome(stake, payout);
}

const useStoreBase = create<State>()(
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
      favorites: ["plinko", "rocket", "slots-lucky777"],
      recent: [],
      xp: 0,
      achievements: {},
      daily: { lastClaim: null, streak: 0, claims: 0 },
      lastFaucet: 0,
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
      activeRounds: {},
      pending: {},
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
          const balance = addMoney(s.balance, value);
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

      normalizeStake: (gameId, stake, balance) =>
        affordableStake(
          gameId,
          stake,
          Number.isFinite(balance) ? (balance as number) : get().balance,
        ),

      getActiveRound: (gameId) =>
        Object.values(get().activeRounds).find((r) => r.gameId === gameId),

      startBet: (gameId, stake, options) => {
        const s = get();
        const game = GAMES_BY_ID[gameId];
        const kind: "instant" | "interactive" =
          options?.kind ?? (isInteractiveGame(gameId) ? "interactive" : "instant");
        const silent = options?.silent ?? false;

        // Игры с суффиксом («blackjack:double») — это та же игра, но со своей
        // активной ставкой; сравниваем по точному ключу gameId.
        if (Object.values(s.activeRounds).some((r) => r.gameId === gameId)) {
          if (!silent)
            get().pushToast({
              title: "Раунд уже идёт",
              description: "Завершите текущий раунд, чтобы поставить снова",
              variant: "info",
            });
          return { ok: false, error: "Раунд уже идёт" };
        }

        const amount = normalizeStakeValue(gameId, stake, s.balance);
        if (!Number.isFinite(amount) || amount <= 0) {
          if (!silent)
            get().pushToast({
              title: "Некорректная ставка",
              description: "Введите сумму больше нуля",
              variant: "lose",
            });
          return { ok: false, error: "Некорректная ставка" };
        }
        if (game && amount < game.minBet) {
          if (!silent)
            get().pushToast({
              title: "Слишком маленькая ставка",
              description: `Минимум для «${game.nameRu}» — ${game.minBet.toLocaleString("ru-RU")} монет`,
              variant: "info",
            });
          return { ok: false, error: "Ставка ниже минимума" };
        }
        if (compareMoney(s.balance, amount) < 0) {
          if (!silent)
            get().pushToast({
              title: "Недостаточно монет",
              description: "Пополните баланс или заберите кран спасения",
              variant: "lose",
            });
          return { ok: false, error: "Недостаточно монет" };
        }

        const betId = rngUid("bet_");
        const createdAt = new Date().toISOString();
        const balance = subMoney(s.balance, amount);
        const tx: Transaction = {
          id: rngUid("tx_"),
          type: "bet",
          amount: -amount,
          balanceAfter: balance,
          note: `Ставка · ${game?.name ?? gameId}`,
          gameId,
          createdAt,
        };
        const round: ActiveRound = {
          betId,
          gameId,
          stake: amount,
          createdAt,
          kind,
          ...(options?.outcome ? { outcome: options.outcome } : {}),
          ...(options?.resume ? { resume: options.resume } : {}),
        };
        set({
          balance,
          transactions: [tx, ...s.transactions].slice(0, MAX_TX),
          activeRounds: { ...s.activeRounds, [betId]: round },
          pending: { ...s.activeRounds, [betId]: round },
        });
        return { ok: true, betId, stake: amount };
      },

      finishBet: (betId, result) => {
        const s = get();
        const round = s.activeRounds[betId] ?? s.pending[betId];
        if (!round) return;
        // Идемпотентность: закрытая ставка не рассчитывается повторно
        if (!s.activeRounds[betId]) return;

        const payout = round2(Math.max(0, Number.isFinite(result.payout) ? result.payout : 0));
        const multiplier = Number.isFinite(result.multiplier)
          ? Math.max(0, result.multiplier)
          : 0;
        const outcome = outcomeOf(round.stake, payout);
        const won = outcome === "win";
        const game = GAMES_BY_ID[round.gameId];
        const winAmount = payout;
        const restRounds = { ...s.activeRounds };
        delete restRounds[betId];
        const restPending = { ...s.pending };
        delete restPending[betId];

        let balanceAfter = s.balance;
        set((st) => {
          balanceAfter = addMoney(st.balance, payout);
          const transactions = [...st.transactions];
          if (payout > 0) {
            const winTx: Transaction = {
              id: rngUid("tx_"),
              type: "win",
              amount: payout,
              balanceAfter,
              note: `Выигрыш · ${game?.name ?? round.gameId} (${multiplier.toFixed(2)}×)`,
              gameId: round.gameId,
              createdAt: new Date().toISOString(),
            };
            transactions.unshift(winTx);
          }

          const perGameEntry = st.stats.perGame[round.gameId] ?? {
            plays: 0,
            wins: 0,
            pushes: 0,
            wagered: 0,
            won: 0,
          };
          const dayKey = todayKey();
          const dayEntry = st.stats.daily[dayKey] ?? {
            wagered: 0,
            won: 0,
            plays: 0,
          };
          // Ничья не рвёт серию и не считается поражением
          const streak =
            outcome === "win"
              ? st.stats.currentStreak + 1
              : outcome === "push"
                ? st.stats.currentStreak
                : 0;

          const livePlayer = st.profile;
          liveFeed.reportUserBet({
            gameId: round.gameId,
            amount: round.stake,
            multiplier,
            payout,
            player: livePlayer?.nickname ?? "Вы",
            avatar: livePlayer?.avatar ?? "🦊",
          });

          const bet: BetRecord = {
            id: betId,
            gameId: round.gameId,
            gameName: game?.nameRu ?? round.gameId,
            stake: round.stake,
            payout,
            multiplier,
            won,
            outcome,
            createdAt: new Date().toISOString(),
            meta: result.meta,
          };

          const xpGain =
            Math.max(3, Math.round(round.stake / 40)) +
            (won ? Math.max(5, Math.round(winAmount / 120)) : 0);

          return {
            balance: balanceAfter,
            xp: st.xp + xpGain,
            transactions: transactions.slice(0, MAX_TX),
            bets: [bet, ...st.bets].slice(0, MAX_BETS),
            activeRounds: restRounds,
            pending: restPending,
            stats: {
              ...st.stats,
              gamesPlayed: st.stats.gamesPlayed + 1,
              wins: st.stats.wins + (outcome === "win" ? 1 : 0),
              losses: st.stats.losses + (outcome === "loss" ? 1 : 0),
              pushes: st.stats.pushes + (outcome === "push" ? 1 : 0),
              totalWagered: addMoney(st.stats.totalWagered, round.stake),
              totalWon: addMoney(st.stats.totalWon, payout),
              biggestWin: Math.max(st.stats.biggestWin, payout),
              biggestMultiplier: Math.max(st.stats.biggestMultiplier, multiplier),
              netProfit: round2(st.stats.netProfit + payout - round.stake),
              currentStreak: streak,
              longestStreak: Math.max(st.stats.longestStreak, streak),
              perGame: {
                ...st.stats.perGame,
                [round.gameId]: {
                  plays: perGameEntry.plays + 1,
                  wins: perGameEntry.wins + (outcome === "win" ? 1 : 0),
                  pushes: (perGameEntry.pushes ?? 0) + (outcome === "push" ? 1 : 0),
                  wagered: addMoney(perGameEntry.wagered, round.stake),
                  won: addMoney(perGameEntry.won, payout),
                },
              },
              daily: {
                ...st.stats.daily,
                [dayKey]: {
                  wagered: addMoney(dayEntry.wagered, round.stake),
                  won: addMoney(dayEntry.won, payout),
                  plays: dayEntry.plays + 1,
                },
              },
            },
          };
        });

        // Награды за ВСЕ пройденные уровни, а не только за последний
        const beforeLevel = levelFromXp(s.xp).level;
        const afterLevel = levelFromXp(get().xp).level;
        if (afterLevel > beforeLevel) {
          let totalReward = 0;
          for (let lvl = beforeLevel + 1; lvl <= afterLevel; lvl++) {
            totalReward += lvl * 750;
            get().addActivity(
              "level",
              `Новый уровень: ${lvl}`,
              `Награда ${(lvl * 750).toLocaleString("ru-RU")} монет`,
            );
          }
          get().deposit(totalReward, `Награда за уровни ${beforeLevel + 1}–${afterLevel}`);
          get().pushToast({
            title:
              afterLevel - beforeLevel > 1
                ? `Уровни ${beforeLevel + 1}–${afterLevel}!`
                : `Уровень ${afterLevel}!`,
            description: `Награда: ${totalReward.toLocaleString("ru-RU")} монет`,
            variant: "level",
            icon: "TrendingUp",
          });
        }

        get().evaluateAchievements();
      },

      updateRound: (betId, patch) => {
        const s = get();
        const round = s.activeRounds[betId];
        if (!round) return;
        const updated: ActiveRound = { ...round, ...patch, betId: round.betId };
        set({
          activeRounds: { ...s.activeRounds, [betId]: updated },
          pending: { ...s.activeRounds, [betId]: updated },
        });
      },

      refundBet: (betId, note = "Возврат ставки") => {
        const s = get();
        const round = s.activeRounds[betId] ?? s.pending[betId];
        if (!round) return;
        const restRounds = { ...s.activeRounds };
        delete restRounds[betId];
        const restPending = { ...s.pending };
        delete restPending[betId];
        const balance = addMoney(s.balance, round.stake);
        set({
          balance,
          activeRounds: restRounds,
          pending: restPending,
          transactions: [
            {
              id: rngUid("tx_"),
              type: "refund" as const,
              amount: round.stake,
              balanceAfter: balance,
              note,
              gameId: round.gameId,
              createdAt: new Date().toISOString(),
            },
            ...s.transactions,
          ].slice(0, MAX_TX),
        });
      },

      reconcileOpenRounds: () => {
        const s = get();
        const rounds = Object.values(s.activeRounds);
        if (!rounds.length) return { settled: 0, refunded: 0, resumed: [] };
        let settled = 0;
        let refunded = 0;
        const resumed: SettlementDecision[] = [];
        rounds.forEach((round) => {
          const decision = decideRound(round);
          if (decision.kind === "settle") {
            get().finishBet(decision.betId, {
              payout: decision.payout,
              multiplier: decision.multiplier,
              meta: { ...(decision.meta ?? {}), recovered: 1 },
            });
            settled += 1;
          } else if (decision.kind === "refund") {
            get().refundBet(
              decision.betId,
              `Возврат незавершённой ставки · ${GAMES_BY_ID[decision.gameId]?.name ?? decision.gameId}`,
            );
            refunded += 1;
          } else {
            resumed.push(decision);
          }
        });
        return { settled, refunded, resumed };
      },

      faucet: () => {
        const state = get();
        const level = levelFromXp(state.xp).level;
        const amount = faucetAmountFor(level);
        const cooldown = faucetCooldownFor(state.balance);
        const left = Math.max(0, state.lastFaucet + cooldown - Date.now());
        if (left > 0) {
          return { ok: false, error: "Кран ещё остывает", nextIn: left };
        }
        if (state.balance > 1000) {
          return {
            ok: false,
            error: "Кран доступен при балансе до 1 000 монет",
          };
        }
        const balance = addMoney(
          Number.isFinite(state.balance) ? Math.max(0, state.balance) : 0,
          amount,
        );
        get().pushToast({
          title: `Кран: +${amount} монет`,
          description: "Пополняйте сколько нужно — валюта виртуальная",
          variant: "deposit",
          amount,
        });
        set((s) => ({
          balance,
          lastFaucet: Date.now(),
          transactions: [
            {
              id: rngUid("tx_"),
              type: "bonus" as const,
              amount,
              balanceAfter: balance,
              note: "Кран спасения",
              createdAt: new Date().toISOString(),
            },
            ...s.transactions,
          ].slice(0, MAX_TX),
        }));
        get().addActivity("deposit", "Кран спасения", `+${amount} монет`);
        return { ok: true, amount };
      },

      canClaimFaucet: () => {
        const state = get();
        const cooldown = faucetCooldownFor(state.balance);
        return state.lastFaucet + cooldown <= Date.now() && state.balance <= 1000;
      },

      faucetCooldownLeft: () => {
        const state = get();
        return Math.max(
          0,
          state.lastFaucet + faucetCooldownFor(state.balance) - Date.now(),
        );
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
        const balance = addMoney(s.balance, amount);
        set({
          balance,
          daily: { lastClaim: today, streak, claims: s.daily.claims + 1 },
          xp: s.xp + 50,
          transactions: [
            {
              id: rngUid("tx_"),
              type: "bonus" as const,
              amount,
              balanceAfter: balance,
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
          favorites: ["plinko", "rocket", "slots-lucky777"],
          recent: [],
          xp: 0,
          achievements: {},
          daily: { lastClaim: null, streak: 0, claims: 0 },
          lastFaucet: 0,
          activity: [
            {
              id: rngUid("act_"),
              kind: "settings",
              title: "Прогресс сброшен",
              detail: "Начислен новый приветственный бонус",
              createdAt: new Date().toISOString(),
            },
          ],
          activeRounds: {},
          pending: {},
          settings: { ...get().settings, nonce: 0 },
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
          const a = ACHIEVEMENTS.find((x) => x.id === id);
          if (!a) return;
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
        const balance = addMoney(s.balance, reward);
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
              note: `Достижения: ${newly
                .map((id) => ACHIEVEMENTS.find((a) => a.id === id)?.title)
                .filter(Boolean)
                .join(", ")}`,
              createdAt: new Date().toISOString(),
            },
            ...s.transactions,
          ].slice(0, MAX_TX),
        });
        newly.forEach((id) => {
          const a = ACHIEVEMENTS.find((x) => x.id === id);
          if (!a) return;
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
      version: STORE_VERSION,
      storage: createJSONStorage(() => localStorage),
      /**
       * activeRounds СОХРАНЯЮТСЯ: именно из них после перезагрузки
       * восстанавливаются раунды и выплачиваются известные исходы.
       */
      partialize: (s) => {
        const { toasts, hydrated, pending, ...rest } = s;
        return rest;
      },
      migrate: (persisted, version) => {
        const state = (persisted ?? {}) as Partial<State> & {
          pending?: Record<string, ActiveRound>;
          stats?: Partial<Stats>;
        };
        if (version < 2) {
          const stats = state.stats;
          if (stats) {
            stats.pushes = stats.pushes ?? 0;
            Object.keys(stats.perGame ?? {}).forEach((id) => {
              const entry = stats.perGame![id];
              if (entry && typeof entry.pushes !== "number") entry.pushes = 0;
            });
          }
          // Открытые ставки старой схемы переносим в activeRounds
          const legacy = state.pending ?? {};
          const migrated: Record<string, ActiveRound> = {};
          Object.values(legacy).forEach((round) => {
            if (!round) return;
            migrated[round.betId] = {
              betId: round.betId,
              gameId: round.gameId,
              stake: round.stake,
              createdAt: round.createdAt,
              kind: isInteractiveGame(round.gameId as string)
                ? "interactive"
                : "instant",
            };
          });
          state.activeRounds = migrated;
          state.settings = {
            ...defaultSettings(),
            ...(state.settings ?? {}),
          };
          delete state.pending;
        }
        state.settings = {
          ...defaultSettings(),
          ...(state.settings ?? {}),
        };
        // Старые акценты (jade/ruby/…) переводим в новую brand-тему: иначе
        // победа стала бы красной после выбора «Рубина».
        state.settings.accent = normalizeBrand(state.settings.accent);
        if (!state.settings.clientSeed) {
          state.settings.clientSeed = randomHex(8);
        }
        state.settings.nonce = state.settings.nonce ?? 0;
        if (version < 3) {
          /*
           * Колесо переработано в европейскую рулетку. Прогресс не теряем:
           * статистика, избранное и «недавние» переносятся на новый id,
           * старые записи истории продолжают открываться по алиасу.
           */
          const stats = state.stats ?? emptyStats();
          const legacy = stats.perGame?.wheel;
          if (legacy) {
            const target = stats.perGame.roulette ?? {
              plays: 0,
              wins: 0,
              pushes: 0,
              wagered: 0,
              won: 0,
            };
            stats.perGame.roulette = {
              plays: target.plays + legacy.plays,
              wins: target.wins + legacy.wins,
              pushes: target.pushes + legacy.pushes,
              wagered: target.wagered + legacy.wagered,
              won: target.won + legacy.won,
            };
            delete stats.perGame.wheel;
          }
          // Открытый раунд колеса закрывается как есть: исход и ставка
          // сохранены, поэтому выплата произойдёт по правилам прежнего раунда.
          state.favorites = Array.from(
            new Set((state.favorites ?? []).map((id) => (id === "wheel" ? "roulette" : id))),
          );
          state.recent = Array.from(
            new Set((state.recent ?? []).map((id) => (id === "wheel" ? "roulette" : id))),
          );
        }
        state.stats = { ...emptyStats(), ...(state.stats ?? {}) };
        return state as State;
      },
      onRehydrateStorage: () => (state) => {
        useStore.setState({ hydrated: true });
        // Сверка открытых раундов: выплата известных исходов, возврат только
        // для раундов, где игрок не видел ни одного результата.
        try {
          useStore.getState().reconcileOpenRounds();
        } catch {
          // повреждённые данные не должны блокировать запуск приложения
          useStore.setState({ activeRounds: {}, pending: {} });
        }
        if (state) {
          configureSound({
            enabled: state.settings.soundEnabled,
            volume: state.settings.volume,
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

export const useStore = useStoreBase;

/**
 * Совместимый алиас старого API: сверка открытых раундов.
 * Возвращает сумму реально возвращённых денег (как раньше refundOpenPending).
 */
export function refundOpenPending(api: {
  getState: () => State;
  setState: (partial: Partial<State>) => void;
}): number {
  const before = api.getState().balance;
  api.getState().reconcileOpenRounds();
  const after = api.getState().balance;
  return round2(after - before);
}

export type StoreState = State;

/* ---------- селекторы ---------- */
export const useBalance = () => useStore((s) => s.balance);
export const useLevel = () => useStore((s) => levelFromXp(s.xp));
export const useFavorites = () => useStore((s) => s.favorites);
export const useSettings = () => useStore((s) => s.settings);
export const useActiveRounds = () => useStore((s) => s.activeRounds);
export { mulMoney, round2 };

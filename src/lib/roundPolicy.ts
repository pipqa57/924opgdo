/**
 * Политика сверки незакрытых раундов после перезагрузки/закрытия вкладки.
 * Вынесена в отдельный модуль: стор импортирует её, а тесты могут проверять
 * правила без localStorage и без React.
 */

import type { ActiveRound, SettlementDecision } from "@/types";

/**
 * Игры, чей исход определяется до анимации. Если такой раунд уже
 * сформировал outcome — после перезагрузки он ДОЛЖЕН быть выплачен
 * по сохранённому исходу, возврат ставки был бы подарком игроку.
 */
export const INSTANT_GAMES = new Set([
  "plinko",
  "roulette", // переработанное колесо с идентичным правилом мгновенного исхода
  "keno",
  "dice",
  "limbo",
  "baccarat",
  "slots-classic",
  "slots-fruit",
  "slots-diamond",
  "slots-neon",
  "slots-lucky777",
  "slots-mega",
  "coinflip",
]);

/** Игры, которые продолжаются действиями игрока (ставка «висит» живой). */
export const INTERACTIVE_GAMES = new Set([
  "mines",
  "blackjack",
  "rocket",
  "hilo",
  "tower",
]);

/** Игра интерактивная? */
export function isInteractiveGame(gameId: string): boolean {
  return INTERACTIVE_GAMES.has(gameId);
}

/**
 * Что делать с открытым раундом.
 *
 * 1. Уже есть outcome (исход был известен до анимации) → выплатить по нему.
 * 2. Раунд интерактивный и есть resume → возобновить (решает вызывающая игра).
 * 3. Интерактивный, но resume пуст и игрок ничего не видел → возврат.
 * 4. Любой другой случай без исхода → возврат: ничего не было видно.
 */
export function decideRound(round: ActiveRound): SettlementDecision {
  if (round.outcome && Number.isFinite(round.outcome.payout)) {
    return {
      kind: "settle",
      betId: round.betId,
      gameId: round.gameId,
      stake: round.stake,
      payout: Math.max(0, round.outcome.payout),
      multiplier: Math.max(0, round.outcome.multiplier),
      meta: round.outcome.meta,
      reason: "outcome",
    };
  }
  if (round.kind === "interactive" && round.resume) {
    return {
      kind: "resume",
      betId: round.betId,
      gameId: round.gameId,
      stake: round.stake,
      resume: round.resume,
      reason: "resume",
    };
  }
  return {
    kind: "refund",
    betId: round.betId,
    gameId: round.gameId,
    stake: round.stake,
    reason: "refund",
  };
}

/** Итог раунда для статистики: три исхода вместо двух. */
export type RoundOutcome = "win" | "push" | "loss";

/**
 * Классификация результата.
 * • push — выплата равна ставке (ничья в Blackjack/Baccarat, 1.00×);
 * • win — выплата больше ставки;
 * • loss — выплата меньше ставки (включая ноль).
 * Внимание: «выигрыш» не может быть определён только по `payout > 0` —
 * частичная выплата меньше ставки остаётся поражением.
 */
export function classifyOutcome(stake: number, payout: number): RoundOutcome {
  const s = Math.round((Number.isFinite(stake) ? Math.max(0, stake) : 0) * 100);
  const p = Math.round((Number.isFinite(payout) ? Math.max(0, payout) : 0) * 100);
  if (p === s && s > 0) return "push";
  return p > s ? "win" : "loss";
}

/**
 * Раунд рулетки без UI.
 *
 * Вынесено отдельно, чтобы компонент не содержал расчётов: и экран, и тесты
 * используют один и тот же путь «выбрать число → посчитать выплату».
 *
 * Порядок фиксации исхода важен: результат определяется CSPRNG ДО списания
 * ставки и сохраняется в активном раунде. Если вкладку закрыть во время
 * вращения, сверка после перезагрузки выплатит уже известный результат,
 * и «перезагрузиться, чтобы вернуть ставку» не получится.
 */

import { randomInt } from "@/lib/rng";
import {
  WHEEL_SEQUENCE,
  numberAtIndex,
  roundPayout,
  totalStake,
  type RouletteBet,
} from "@/lib/roulette";

export interface RouletteRound {
  /** Победивший сектор на колесе. */
  index: number;
  /** Выпавшее число. */
  number: number;
  /** Суммарная выплата по всем ставкам (0 — проигрыш). */
  payout: number;
  /** Выплата / сумма ставок, округлённая до сотых. */
  multiplier: number;
  /** Сумма всех ставок раунда. */
  stake: number;
}

/**
 * Определяет исход раунда. `pick` подменяется в тестах, чтобы проверить
 * конкретные числа вместо случайных.
 */
export function initRouletteRound(
  bets: RouletteBet[],
  pick: (maxExclusive: number) => number = randomInt,
): RouletteRound {
  const index = Math.abs(pick(WHEEL_SEQUENCE.length)) % WHEEL_SEQUENCE.length;
  const number = numberAtIndex(index);
  const stake = totalStake(bets);
  const payout = roundPayout(bets, number);
  const multiplier = stake > 0 ? Math.round((payout / stake) * 100) / 100 : 0;
  return { index, number, payout, multiplier, stake };
}

/** Выплата по готовому набору ставок для выпавшего числа. */
export function payoutForSpin(bets: RouletteBet[], number: number): number {
  return roundPayout(bets, number);
}

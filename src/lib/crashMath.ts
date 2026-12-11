/**
 * Физика и математика раунда «Ракетка» (Crash).
 *
 * Множитель растёт по экспоненте с мягким стартом:
 *
 *     M(t) = e^(0.06 · t^1.28)
 *
 * • до 2.00× множитель доходит примерно за 7 секунд — интрига сохраняется;
 * • после 10× ускорение становится взрывным;
 * • 100× достигается примерно на 23-й секунде.
 *
 * Обратная функция позволяет мгновенно узнать, сколько секунд проживёт раунд
 * с заданной точкой краша — она нужна движку, восстановлению после перезагрузки
 * и предпросмотру в интерфейсе.
 */

/** Коэффициент скорости роста. */
export const CRASH_GROWTH = 0.06;
/** Степень кривой: >1 даёт «медленный старт, быстрый финиш». */
export const CRASH_EXPONENT = 1.28;
/** Дом. преимущество 3%: P(crash ≥ x) = 0.97 / x. */
export const HOUSE_EDGE = 0.03;

const MIN_MULTIPLIER = 1;

/** Множитель в момент времени t (секунды от старта раунда). */
export function multiplierAt(seconds: number): number {
  if (!Number.isFinite(seconds) || seconds <= 0) return MIN_MULTIPLIER;
  return Math.exp(CRASH_GROWTH * Math.pow(seconds, CRASH_EXPONENT));
}

/** Сколько секунд нужно, чтобы множитель достиг значения m. */
export function timeForMultiplier(multiplier: number): number {
  if (!Number.isFinite(multiplier) || multiplier <= 1) return 0;
  return Math.pow(Math.log(multiplier) / CRASH_GROWTH, 1 / CRASH_EXPONENT);
}

/**
 * Время полёта для конкретной точки краша.
 * Нижняя граница 0.24 с — раунд не должен «схлопываться» мгновенно на 1.00×.
 */
export function flightDuration(crash: number): number {
  return Math.max(0.24, timeForMultiplier(Math.max(1, crash)));
}

/** Вероятность того, что раунд доживёт до множителя m. */
export function surviveChance(multiplier: number): number {
  if (!Number.isFinite(multiplier) || multiplier <= 1) return 1;
  return Math.min(1, (1 - HOUSE_EDGE) / multiplier);
}

/** Честный множитель выплаты для целевого m (с учётом дом. преимущества). */
export function fairMultiplier(multiplier: number): number {
  return (1 - HOUSE_EDGE) / Math.max(1, multiplier);
}

/** Округление вниз до копеек — игрок никогда не получает больше, чем видел. */
export function floorMultiplier(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.max(1.01, Math.floor(value * 100) / 100);
}

/**
 * Множитель для расчёта выплаты. Отличается от floorMultiplier только
 * защитным значением по умолчанию: для «мусорного» входа это 1.01×,
 * а не 1.00× — выигрыш не может быть меньше минимального шага.
 */
export function payoutMultiplier(value: number): number {
  if (!Number.isFinite(value)) return 1.01;
  return Math.max(1.01, Math.floor(value * 100) / 100);
}

/** Ожидаемая выплата по текущей ставке. Никогда не NaN и не отрицательная. */
export function potentialPayout(stake: number, multiplier: number): number {
  const safeStake = Number.isFinite(stake) ? Math.max(0, stake) : 0;
  return Math.round(safeStake * payoutMultiplier(multiplier) * 100) / 100;
}

/** Цвет множителя для «плашек» истории и таблиц. */
export function multiplierTone(multiplier: number): "hot" | "warm" | "cold" {
  if (multiplier >= 10) return "hot";
  if (multiplier >= 2) return "warm";
  return "cold";
}

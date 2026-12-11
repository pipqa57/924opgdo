/**
 * Денежная арифметика платформы.
 *
 * Виртуальные монеты хранятся как дробные числа с двумя знаками, но все
 * операции идут через целые «центы» (coins × 100). Это убирает дрейф
 * float: 10 000 ставок по 0.01 не дают расхождения в копейку.
 */

/** Перевод в целые центы. Нечисловой вход даёт 0, а не NaN. */
export function toCents(value: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100);
}

/** Обратный перевод: целые центы → монеты с двумя знаками. */
export function fromCents(cents: number): number {
  if (!Number.isFinite(cents)) return 0;
  return Math.round(cents) / 100;
}

/** Округление суммы до копеек (совместимо со старым round2). */
export function round2(value: number): number {
  return fromCents(toCents(value));
}

/** Сложение без дрейфа float. */
export function addMoney(a: number, b: number): number {
  return fromCents(toCents(a) + toCents(b));
}

/** Вычитание без дрейфа float; результат не уходит в минус. */
export function subMoney(a: number, b: number): number {
  return Math.max(0, fromCents(toCents(a) - toCents(b)));
}

/** Умножение ставки на множитель с округлением вниз до копейки. */
export function mulMoney(amount: number, multiplier: number): number {
  const cents = toCents(amount);
  const factor = Number.isFinite(multiplier) ? Math.max(0, multiplier) : 0;
  return fromCents(Math.floor(cents * factor + 1e-9));
}

/** Сравнение двух сумм по центам: -1 / 0 / 1. */
export function compareMoney(a: number, b: number): number {
  const ca = toCents(a);
  const cb = toCents(b);
  if (ca === cb) return 0;
  return ca > cb ? 1 : -1;
}

/** Ограничение суммы в диапазоне [min, max] по центам. */
export function clampMoney(value: number, min: number, max: number): number {
  const cents = toCents(value);
  const lo = toCents(Math.max(0, min));
  const hi = toCents(Math.max(0, max));
  if (hi < lo) return fromCents(lo);
  return fromCents(Math.min(hi, Math.max(lo, cents)));
}

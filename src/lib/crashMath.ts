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
 * Мгновенный взрыв (1.00×) закрывает раунд сразу — нулевая длительность
 * важна: иначе у игрока оставалось 0.24 с на «вывод» с выплатой больше ставки.
 */
export function flightDuration(crash: number): number {
  if (!Number.isFinite(crash) || crash <= 1.01) return 0;
  return timeForMultiplier(crash);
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

/**
 * Округление множителя вниз до сотых для отображения и истории.
 * Минимум — 1.00×: мгновенный взрыв должен выглядеть честно.
 */
export function floorMultiplier(value: number): number {
  if (!Number.isFinite(value) || value <= 1) return 1;
  return Math.floor(value * 100) / 100;
}

/** Минимальный множитель, на котором вообще разрешён вывод. */
export const MIN_CASHOUT_MULTIPLIER = 1.01;

/**
 * Множитель для расчёта выплаты — БЕЗ подарка в 1.01×.
 * Реальный множитель усекается вниз до сотых; если он меньше 1.01,
 * возвращается 0 и вызывающий код обязан отказать в выводе.
 */
export function payoutMultiplier(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  const floored = Math.floor(value * 100) / 100;
  return floored >= MIN_CASHOUT_MULTIPLIER ? floored : 0;
}

/**
 * Ожидаемая выплата по текущей ставке.
 * 0 означает «вывод сейчас невозможен» — так нельзя обыграть дом
 * двойным кликом на первых миллисекундах полёта.
 */
export function potentialPayout(stake: number, multiplier: number): number {
  const safeStake = Number.isFinite(stake) ? Math.max(0, stake) : 0;
  const m = payoutMultiplier(multiplier);
  if (m <= 0) return 0;
  return Math.floor(safeStake * m * 100) / 100;
}

/**
 * Аналитический расчёт ставки по часам — устраняет зависимость от кадров.
 *
 * • клик: вывод возможен только пока `elapsedAtClick < crashTime` и
 *   реальный множитель не меньше 1.01;
 * • автовывод: платит РОВНО target и только если раунд до него дожил;
 * • фоновая вкладка: `elapsed` может быть 60 с, но выплата не превысит target.
 */
export function resolveCashout(input: {
  stake: number;
  crash: number;
  elapsedAtClick: number;
  autoTarget?: number;
}): { payout: number; multiplier: number; won: boolean } {
  const stake = Number.isFinite(input.stake) ? Math.max(0, input.stake) : 0;
  const crash = Number.isFinite(input.crash) ? Math.max(1, input.crash) : 1;
  const crashTime = flightDuration(crash);
  const elapsed = Number.isFinite(input.elapsedAtClick)
    ? Math.max(0, input.elapsedAtClick)
    : 0;
  const target =
    typeof input.autoTarget === "number" && Number.isFinite(input.autoTarget)
      ? Math.max(0, input.autoTarget)
      : 0;

  // Автовывод: цель достигнута и раунд до неё дожил
  if (target > 1 && target <= crash + 1e-9) {
    const multiplier = payoutMultiplier(target);
    if (multiplier > 0) {
      return {
        payout: Math.floor(stake * multiplier * 100) / 100,
        multiplier,
        won: true,
      };
    }
  }

  // Раунд уже взорвался к моменту клика
  if (elapsed >= crashTime) {
    return { payout: 0, multiplier: 0, won: false };
  }

  const multiplier = payoutMultiplier(multiplierAt(elapsed));
  if (multiplier <= 0) {
    return { payout: 0, multiplier: 0, won: false };
  }
  const payout = Math.floor(stake * multiplier * 100) / 100;
  return { payout, multiplier, won: payout > stake };
}

/** Цвет множителя для «плашек» истории и таблиц. */
export function multiplierTone(multiplier: number): "hot" | "warm" | "cold" {
  if (multiplier >= 10) return "hot";
  if (multiplier >= 2) return "warm";
  return "cold";
}

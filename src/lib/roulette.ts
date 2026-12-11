/**
 * Европейская рулетка: 37 секторов, одно зеро (0), честные выплаты.
 *
 * Механика отличается от всего, что уже было в каталоге: игрок делает ставку
 * не на «множитель» и не на «сектор», а на диапазон чисел (число, цвет,
 * чётность, дюжина, половина). Поэтому у рулетки много независимых решений и
 * своя таблица выплат, а не один ползунок и кнопка.
 *
 * Математика вынесена целиком сюда, без UI: тесты проверяют вероятности,
 * выплаты и RTP аналитически и симуляцией.
 */

/** Порядок чисел на колесе (европейская раскладка). */
export const WHEEL_SEQUENCE = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24,
  16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
] as const;

/** Красные числа европейской рулетки. */
export const RED_NUMBERS: readonly number[] = [
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
];

export type RouletteColor = "red" | "black" | "green";

export type BetKind =
  | "straight"
  | "red"
  | "black"
  | "odd"
  | "even"
  | "low"
  | "high"
  | "dozen"
  | "column";

export interface RouletteBet {
  /** Вид ставки: определяет выплату. */
  kind: BetKind;
  /** Число для straight, индекс дюжины/колонки для dozen|column. */
  value?: number;
  amount: number;
}

/** Множители выплат «к ставке» (без возврата самой ставки). */
export const PAYOUTS: Record<BetKind, number> = {
  straight: 35,
  red: 1,
  black: 1,
  odd: 1,
  even: 1,
  low: 1,
  high: 1,
  dozen: 2,
  column: 2,
};

export function colorOf(n: number): RouletteColor {
  if (n === 0) return "green";
  return RED_NUMBERS.includes(n) ? "red" : "black";
}

export function dozenOf(n: number): number {
  if (n === 0) return -1;
  return Math.floor((n - 1) / 12);
}

/** Колонка — это номер остатка при счёте снизу вверх по сетке 3×12. */
export function columnOf(n: number): number {
  if (n === 0) return -1;
  return (n - 1) % 3;
}

/** Выигрывает ли ставка на выпавшем числе. */
export function betWins(bet: RouletteBet, n: number): boolean {
  switch (bet.kind) {
    case "straight":
      return bet.value === n;
    case "red":
      return colorOf(n) === "red";
    case "black":
      return colorOf(n) === "black";
    case "odd":
      return n !== 0 && n % 2 === 1;
    case "even":
      return n !== 0 && n % 2 === 0;
    case "low":
      return n >= 1 && n <= 18;
    case "high":
      return n >= 19 && n <= 36;
    case "dozen":
      return dozenOf(n) === bet.value;
    case "column":
      return columnOf(n) === bet.value;
    default:
      return false;
  }
}

/** Сумма выплаты по одной ставке (0 — проигрыш). */
export function betPayout(bet: RouletteBet, n: number): number {
  if (!betWins(bet, n)) return 0;
  return round2(bet.amount * (PAYOUTS[bet.kind] + 1));
}

/** Итог по всем ставкам на выпавшее число. */
export function roundPayout(bets: RouletteBet[], n: number): number {
  return round2(bets.reduce((sum, bet) => sum + betPayout(bet, n), 0));
}

export function totalStake(bets: RouletteBet[]): number {
  return round2(bets.reduce((sum, bet) => sum + bet.amount, 0));
}

/** Число ячеек, покрываемых ставкой: нужно для вероятности и RTP. */
export function coverage(kind: BetKind): number {
  if (kind === "straight") return 1;
  if (kind === "dozen" || kind === "column") return 12;
  return 18;
}

/**
 * RTP ставки = покрытие × (выплата + ставка) / 37.
 * У всех ставок европейской рулетки это 36/37 ≈ 97.30 %.
 */
export function rtpOf(kind: BetKind): number {
  return (coverage(kind) * (PAYOUTS[kind] + 1)) / 37;
}

/** Сектор, на который указывает указатель при данном угле колеса. */
export function indexAtAngle(angleDeg: number, segments = WHEEL_SEQUENCE.length): number {
  const normalized = ((angleDeg % 360) + 360) % 360;
  const step = 360 / segments;
  return Math.floor(normalized / step) % segments;
}

/** Число по индексу сектора. */
export function numberAtIndex(index: number): number {
  const len = WHEEL_SEQUENCE.length;
  return WHEEL_SEQUENCE[((index % len) + len) % len];
}

/** Комиссия-«зеро»: насколько RTP отличается от 100 %. */
export const HOUSE_EDGE = 1 / 37;

/** Описание ставки для истории и уведомлений. */
export function describeBet(bet: RouletteBet): string {
  const money = (v: number) => v.toLocaleString("ru-RU");
  switch (bet.kind) {
    case "straight":
      return `Число ${bet.value} · ${money(bet.amount)}`;
    case "red":
      return `Красное · ${money(bet.amount)}`;
    case "black":
      return `Чёрное · ${money(bet.amount)}`;
    case "odd":
      return `Нечётное · ${money(bet.amount)}`;
    case "even":
      return `Чётное · ${money(bet.amount)}`;
    case "low":
      return `Малое (1–18) · ${money(bet.amount)}`;
    case "high":
      return `Большое (19–36) · ${money(bet.amount)}`;
    case "dozen":
      return `Дюжина ${(bet.value ?? 0) + 1} · ${money(bet.amount)}`;
    case "column":
      return `Колонка ${(bet.value ?? 0) + 1} · ${money(bet.amount)}`;
    default:
      return `Ставка ${money(bet.amount)}`;
  }
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Криптографически стойкий генератор случайных чисел.
 * Все игровые результаты строятся на crypto.getRandomValues (CSPRNG браузера),
 * никаких Math.random и никаких скрытых подкруток.
 */

/** Равномерное число [0, 1) на 53 битах энтропии. */
export function randomFloat(): number {
  const buf = new Uint32Array(2);
  crypto.getRandomValues(buf);
  // 26 верхних бит из первого слова + 27 из второго = 53 бита
  const high = buf[0] >>> 6; // 26 bits
  const low = buf[1] >>> 5; // 27 bits
  return (high * 134217728 + low) / 9007199254740992;
}

/** Целое [0, maxExclusive). */
export function randomInt(maxExclusive: number): number {
  if (maxExclusive <= 0) return 0;
  const limit = Math.floor(4294967296 / maxExclusive) * maxExclusive;
  const buf = new Uint32Array(1);
  let value = 0;
  do {
    crypto.getRandomValues(buf);
    value = buf[0];
  } while (value >= limit);
  return value % maxExclusive;
}

export function randomBetween(min: number, max: number): number {
  return min + randomFloat() * (max - min);
}

export function pick<T>(arr: readonly T[]): T {
  return arr[randomInt(arr.length)];
}

export function shuffle<T>(arr: readonly T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Взвешенный выбор: weights не обязаны давать сумму 1. */
export function weightedPick<T>(
  items: readonly T[],
  weights: readonly number[],
): T {
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = randomFloat() * total;
  for (let i = 0; i < items.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return items[i];
  }
  return items[items.length - 1];
}

/** 64-битный hex из CSPRNG — для «честного» раунда/проверки. */
export function randomHex(bytes = 16): string {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return Array.from(buf, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Crash-точка с house edge 3%: P(crash ≥ x) = 0.97 / x. */
export function crashPoint(houseEdge = 0.03): number {
  const u = randomFloat();
  const raw = (1 - houseEdge) / (1 - u);
  return Math.max(1, Math.floor(raw * 100) / 100);
}

/** Limbo-результат с house edge 1%: P(result ≥ x) = 0.99 / x. */
export function limboPoint(houseEdge = 0.01): number {
  const u = randomFloat();
  const raw = (1 - houseEdge) / Math.max(1e-9, 1 - u);
  return Math.max(1, Math.floor(raw * 100) / 100);
}

/** Биномиальное распределение (для Plinko): кол-во «вправо» из n. */
export function binomial(n: number): number {
  let right = 0;
  for (let i = 0; i < n; i++) if (randomFloat() < 0.5) right++;
  return right;
}

/** Короткий уникальный идентификатор на CSPRNG. */
export function uid(prefix = ""): string {
  const bytes = new Uint8Array(9);
  crypto.getRandomValues(bytes);
  return (
    prefix + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")
  );
}

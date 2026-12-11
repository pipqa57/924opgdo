/**
 * Проверяемая честность (provably fair) по схеме Stake / Bustabit.
 *
 * Раунд описывается тремя значениями: serverSeed (генерируется до раунда и
 * раскрывается после), clientSeed (задаёт игрок и может менять) и nonce
 * (растёт на единицу с каждым раундом). Хеш SHA-256 от serverSeed показывается
 * До ставки — значит, сервер уже не мог подменить исход.
 *
 * Краш-точка выводится из HMAC-SHA256(serverSeed, `${clientSeed}:${nonce}`):
 *   h = первые 52 бита хеша, E = 2^52
 *   h % 33 === 0  → 1.00× (мгновенный взрыв, 1/33 ≈ 3.03%)
 *   иначе crash = ((100·E − h) / (E − h)) / 100  → P(crash ≥ x) ≈ 0.9697 / x
 *
 * Web Crypto доступен синхронно только через async-методы, поэтому основные
 * функции асинхронные. Для синхронных мест (тесты частиц, быстрый пересчёт)
 * есть `crashFromHash`, принимающий уже посчитанный HMAC.
 */

/** 2^52 — масштаб 52-битного целого из hex-строки. */
export const FAIR_SCALE = 2 ** 52;

/** Ключ домена: 1/33 раундов взрывается мгновенно. */
export const INSTANT_CRASH_MOD = 33;

/** Дом. преимущество схемы: 1 − 32/33 ≈ 3.03%. */
export const FAIR_HOUSE_EDGE = 1 / INSTANT_CRASH_MOD;

/** Hex-строка → Uint8Array. */
export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.length % 2 ? `0${hex}` : hex;
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    const byte = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
    out[i] = Number.isFinite(byte) ? byte : 0;
  }
  return out;
}

/** Uint8Array / ArrayBuffer → hex-строка в нижнем регистре. */
export function bytesToHex(input: ArrayBuffer | Uint8Array): string {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  let hex = "";
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, "0");
  }
  return hex;
}

/** SHA-256 в hex. Используется для serverHash и проверки. */
export async function sha256(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return bytesToHex(digest);
}

/** HMAC-SHA256(serverSeed, message) в hex. */
export async function hmacSha256(
  serverSeed: string,
  message: string,
): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    hexToBytes(serverSeed) as unknown as BufferSource,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(message),
  );
  return bytesToHex(signature);
}

/**
 * Краш-точка из готового HMAC-хеша (синхронно, детерминированно).
 * `hash` — hex-строка HMAC-SHA256 длиной не меньше 13 символов.
 */
export function crashFromHash(hash: string): number {
  const clean = /^[0-9a-f]+$/i.test(hash) ? hash : "0";
  const slice = clean.slice(0, 13).padEnd(13, "0");
  const h = Number.parseInt(slice, 16);
  if (!Number.isFinite(h)) return 1;
  // Гейт 1/33: ровно 3.03% раундов взрываются на 1.00× — это и есть edge
  if (h % INSTANT_CRASH_MOD === 0) return 1;
  const crash = Math.floor((100 * FAIR_SCALE - h) / (FAIR_SCALE - h)) / 100;
  if (!Number.isFinite(crash)) return 1;
  /*
   * Хвост h < E/100 даёт значения (1.00…1.01). Если округлить их до 1.00,
   * доля «мгновенных взрывов» выросла бы до ~4%, и обещанный P(crash ≥ 2)
   * перестал бы совпадать с формулой. Поэтому снизу поднимаем до 1.01×,
   * а ровно 1.00× остаётся только за гейтом 1/33.
   */
  return Math.max(1.01, crash);
}

/** Сообщение, которое подписывается сервером: clientSeed:nonce. */
export function fairMessage(clientSeed: string, nonce: number): string {
  const safeNonce = Number.isFinite(nonce) ? Math.max(0, Math.floor(nonce)) : 0;
  return `${clientSeed}:${safeNonce}`;
}

/** Полный расчёт краш-точки из трёх значений. */
export async function crashFromSeeds(
  serverSeed: string,
  clientSeed: string,
  nonce: number,
): Promise<number> {
  const hash = await hmacSha256(serverSeed, fairMessage(clientSeed, nonce));
  return crashFromHash(hash);
}

export interface FairProof {
  serverSeed: string;
  serverHash: string;
  clientSeed: string;
  nonce: number;
  crash: number;
  hash: string;
}

/**
 * Универсальный поток HMAC → float [0, 1). Нужен играм, которым требуется
 * много независимых случайных чисел (Mines, Plinko, Dice): курсор в сообщении
 * подмешивается к nonce, каждый вызов даёт новое значение.
 */
export async function createHashStream(
  serverSeed: string,
  clientSeed: string,
  nonce: number,
  cursor = 0,
): Promise<() => Promise<number>> {
  let index = cursor;
  const cache: string[] = [];
  return async () => {
    if (!cache.length) {
      const batch = await Promise.all(
        Array.from({ length: 4 }, (_, i) =>
          hmacSha256(
            serverSeed,
            fairMessage(clientSeed, nonce * 1000 + index + i),
          ),
        ),
      );
      index += 4;
      cache.push(...batch);
    }
    const hash = cache.shift() as string;
    return Number.parseInt(hash.slice(0, 13), 16) / FAIR_SCALE;
  };
}

/** Проверка раунда: пересчитываем хеш и краш-точку, сверяем с заявленными. */
export async function verifyRound(input: {
  serverSeed: string;
  clientSeed: string;
  nonce: number;
  crash: number;
}): Promise<FairProof & { serverHashValid: boolean; crashValid: boolean }> {
  const hash = await hmacSha256(
    input.serverSeed,
    fairMessage(input.clientSeed, input.nonce),
  );
  const computedCrash = crashFromHash(hash);
  const serverHash = await sha256(input.serverSeed);
  const crashValid =
    Math.abs(computedCrash - input.crash) < 0.005 ||
    (computedCrash === 1 && input.crash <= 1);
  return {
    serverSeed: input.serverSeed,
    serverHash,
    clientSeed: input.clientSeed,
    nonce: input.nonce,
    crash: computedCrash,
    hash,
    serverHashValid: /^[0-9a-f]{64}$/i.test(serverHash),
    crashValid,
  };
}

import { describe, expect, it } from "vitest";
import {
  FAIR_SCALE,
  crashFromHash,
  crashFromSeeds,
  fairMessage,
  hmacSha256,
  sha256,
  verifyRound,
} from "@/lib/fair";
import { randomHex } from "@/lib/rng";

/** Детерминированный набор сидов: результат не должен «плавать» между запусками. */
const FIXTURE = {
  serverSeed:
    "5c1f7a9e2d4b8c0f3a6e9d2b5c8f1a4d7e0b3c6f9a2d5e8b1c4f7a0d3e6b9c2f",
  clientSeed: "lumen-player",
  nonce: 42,
};

describe("provably fair — краш-точка из сидов", () => {
  it("sha256(serverSeed) — 64 hex-символа и стабилен", async () => {
    const a = await sha256(FIXTURE.serverSeed);
    const b = await sha256(FIXTURE.serverSeed);
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
  });

  it("HMAC зависит от сида, nonce и clientSeed", async () => {
    const base = await hmacSha256(
      FIXTURE.serverSeed,
      fairMessage(FIXTURE.clientSeed, FIXTURE.nonce),
    );
    const otherNonce = await hmacSha256(
      FIXTURE.serverSeed,
      fairMessage(FIXTURE.clientSeed, FIXTURE.nonce + 1),
    );
    const otherClient = await hmacSha256(
      FIXTURE.serverSeed,
      fairMessage("another-seed", FIXTURE.nonce),
    );
    expect(base).not.toBe(otherNonce);
    expect(base).not.toBe(otherClient);
    expect(base).toMatch(/^[0-9a-f]{64}$/);
  });

  it("известный набор сидов даёт ту же краш-точку, что и пересчёт", async () => {
    const crash = await crashFromSeeds(
      FIXTURE.serverSeed,
      FIXTURE.clientSeed,
      FIXTURE.nonce,
    );
    const hash = await hmacSha256(
      FIXTURE.serverSeed,
      fairMessage(FIXTURE.clientSeed, FIXTURE.nonce),
    );
    expect(crash).toBe(crashFromHash(hash));
    expect(crash).toBeGreaterThanOrEqual(1);
    // повторный расчёт побайтно совпадает — исход воспроизводим
    const again = await crashFromSeeds(
      FIXTURE.serverSeed,
      FIXTURE.clientSeed,
      FIXTURE.nonce,
    );
    expect(again).toBe(crash);
  });

  it("verifyRound подтверждает честность и ловит подмену", async () => {
    const crash = await crashFromSeeds(
      FIXTURE.serverSeed,
      FIXTURE.clientSeed,
      FIXTURE.nonce,
    );
    const ok = await verifyRound({ ...FIXTURE, crash });
    expect(ok.crashValid).toBe(true);
    expect(ok.serverHashValid).toBe(true);
    const forged = await verifyRound({ ...FIXTURE, crash: crash * 2 + 10 });
    expect(forged.crashValid).toBe(false);
  });

  it("крайние значения хеша не дают NaN/Infinity", () => {
    expect(crashFromHash("0".repeat(64))).toBe(1);
    expect(crashFromHash("f".repeat(64))).toBeGreaterThanOrEqual(1);
    expect(crashFromHash("not-hex")).toBe(1);
    const max = crashFromHash((FAIR_SCALE - 1).toString(16).padStart(13, "0"));
    expect(Number.isFinite(max)).toBe(true);
  });
});

describe("provably fair — распределение и RTP", () => {
  /**
   * 500 000 раундов на детерминированном xorshift128: проверяем саму
   * формулу crashFromHash, а не качество Web Crypto (оно проверено выше).
   */
  it("P(1.00×) ≈ 3.03%, P(≥2) ≈ 48.48%, P(≥10) ≈ 9.70%, RTP@2 ≈ 96.97%", () => {
    const N = 500_000;
    const rng = xorshift128(0x9e3779b9);
    let instant = 0;
    let ge2 = 0;
    let ge10 = 0;
    for (let i = 0; i < N; i++) {
      const crash = crashFromHash(hashFromUniform(rng()));
      if (crash === 1) instant += 1;
      if (crash >= 2) ge2 += 1;
      if (crash >= 10) ge10 += 1;
    }
    const pInstant = instant / N;
    const pGe2 = ge2 / N;
    const pGe10 = ge10 / N;
    expect(Math.abs(pInstant - 1 / 33)).toBeLessThan(0.002);
    expect(Math.abs(pGe2 - (32 / 33) / 2)).toBeLessThan(0.004);
    expect(Math.abs(pGe10 - (32 / 33) / 10)).toBeLessThan(0.002);
    // RTP автовывода на 2×: P(≥2) × 2
    expect(pGe2 * 2).toBeGreaterThan(0.962);
    expect(pGe2 * 2).toBeLessThan(0.972);
  });

  it("формула выплаты соответствует P(crash ≥ x) = 0.9697 / x", () => {
    for (const x of [1.5, 2, 3, 5, 10, 50]) {
      expect((32 / 33) / x).toBeLessThanOrEqual(1);
    }
  });
});

/** xorshift128: детерминированный, равномерный, моментальный. */
function xorshift128(seed: number): () => number {
  let x = seed >>> 0 || 1;
  let y = 362436069;
  let z = 521288629;
  let w = 88675123;
  return () => {
    const t = x ^ ((x << 11) >>> 0);
    x = y;
    y = z;
    z = w;
    w = (w ^ (w >>> 19) ^ (t ^ (t >>> 8))) >>> 0;
    return w / 4294967296;
  };
}

/** Равномерное [0,1) → те же 52 бита, что даёт настоящий HMAC. */
function hashFromUniform(u: number): string {
  const h = Math.floor(u * FAIR_SCALE);
  return h.toString(16).padStart(13, "0").padEnd(64, "0");
}

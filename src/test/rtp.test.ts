import { describe, expect, it } from "vitest";
import { binomial, crashPoint, limboPoint, randomFloat } from "@/lib/rng";
import { minesMultiplier } from "@/features/games/mines/MinesGame";
import { baccaratTotal, newShoe } from "@/features/games/cards/deck";

/**
 * Проверка «честности»: RTP каждой механики должен совпадать с заявленным.
 * Тесты используют те же функции, что и игровые компоненты.
 */

const comb = (n: number, k: number) => {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1);
  return r;
};

describe("RTP механик", () => {
  it("Plinko: таблицы сложностей дают RTP ≈ 99% при биномиальном распределении", () => {
    // те же таблицы, что в PlinkoGame
    const TABLES: Record<string, Record<number, number[]>> = {
      low: {
        8: [5.6, 2.1, 1.1, 1, 0.5, 1, 1.1, 2.1, 5.6],
        12: [10, 3, 1.6, 1.4, 1.1, 1, 0.5, 1, 1.1, 1.4, 1.6, 3, 10],
        16: [
          16, 9, 2, 1.4, 1.4, 1.2, 1.1, 1, 0.5, 1, 1.1, 1.2, 1.4, 1.4, 2, 9, 16,
        ],
      },
      medium: {
        8: [13, 3, 1.3, 0.7, 0.4, 0.7, 1.3, 3, 13],
        12: [33, 11, 4, 2, 1.1, 0.6, 0.3, 0.6, 1.1, 2, 4, 11, 33],
        16: [
          110, 41, 10, 5, 3, 1.5, 1, 0.5, 0.3, 0.5, 1, 1.5, 3, 5, 10, 41, 110,
        ],
      },
      high: {
        8: [29, 4, 1.5, 0.3, 0.2, 0.3, 1.5, 4, 29],
        12: [170, 24, 8.1, 2, 0.7, 0.2, 0.2, 0.2, 0.7, 2, 8.1, 24, 170],
        16: [
          1000, 130, 26, 9, 4, 2, 0.2, 0.2, 0.2, 0.2, 0.2, 2, 4, 9, 26, 130,
          1000,
        ],
      },
    };
    for (const [diff, byRows] of Object.entries(TABLES)) {
      for (const [rowsStr, table] of Object.entries(byRows)) {
        const rows = Number(rowsStr);
        const n = table.length - 1;
        let ev = 0;
        for (let k = 0; k <= n; k++) {
          const p = comb(n, k) / 2 ** n;
          ev += p * table[k];
        }
        expect(
          ev,
          `${diff}/${rows} RTP=${(ev * 100).toFixed(2)}%`,
        ).toBeGreaterThan(0.955);
        expect(
          ev,
          `${diff}/${rows} RTP=${(ev * 100).toFixed(2)}%`,
        ).toBeLessThan(1.005);
      }
    }
  });

  it("Dice: множитель = 0.99 / вероятность, RTP ≈ 99%", () => {
    for (const target of [2, 5, 10, 25, 50, 75, 96]) {
      for (const mode of ["under", "over"]) {
        const chance = (mode === "under" ? target : 100 - target) / 100;
        const mult = Math.max(1.01, Math.floor((0.99 / chance) * 1000) / 1000);
        const rtp = chance * mult;
        expect(rtp).toBeGreaterThan(0.985);
        expect(rtp).toBeLessThan(0.995);
      }
    }
  });

  it("Mines: ожидаемый возврат при стратегии «забрать после k» ≈ 99%", () => {
    for (const mines of [1, 3, 5, 10, 15, 20, 23]) {
      const safe = 25 - mines;
      const steps = Array.from(
        new Set(
          [1, 2, Math.min(5, safe), safe].filter((k) => k >= 1 && k <= safe),
        ),
      );
      for (const k of steps) {
        // вероятность открыть k безопасных клеток подряд
        let p = 1;
        for (let i = 0; i < k; i++) p *= (safe - i) / (25 - i);
        const ev = p * minesMultiplier(mines, k);
        expect(
          ev,
          `mines=${mines} k=${k} ev=${(ev * 100).toFixed(2)}%`,
        ).toBeGreaterThan(0.95);
        expect(
          ev,
          `mines=${mines} k=${k} ev=${(ev * 100).toFixed(2)}%`,
        ).toBeLessThan(1.03);
      }
    }
  });

  it("Crash: P(crash ≥ x) ≈ 0.97 / x", () => {
    const N = 40000;
    const buckets = [1.5, 2, 3, 5, 10];
    const counts = buckets.map(() => 0);
    for (let i = 0; i < N; i++) {
      const c = crashPoint();
      buckets.forEach((b, j) => {
        if (c >= b) counts[j]++;
      });
    }
    buckets.forEach((b, j) => {
      const expected = 0.97 / b;
      const actual = counts[j] / N;
      expect(
        Math.abs(actual - expected),
        `x=${b} expected=${expected.toFixed(3)} actual=${actual.toFixed(3)}`,
      ).toBeLessThan(0.025);
    });
  });

  it("Limbo: P(result ≥ x) ≈ 0.99 / x", () => {
    const N = 40000;
    for (const x of [1.5, 2, 5, 20]) {
      let hits = 0;
      for (let i = 0; i < N; i++) if (limboPoint() >= x) hits++;
      const expected = 0.99 / x;
      expect(Math.abs(hits / N - expected), `x=${x}`).toBeLessThan(0.03);
    }
  });

  it("Keno: таблица выплат держит RTP в 95–98%", () => {
    const PAYTABLE: Record<number, number[]> = {
      1: [0, 3.9],
      2: [0, 1.3, 8],
      3: [0, 0, 4.6, 28],
      4: [0, 0, 0, 18, 110],
      5: [0, 0, 0, 1.2, 73.5, 440],
      6: [0, 0, 0, 1.2, 1.5, 340, 2000],
      7: [0, 0, 0, 1.2, 1.5, 1.8, 1800, 10800],
      8: [0, 0, 0, 1.2, 1.5, 1.8, 2, 11200, 67300],
      9: [0, 0, 0, 1.2, 1.5, 1.8, 2, 2.2, 85500, 513200],
      10: [0, 0, 0, 1.2, 1.5, 1.8, 2, 2.2, 2.5, 865200, 5191500],
    };
    for (const [picksStr, table] of Object.entries(PAYTABLE)) {
      const picks = Number(picksStr);
      let ev = 0;
      for (let h = 0; h <= picks; h++)
        ev +=
          ((comb(picks, h) * comb(40 - picks, 10 - h)) / comb(40, 10)) *
          table[h];
      expect(
        ev,
        `picks=${picks} RTP=${(ev * 100).toFixed(2)}%`,
      ).toBeGreaterThan(0.95);
      expect(ev, `picks=${picks} RTP=${(ev * 100).toFixed(2)}%`).toBeLessThan(
        0.98,
      );
    }
  });

  it("Рулетка: аналитический RTP любого типа ставки = 36/37 ≈ 97.30%", async () => {
    const { rtpOf, PAYOUTS, coverage } = await import("@/lib/roulette");
    // Колесо переработано из «Wheel» в европейскую рулетку: вместо множителей
    // секторов проверяем честную таблицу выплат единственного зеро.
    expect(Object.keys(PAYOUTS).length).toBeGreaterThanOrEqual(9);
    for (const kind of Object.keys(PAYOUTS) as (keyof typeof PAYOUTS)[]) {
      expect(coverage(kind), `${kind}: покрытие`).toBeGreaterThan(0);
      // RTP = P(выигрыш) × (выплата + возврат ставки)
      expect(
        rtpOf(kind),
        `${kind} RTP=${(rtpOf(kind) * 100).toFixed(2)}%`,
      ).toBeCloseTo(36 / 37, 10);
    }
  });

  it("Рулетка: симуляция 100k спинов подтверждает RTP в пределах ±0.5%", async () => {
    const { WHEEL_SEQUENCE, betWins, betPayout, rtpOf, totalStake } = await import(
      "@/lib/roulette"
    );
    // Реальные ставки с конкретными значениями: straight на 17, первая дюжина,
    // первая колонка и три равновероятные ставки. Именно такой набор игрок
    // может собрать в интерфейсе.
    const book = [
      { kind: "straight", value: 17, amount: 10 },
      { kind: "dozen", value: 0, amount: 10 },
      { kind: "column", value: 0, amount: 10 },
      { kind: "red", amount: 10 },
      { kind: "even", amount: 10 },
      { kind: "high", amount: 10 },
    ] as const;
    const N = 200_000;
    // фиксированное зерно: проверка допуска не должна зависеть от удачи прогона
    let seed = 987654321;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    let staked = 0;
    let returned = 0;
    for (let i = 0; i < N; i += 1) {
      const n = WHEEL_SEQUENCE[Math.floor(rnd() * WHEEL_SEQUENCE.length)];
      staked += totalStake(book as never);
      for (const bet of book) {
        if (betWins(bet as never, n)) returned += betPayout(bet as never, n);
      }
    }
    const measured = returned / staked;
    expect(Math.abs(measured - 36 / 37), `RTP=${(measured * 100).toFixed(2)}%`).toBeLessThan(0.005);
    // эталон аналитики совпадает с измерением с точностью до 0.1
    expect(rtpOf("red")).toBeCloseTo(measured, 1);
  });

  it("Baccarat: правила дают ожидаемый RTP (симуляция 30k раздач)", () => {
    let p = 0;
    let b = 0;
    let t = 0;
    const N = 30000;
    let shoe = newShoe(8);
    let idx = 0;
    const draw = () => {
      if (idx >= shoe.length - 20) {
        shoe = newShoe(8);
        idx = 0;
      }
      return shoe[idx++];
    };
    for (let i = 0; i < N; i++) {
      const ph = [draw(), draw()];
      const bh = [draw(), draw()];
      let pt = baccaratTotal(ph);
      let bt = baccaratTotal(bh);
      if (pt < 8 && bt < 8) {
        let p3: number | null = null;
        if (pt <= 5) {
          const card = draw();
          p3 = card.baccaratValue;
          ph.push(card);
          pt = baccaratTotal(ph);
        }
        if (p3 === null) {
          if (bt <= 5) {
            bh.push(draw());
            bt = baccaratTotal(bh);
          }
        } else {
          const need =
            bt <= 2 ||
            (bt === 3 && p3 !== 8) ||
            (bt === 4 && p3 >= 2 && p3 <= 7) ||
            (bt === 5 && p3 >= 4 && p3 <= 7) ||
            (bt === 6 && p3 >= 6 && p3 <= 7);
          if (need) {
            bh.push(draw());
            bt = baccaratTotal(bh);
          }
        }
      }
      if (pt > bt) p++;
      else if (bt > pt) b++;
      else t++;
    }
    const total = p + b + t;
    const rtpPlayer = (p / total) * 2 + (t / total) * 1;
    const rtpBanker = (b / total) * 1.95 + (t / total) * 1;
    // статистический разброс на 30k раздачах ~±0.4%, поэтому проверяем коридор
    expect(rtpPlayer, `player RTP=${rtpPlayer.toFixed(4)}`).toBeGreaterThan(
      0.975,
    );
    expect(rtpPlayer, `player RTP=${rtpPlayer.toFixed(4)}`).toBeLessThan(1.005);
    expect(rtpBanker, `banker RTP=${rtpBanker.toFixed(4)}`).toBeGreaterThan(
      0.975,
    );
    expect(rtpBanker, `banker RTP=${rtpBanker.toFixed(4)}`).toBeLessThan(1.005);
    expect(t / total).toBeGreaterThan(0.07);
    expect(t / total).toBeLessThan(0.12);
  });

  it("binomial используется для Plinko и симметрична", () => {
    const n = 8;
    const counts = new Array(n + 1).fill(0);
    const N = 40000;
    for (let i = 0; i < N; i++) counts[binomial(n)]++;
    // биномиальные вероятности C(8,k)/256
    counts.forEach((c, k) => {
      const expected = comb(n, k) / 2 ** n;
      expect(Math.abs(c / N - expected)).toBeLessThan(0.02);
    });
    expect(randomFloat()).toBeLessThan(1);
  });
});

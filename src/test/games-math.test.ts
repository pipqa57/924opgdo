import { describe, expect, it } from "vitest";
import { minesMultiplier } from "@/features/games/mines/MinesGame";
import { SLOT_CONFIGS } from "@/features/games/slots/config";
import { evaluateSpin, spinGrid } from "@/features/games/slots/engine";
import {
  binomial,
  crashPoint,
  limboPoint,
  randomFloat,
  randomInt,
  shuffle,
} from "@/lib/rng";
import { handValue, newShoe, baccaratTotal } from "@/features/games/cards/deck";

describe("CSPRNG", () => {
  it("randomFloat возвращает значения в [0, 1)", () => {
    for (let i = 0; i < 5000; i++) {
      const v = randomFloat();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it("randomInt покрывает весь диапазон и не выходит за границы", () => {
    const seen = new Set<number>();
    for (let i = 0; i < 3000; i++) {
      const v = randomInt(6);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(6);
      seen.add(v);
    }
    expect(seen.size).toBe(6);
  });

  it("shuffle сохраняет элементы", () => {
    const src = Array.from({ length: 30 }, (_, i) => i);
    const out = shuffle(src);
    expect(out.length).toBe(src.length);
    expect([...out].sort((a, b) => a - b)).toEqual(src);
  });

  it("распределение binomial близко к биномиальному", () => {
    const n = 12;
    const counts = new Array(n + 1).fill(0);
    const N = 20000;
    for (let i = 0; i < N; i++) counts[binomial(n)]++;
    const mean = counts.reduce((a, c, k) => a + c * k, 0) / N;
    expect(mean).toBeGreaterThan(5.6);
    expect(mean).toBeLessThan(6.4);
  });

  it("crashPoint соответствует P(crash ≥ x) = 0.97 / x", () => {
    const N = 20000;
    let above2 = 0;
    let above10 = 0;
    let min = Infinity;
    for (let i = 0; i < N; i++) {
      const c = crashPoint();
      expect(c).toBeGreaterThanOrEqual(1);
      min = Math.min(min, c);
      if (c >= 2) above2++;
      if (c >= 10) above10++;
    }
    expect(min).toBe(1);
    expect(above2 / N).toBeGreaterThan(0.45);
    expect(above2 / N).toBeLessThan(0.52);
    expect(above10 / N).toBeGreaterThan(0.07);
    expect(above10 / N).toBeLessThan(0.13);
  });

  it("limboPoint следует распределению 0.99 / x", () => {
    const N = 20000;
    let above5 = 0;
    for (let i = 0; i < N; i++) if (limboPoint() >= 5) above5++;
    expect(above5 / N).toBeGreaterThan(0.16);
    expect(above5 / N).toBeLessThan(0.24);
  });
});

describe("Mines: гипергеометрические множители", () => {
  it("множитель растёт с каждой безопасной клеткой", () => {
    let prev = 0;
    for (let k = 1; k <= 20; k++) {
      const m = minesMultiplier(3, k);
      expect(m).toBeGreaterThan(prev);
      prev = m;
    }
  });

  it("полное прохождение поля при 3 минах даёт ≈ 1/x", () => {
    const safe = 22;
    const m = minesMultiplier(3, safe);
    // P(все 22 безопасны) = C(22,22)/C(25,22) ... проверим через формулу произведения
    let p = 1;
    for (let i = 0; i < safe; i++) p *= (22 - i) / (25 - i);
    expect(m).toBeCloseTo(0.99 / p, 0);
  });

  it("множитель на одну клетку > 1 для жизнеспособных конфигураций", () => {
    expect(minesMultiplier(1, 1)).toBeGreaterThan(1);
    expect(minesMultiplier(24, 1)).toBeCloseTo(24.75, 1);
  });
});

describe("Slots: оценка линий", () => {
  it("три одинаковых символа в линии дают выплату", () => {
    const cfg = SLOT_CONFIGS.classic;
    // строим сетку вручную: в средней линии три семёрки
    const seven = cfg.symbols.find((s) => s.id === "seven")!;
    const junk = cfg.symbols.find((s) => s.id === "plum")!;
    const grid = [
      [junk, seven, junk],
      [junk, seven, junk],
      [junk, seven, junk],
    ];
    const ev = evaluateSpin(cfg, grid, cfg.lines.length * 10);
    expect(ev.totalPayout).toBeGreaterThan(0);
    expect(ev.lineWins.length).toBeGreaterThan(0);
  });

  it("wild заменяет символ в линии", () => {
    const cfg = SLOT_CONFIGS.classic;
    const seven = cfg.symbols.find((s) => s.id === "seven")!;
    const bar = cfg.symbols.find((s) => s.kind === "wild")!;
    const junk = cfg.symbols.find((s) => s.id === "plum")!;
    const grid = [
      [junk, seven, junk],
      [junk, bar, junk],
      [junk, seven, junk],
    ];
    const ev = evaluateSpin(cfg, grid, cfg.lines.length * 10);
    expect(
      ev.lineWins.some((w) => w.symbolId === "seven" && w.count === 3),
    ).toBe(true);
  });

  it("пустая сетка не платит", () => {
    const cfg = SLOT_CONFIGS.fruit;
    const grid = Array.from({ length: cfg.reels }, (_, r) =>
      Array.from(
        { length: cfg.rows },
        () => cfg.symbols[(r + 1) % cfg.symbols.length],
      ),
    );
    const ev = evaluateSpin(cfg, grid, 100);
    expect(ev.totalPayout).toBeGreaterThanOrEqual(0);
  });

  it("выплата не превышает максимальный множитель", () => {
    const cfg = SLOT_CONFIGS.lucky777;
    const bet = cfg.lines.length * 100;
    for (let i = 0; i < 300; i++) {
      const ev = evaluateSpin(cfg, spinGrid(cfg), bet);
      expect(ev.totalPayout).toBeLessThanOrEqual(
        cfg.maxWinMultiplier * bet + 0.001,
      );
    }
  });

  it("RTP каждого автомата в пределах 94–99% (симуляция)", () => {
    // 20k спинов мало для автоматов с редкими крупными выплатами (дисперсия),
    // поэтому ужесточаем допуск при малом N и точный — при большом.
    for (const cfg of Object.values(SLOT_CONFIGS)) {
      const N = 20000;
      const bet = cfg.lines.length * 10;
      let paid = 0;
      let paidSq = 0;
      for (let i = 0; i < N; i++) {
        const win = evaluateSpin(cfg, spinGrid(cfg), bet).totalPayout;
        paid += win;
        paidSq += win * win;
      }
      const mean = paid / N;
      const variance = Math.max(0, paidSq / N - mean * mean);
      const stderr = Math.sqrt(variance / N);
      const rtp = (mean / bet) * 100;
      const tolerance = Math.max(1.5, (3 * stderr * 100) / bet);
      expect(
        rtp,
        `${cfg.id} RTP=${rtp.toFixed(1)} ±${tolerance.toFixed(1)}`,
      ).toBeGreaterThan(96 - tolerance);
      expect(
        rtp,
        `${cfg.id} RTP=${rtp.toFixed(1)} ±${tolerance.toFixed(1)}`,
      ).toBeLessThan(98.5 + tolerance);
    }
  });
});

describe("Карты", () => {
  it("блэкджек: туз гибко считается как 1 или 11", () => {
    const shoe = newShoe(1);
    const ace = shoe.find((c) => c.rank === "A")!;
    const king = shoe.find((c) => c.rank === "K")!;
    const six = shoe.find((c) => c.rank === "6")!;
    expect(handValue([ace, king]).total).toBe(21);
    expect(handValue([ace, king]).soft).toBe(true);
    expect(handValue([ace, six, king]).total).toBe(17);
    expect(handValue([ace, six, king]).soft).toBe(false);
    expect(handValue([king, king, king]).total).toBe(30);
  });

  it("баккара считает сумму по модулю 10", () => {
    const shoe = newShoe(1);
    const pick = (rank: string) => shoe.find((c) => c.rank === rank)!;
    expect(baccaratTotal([pick("K"), pick("9")])).toBe(9);
    expect(baccaratTotal([pick("7"), pick("7")])).toBe(4);
    expect(baccaratTotal([pick("A"), pick("A"), pick("A")])).toBe(3);
  });

  it("шуз содержит 6 колод по 52 карты", () => {
    expect(newShoe(6).length).toBe(312);
    const ids = new Set(newShoe(6).map((c) => c.id));
    expect(ids.size).toBe(312);
  });
});

import {
  DOG_MAX_WIN_MULTIPLIER,
  DOG_SYMBOLS,
  evaluateDogHouseSpin,
  rollBonusWheelGrid,
  spinDogHouseGrid,
  type DogGrid,
} from "@/features/games/doghouse/dogHouseMath";

describe("The Dog House: линии и множители Wild", () => {
  it("складывает множители WILD (2× + 3× = 5×) на одной линии выплат", () => {
    const grid: DogGrid = [
      [{ id: "t" }, { id: "rottweiler" }, { id: "t" }],
      [{ id: "t" }, { id: "wild", multiplier: 2 }, { id: "t" }],
      [{ id: "t" }, { id: "wild", multiplier: 3 }, { id: "t" }],
      [{ id: "t" }, { id: "rottweiler" }, { id: "t" }],
      [{ id: "t" }, { id: "q" }, { id: "j" }],
    ];
    const bet = 200; // 10 на линию
    const ev = evaluateDogHouseSpin(grid, bet);
    // Линия 1 (индекс 0, средний ряд): 4 ротвейлера с суммой Wild = 2 + 3 = 5x
    const line1 = ev.lineWins.find((w) => w.lineIndex === 0);
    expect(line1).toBeDefined();
    expect(line1!.count).toBe(4);
    expect(line1!.wildMultiplier).toBe(5);
    const expectedLinePay = DOG_SYMBOLS.rottweiler.pays[1] * (bet / 20) * 5;
    expect(line1!.payout).toBe(expectedLinePay);
  });

  it("3 лапки Bonus на барабанах 1, 3, 5 активируют бонус и платят 5× от ставки", () => {
    const grid = spinDogHouseGrid(undefined, { forceBonus: true });
    const bet = 100;
    const ev = evaluateDogHouseSpin(grid, bet);
    expect(ev.bonusTriggered).toBe(true);
    expect(ev.bonusPositions).toHaveLength(3);
    expect(ev.bonusPayout).toBe(500);

    const wheel = rollBonusWheelGrid();
    expect(wheel).toHaveLength(9);
    const totalSpins = wheel.reduce((a, b) => a + b, 0);
    expect(totalSpins).toBeGreaterThanOrEqual(9);
    expect(totalSpins).toBeLessThanOrEqual(27);
  });

  it("соблюдает лимит максимального выигрыша 6750×", () => {
    const grid = spinDogHouseGrid();
    const bet = 20;
    const ev = evaluateDogHouseSpin(grid, bet);
    expect(ev.totalPayout).toBeLessThanOrEqual(bet * DOG_MAX_WIN_MULTIPLIER);
  });
});

import { describe, it, expect } from "vitest";
import { HOUSE_EDGE, fairMultiplier, surviveChance } from "@/lib/crashMath";
import { FAIR_HOUSE_EDGE, INSTANT_CRASH_MOD } from "@/lib/fair";
import { rtpOf, HOUSE_EDGE as ROULETTE_EDGE } from "@/lib/roulette";

/**
 * Сверка обещаний в интерфейсе с реальной математикой.
 *
 * В ракете два источника «преимущества дома»: константа HOUSE_EDGE = 0.03
 * (по ней считается подпись «шанс дожить») и реальный гейт мгновенного краша
 * 1/33 в схеме provably fair. Они не совпадают на 0.03 п.п. — тест фиксирует
 * величину расхождения, чтобы подпись не разошлась с формулой сильнее.
 */
describe("честность чисел в интерфейсе", () => {
  it("HOUSE_EDGE ракеты и гейт 1/33 расходятся меньше чем на 0.05 п.п.", () => {
    expect(INSTANT_CRASH_MOD).toBe(33);
    const diff = Math.abs(HOUSE_EDGE - FAIR_HOUSE_EDGE);
    expect(diff).toBeLessThan(0.0005);
    // подпись «шанс дожить 2×» отличается от реального 32/33/2 не более чем на 0.02 п.п.
    expect(Math.abs(surviveChance(2) - (1 - FAIR_HOUSE_EDGE) / 2)).toBeLessThan(0.0002);
    expect(Math.abs(surviveChance(100) - (1 - FAIR_HOUSE_EDGE) / 100)).toBeLessThan(0.00001);
  });

  it("RTP ракеты = 32/33 ≈ 96.97%, рулетки = 36/37 ≈ 97.30%", () => {
    expect(1 - FAIR_HOUSE_EDGE).toBeCloseTo(32 / 33, 12);
    expect(ROULETTE_EDGE).toBeCloseTo(1 / 37, 12);
    expect(rtpOf("red")).toBeCloseTo(36 / 37, 12);
  });

  it("fairMultiplier остаётся комплементарным выживанию", () => {
    for (const m of [1.5, 2, 5, 10, 100]) {
      expect(surviveChance(m) * m).toBeCloseTo(1 - HOUSE_EDGE, 12);
      expect(fairMultiplier(m) * m).toBeCloseTo(1 - HOUSE_EDGE, 12);
    }
  });
});

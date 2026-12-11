import { describe, expect, it } from "vitest";
import {
  CRASH_EXPONENT,
  CRASH_GROWTH,
  flightDuration,
  resolveCashout,
  floorMultiplier,
  multiplierAt,
  potentialPayout,
  surviveChance,
  timeForMultiplier,
} from "@/lib/crashMath";

describe("физика ракетки", () => {
  it("множитель в момент старта равен 1.00×", () => {
    expect(multiplierAt(0)).toBe(1);
    expect(multiplierAt(-5)).toBe(1);
    expect(multiplierAt(Number.NaN)).toBe(1);
  });

  it("до 2× ракета летит 6–8 секунд (интрига, а не мгновенный взлёт)", () => {
    const seconds = timeForMultiplier(2);
    expect(seconds).toBeGreaterThanOrEqual(6);
    expect(seconds).toBeLessThanOrEqual(8);
  });

  it("растёт экспоненциально: кривая ускоряется", () => {
    const a = multiplierAt(1) - multiplierAt(0);
    const b = multiplierAt(15) - multiplierAt(14);
    const c = multiplierAt(25) - multiplierAt(24);
    expect(b).toBeGreaterThan(a);
    expect(c).toBeGreaterThan(b);
  });

  it("формула совпадает с e^(0.06 · t^1.28)", () => {
    const t = 9.3;
    expect(multiplierAt(t)).toBeCloseTo(
      Math.exp(CRASH_GROWTH * Math.pow(t, CRASH_EXPONENT)),
      6,
    );
  });

  it("время полёта и множитель — взаимно обратные функции", () => {
    for (const m of [1.2, 2, 5.5, 33, 250]) {
      expect(multiplierAt(timeForMultiplier(m))).toBeCloseTo(m, 6);
      expect(flightDuration(m)).toBeCloseTo(timeForMultiplier(m), 6);
    }
  });

  it("мгновенный взрыв на 1.00× закрывает раунд сразу (0 секунд)", () => {
    expect(flightDuration(1)).toBe(0);
    expect(flightDuration(1.01)).toBe(0);
    expect(flightDuration(1.02)).toBeGreaterThan(0);
  });

  it("таблица роста из спецификации: 2× ≈ 6.76 с, 5× ≈ 13.06 с, 100× ≈ 29.7 с", () => {
    expect(timeForMultiplier(2)).toBeCloseTo(6.76, 1);
    expect(timeForMultiplier(5)).toBeCloseTo(13.06, 1);
    expect(timeForMultiplier(100)).toBeCloseTo(29.7, 1);
    expect(timeForMultiplier(1000)).toBeCloseTo(40.77, 1);
    // Текст «100× на 23-й секунде» был ложью: там всего 27.7×
    expect(multiplierAt(23)).toBeCloseTo(27.7, 0);
  });

  it("шанс дожить считается по 0.97 / x и не превышает 100%", () => {
    expect(surviveChance(2)).toBeCloseTo(0.485, 3);
    expect(surviveChance(100)).toBeCloseTo(0.0097, 4);
    expect(surviveChance(0.5)).toBe(1);
  });

  it("выплата округляется вниз и защищена от NaN/отрицательных значений", () => {
    expect(potentialPayout(100, 3.456)).toBe(345);
    // на множителе 1.00× вывод запрещён: иначе это гарантированный +1%
    expect(potentialPayout(100, 1)).toBe(0);
    expect(potentialPayout(100, 1.005)).toBe(0);
    expect(potentialPayout(100, 1.01)).toBe(101);
    expect(potentialPayout(-50, 2)).toBe(0);
    expect(potentialPayout(Number.NaN, 2)).toBe(0);
    expect(floorMultiplier(Number.NaN)).toBe(1);
    expect(floorMultiplier(0.2)).toBe(1);
    expect(potentialPayout(100, Number.NaN)).toBe(0);
  });

  it("resolveCashout: клик на 1.00× не даёт прибыли", () => {
    const res = resolveCashout({ stake: 100, crash: 40, elapsedAtClick: 0.02 });
    expect(res.payout).toBe(0);
    expect(res.won).toBe(false);
  });

  it("resolveCashout: автовывод платит ровно target даже через 60 с простоя", () => {
    const res = resolveCashout({
      stake: 100,
      crash: 40,
      elapsedAtClick: 60,
      autoTarget: 1.5,
    });
    expect(res.multiplier).toBeCloseTo(1.5, 6);
    expect(res.payout).toBe(150);
    expect(res.won).toBe(true);
  });

  it("resolveCashout: если краш 1.2× ниже цели 1.5× — проигрыш", () => {
    const res = resolveCashout({
      stake: 100,
      crash: 1.2,
      elapsedAtClick: 60,
      autoTarget: 1.5,
    });
    expect(res.payout).toBe(0);
    expect(res.won).toBe(false);
  });

  it("заявленный RTP: выплата на честном множителе близка к ставке", () => {
    const stake = 1000;
    const m = 2;
    const fairPayout = potentialPayout(stake, m);
    expect(fairPayout).toBeLessThanOrEqual(stake * m);
    expect(fairPayout * surviveChance(m) / stake).toBeCloseTo(0.97, 2);
  });
});

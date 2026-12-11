import { describe, expect, it } from "vitest";
import {
  CRASH_EXPONENT,
  CRASH_GROWTH,
  flightDuration,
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

  it("момент краша 1.00× не «схлопывает» раунд в ноль секунд", () => {
    expect(flightDuration(1)).toBeGreaterThan(0);
    expect(flightDuration(1)).toBeLessThanOrEqual(0.25);
  });

  it("шанс дожить считается по 0.97 / x и не превышает 100%", () => {
    expect(surviveChance(2)).toBeCloseTo(0.485, 3);
    expect(surviveChance(100)).toBeCloseTo(0.0097, 4);
    expect(surviveChance(0.5)).toBe(1);
  });

  it("выплата округляется вниз и защищена от NaN/отрицательных значений", () => {
    expect(potentialPayout(100, 3.456)).toBe(345);
    expect(potentialPayout(100, 1)).toBe(101);
    expect(potentialPayout(-50, 2)).toBe(0);
    expect(potentialPayout(Number.NaN, 2)).toBe(0);
    expect(floorMultiplier(Number.NaN)).toBe(1);
    expect(floorMultiplier(0.2)).toBe(1.01);
    expect(potentialPayout(100, Number.NaN)).toBe(101);
  });

  it("заявленный RTP: выплата на честном множителе близка к ставке", () => {
    const stake = 1000;
    const m = 2;
    const fairPayout = potentialPayout(stake, m);
    expect(fairPayout).toBeLessThanOrEqual(stake * m);
    expect(fairPayout * surviveChance(m) / stake).toBeCloseTo(0.97, 2);
  });
});

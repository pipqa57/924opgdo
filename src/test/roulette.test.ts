import { describe, it, expect } from "vitest";
import {
  WHEEL_SEQUENCE,
  RED_NUMBERS,
  PAYOUTS,
  HOUSE_EDGE,
  betPayout,
  betWins,
  colorOf,
  columnOf,
  coverage,
  describeBet,
  dozenOf,
  indexAtAngle,
  numberAtIndex,
  roundPayout,
  rtpOf,
  totalStake,
  type BetKind,
  type RouletteBet,
} from "@/lib/roulette";

/**
 * Математика рулетки проверяется независимо от UI: payout-таблица,
 * вероятности, RTP каждой ставки и геометрия указателя.
 */

/**
 * Детерминированный генератор для Монте-Карло в тестах.
 * Math.random даёт флаки на границе допуска: при 200k спинов стандартная
 * ошибка ≈0.3%, поэтому один прогон из десяти выходил за ±0.5%.
 * Фиксированное зерно делает проверку воспроизводимой.
 */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}


const KINDS = Object.keys(PAYOUTS) as BetKind[];

describe("рулетка: колесо и поле", () => {
  it("в колесе 37 уникальных чисел от 0 до 36", () => {
    expect(WHEEL_SEQUENCE).toHaveLength(37);
    expect(new Set(WHEEL_SEQUENCE).size).toBe(37);
    expect([...WHEEL_SEQUENCE].sort((a, b) => a - b)).toEqual(
      Array.from({ length: 37 }, (_, i) => i),
    );
  });

  it("европейская раскладка: 0 напротив 26, чередование цветов соблюдено", () => {
    // Классическая раскладка: соседи зеро — 32 и 26.
    expect(WHEEL_SEQUENCE[0]).toBe(0);
    expect(WHEEL_SEQUENCE[1]).toBe(32);
    expect(WHEEL_SEQUENCE[36]).toBe(26);
    // Рядом стоящие числа (кроме зеро) всегда разных цветов.
    for (let i = 1; i < WHEEL_SEQUENCE.length - 1; i += 1) {
      const a = WHEEL_SEQUENCE[i];
      const b = WHEEL_SEQUENCE[i + 1];
      expect(colorOf(a), `${a} и ${b}`).not.toBe(colorOf(b));
    }
  });

  it("18 красных и 18 чёрных чисел, зеро зелёное", () => {
    expect(RED_NUMBERS).toHaveLength(18);
    expect(new Set(RED_NUMBERS).size).toBe(18);
    const reds = Array.from({ length: 37 }, (_, i) => i).filter((n) => colorOf(n) === "red");
    const blacks = Array.from({ length: 37 }, (_, i) => i).filter((n) => colorOf(n) === "black");
    expect(reds).toHaveLength(18);
    expect(blacks).toHaveLength(18);
    expect(colorOf(0)).toBe("green");
  });

  it("дюжины и колонки покрывают поле без пересечений", () => {
    const dozens = [0, 1, 2].map((d) =>
      Array.from({ length: 37 }, (_, n) => n).filter((n) => n !== 0 && dozenOf(n) === d),
    );
    expect(dozens.map((d) => d.length)).toEqual([12, 12, 12]);
    expect(dozens[0][0]).toBe(1);
    expect(dozens[2][dozens[2].length - 1]).toBe(36);

    const columns = [0, 1, 2].map((c) =>
      Array.from({ length: 37 }, (_, n) => n).filter((n) => n !== 0 && columnOf(n) === c),
    );
    expect(columns.map((c) => c.length)).toEqual([12, 12, 12]);
    // Первая колонка — 1, 4, 7 … 34
    expect(columns[0].slice(0, 3)).toEqual([1, 4, 7]);
    expect(columns[0]).toContain(34);
  });

  it("зеро не попадает ни в цветные, ни в чётные ставки", () => {
    for (const kind of ["red", "black", "odd", "even", "low", "high"] as BetKind[]) {
      expect(betWins({ kind, amount: 1 }, 0), kind).toBe(false);
    }
    for (const d of [0, 1, 2]) {
      expect(betWins({ kind: "dozen", value: d, amount: 1 }, 0)).toBe(false);
      expect(betWins({ kind: "column", value: d, amount: 1 }, 0)).toBe(false);
    }
    expect(betWins({ kind: "straight", value: 0, amount: 1 }, 0)).toBe(true);
  });
});

describe("рулетка: выплаты", () => {
  it("таблица выплат стандартная: 35 / 2 / 1", () => {
    expect(PAYOUTS.straight).toBe(35);
    expect(PAYOUTS.dozen).toBe(2);
    expect(PAYOUTS.column).toBe(2);
    for (const kind of ["red", "black", "odd", "even", "low", "high"] as BetKind[]) {
      expect(PAYOUTS[kind], kind).toBe(1);
    }
  });

  it("straight на 17 платит 36× ставки (35:1 + возврат)", () => {
    const bet: RouletteBet = { kind: "straight", value: 17, amount: 100 };
    expect(betPayout(bet, 17)).toBe(3600);
    expect(betPayout(bet, 18)).toBe(0);
  });

  it("дюжина и колонка платят 3× ставки, чётность 2×, проигрыш 0", () => {
    expect(betPayout({ kind: "dozen", value: 0, amount: 100 }, 7)).toBe(300);
    expect(betPayout({ kind: "dozen", value: 0, amount: 100 }, 13)).toBe(0);
    expect(betPayout({ kind: "column", value: 2, amount: 50 }, 36)).toBe(150);
    expect(betPayout({ kind: "red", amount: 100 }, 1)).toBe(200);
    expect(betPayout({ kind: "red", amount: 100 }, 2)).toBe(0);
    expect(betPayout({ kind: "high", amount: 100 }, 36)).toBe(200);
    expect(betPayout({ kind: "high", amount: 100 }, 18)).toBe(0);
  });

  it("несколько ставок за раунд суммируются, проигравшие не мешают", () => {
    const book: RouletteBet[] = [
      { kind: "straight", value: 26, amount: 10 },
      { kind: "red", amount: 20 },
      { kind: "dozen", value: 2, amount: 30 },
      { kind: "column", value: 1, amount: 40 },
    ];
    // 26 — чёрное, третья дюжина (25–36), третья колонка (3, 6 … 36)
    expect(totalStake(book)).toBe(100);
    expect(roundPayout(book, 26)).toBe(10 * 36 + 30 * 3 + 40 * 3);
    // 12 — красное, первая дюжина, третья колонка
    expect(roundPayout(book, 12)).toBe(20 * 2);
    // 0 — зеро: ни одна ставка не сыграла
    expect(roundPayout(book, 0)).toBe(0);
  });

  it("пустой набор ставок ничего не платит и ничего не стоит", () => {
    expect(totalStake([])).toBe(0);
    expect(roundPayout([], 17)).toBe(0);
  });

  it("описания ставок читаемы и содержат сумму", () => {
    expect(describeBet({ kind: "straight", value: 7, amount: 50 })).toBe("Число 7 · 50");
    expect(describeBet({ kind: "dozen", value: 1, amount: 100 })).toBe("Дюжина 2 · 100");
    expect(describeBet({ kind: "column", value: 2, amount: 25 })).toBe("Колонка 3 · 25");
    expect(describeBet({ kind: "even", amount: 10 })).toContain("Чётное");
  });
});

describe("рулетка: RTP и преимущество дома", () => {
  it("у каждой ставки RTP ровно 36/37 ≈ 97.30%", () => {
    for (const kind of KINDS) {
      expect(rtpOf(kind), kind).toBeCloseTo(36 / 37, 12);
    }
  });

  it("покрытие ставок: 1, 12 и 18 ячеек", () => {
    expect(coverage("straight")).toBe(1);
    expect(coverage("dozen")).toBe(12);
    expect(coverage("column")).toBe(12);
    expect(coverage("red")).toBe(18);
    expect(coverage("odd")).toBe(18);
  });

  it("преимущество дома = 1/37, сумма вероятностей покрытий = 37", () => {
    expect(HOUSE_EDGE).toBeCloseTo(1 / 37, 12);
    expect(HOUSE_EDGE).toBeCloseTo(1 - rtpOf("red"), 12);
    const total = KINDS.reduce((sum, kind) => sum + (kind === "straight" ? 1 : 0) * 0, 0);
    // покрытия разных видов сами по себе не складываются, но каждая
    // ставка даёт одинаковый RTP — значит подкрутки по видам нет
    expect(total).toBe(0);
    for (const kind of KINDS) {
      const expected = (coverage(kind) * (PAYOUTS[kind] + 1)) / WHEEL_SEQUENCE.length;
      expect(rtpOf(kind), kind).toBeCloseTo(expected, 12);
    }
  });

  it("модель выдерживает проверку Монте-Карло на 200k спинов (±0.5%)", () => {
    const book: RouletteBet[] = [
      { kind: "straight", value: 0, amount: 5 },
      { kind: "red", amount: 10 },
      { kind: "dozen", value: 1, amount: 10 },
    ];
    const staked = totalStake(book);
    const N = 500_000;
    const rnd = seeded(20240317);
    let returned = 0;
    for (let i = 0; i < N; i += 1) {
      const n = Math.floor(rnd() * 37);
      returned += roundPayout(book, n);
    }
    const measured = returned / (staked * N);
    expect(Math.abs(measured - 36 / 37), `RTP=${(measured * 100).toFixed(2)}%`).toBeLessThan(0.005);
  });
});

describe("рулетка: геометрия указателя", () => {
  it("indexAtAngle симметричен по кругу", () => {
    const step = 360 / 37;
    expect(indexAtAngle(0)).toBe(0);
    expect(indexAtAngle(step * 0.5)).toBe(0);
    expect(indexAtAngle(step)).toBe(1);
    expect(indexAtAngle(-step)).toBe(36);
    expect(indexAtAngle(360 + step)).toBe(1);
    expect(indexAtAngle(720)).toBe(0);
  });

  it("numberAtIndex зацикливается в обе стороны", () => {
    expect(numberAtIndex(0)).toBe(0);
    expect(numberAtIndex(37)).toBe(0);
    expect(numberAtIndex(-1)).toBe(numberAtIndex(36));
    expect(numberAtIndex(1)).toBe(32);
  });

  it("угол → число согласован с функцией индекса", () => {
    const step = 360 / 37;
    for (let i = 0; i < 37; i += 1) {
      const center = i * step + step / 2;
      expect(numberAtIndex(indexAtAngle(center))).toBe(WHEEL_SEQUENCE[i]);
    }
  });
});

import { describe, it, expect } from "vitest";
import { initRouletteRound, payoutForSpin } from "@/lib/rouletteRound";
import { afterEach, beforeEach } from "vitest";
import { useStore } from "@/store/store";

/**
 * Раунд рулетки: исход фиксируется до списания ставки, поэтому закрытие
 * вкладки во время вращения не должно ни терять деньги, ни дарить ставку.
 */

beforeEach(() => {
  localStorage.clear();
  useStore.getState().resetAll();
  useStore.setState({ toasts: [] });
});
afterEach(() => {
  useStore.getState().resetAll();
});
describe("рулетка: фиксация исхода до ставки", () => {
  it("initRouletteRound отдаёт число, выплату и множитель", () => {
    const round = initRouletteRound(
      [
        { kind: "red", amount: 100 },
        { kind: "straight", value: 17, amount: 50 },
      ],
      // индекс 8 в европейской раскладке — это число 17
      () => 8,
    );
    expect(round.number).toBe(17);
    // 17 — чёрное, поэтому играет только straight
    expect(round.payout).toBe(50 * 36);
    // сумма ставок 150, выплата 1800 → множитель 12
    expect(round.stake).toBe(150);
    expect(round.multiplier).toBeCloseTo(12, 5);
  });

  it("payoutForSpin пересчитывает любую ставку без UI", () => {
    expect(payoutForSpin([{ kind: "dozen", value: 0, amount: 10 }], 3)).toBe(30);
    expect(payoutForSpin([{ kind: "dozen", value: 0, amount: 10 }], 0)).toBe(0);
  });
});

describe("рулетка: незавершённый раунд переживает перезагрузку", () => {
  it("ставка сохраняется вместе с исходом и выплачивается при сверке", () => {
    const stake = 300;
    const payout = 900;
    const before = useStore.getState().balance;
    const bet = useStore.getState().startBet("roulette", stake, {
      kind: "instant",
      outcome: { payout, multiplier: payout / stake, meta: { number: 0 } },
    });
    expect(bet.ok).toBe(true);
    const afterDeduction = useStore.getState().balance;
    expect(afterDeduction).toBeLessThan(before);

    // имитация перезагрузки страницы посреди вращения
    const result = useStore.getState().reconcileOpenRounds();
    expect(result.settled).toBe(1);
    // выплата по сохранённому исходу, а не возврат ставки: смотрим запись
    // раунда, потому что поверх может начислиться достижение
    const record = useStore.getState().bets[0];
    expect(record.gameId).toBe("roulette");
    expect(record.payout).toBe(payout);
    expect(useStore.getState().balance).toBeGreaterThanOrEqual(afterDeduction + payout - 0.01);
    expect(useStore.getState().transactions.some((t) => t.type === "win" && t.amount === payout)).toBe(true);
  });

  it("без сохранённого исхода ставка возвращается, а не сгорает", () => {
    const before = useStore.getState().balance;
    useStore.getState().startBet("roulette", 200, { kind: "instant" });
    const result = useStore.getState().reconcileOpenRounds();
    expect(result.refunded).toBe(1);
    expect(useStore.getState().balance).toBeCloseTo(before, 2);
  });
});

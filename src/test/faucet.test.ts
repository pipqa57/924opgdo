import { beforeEach, describe, expect, it } from "vitest";
import { START_BALANCE, useStore } from "@/store/store";

const reset = () => {
  useStore.getState().resetAll();
  useStore.setState({ toasts: [], lastFaucet: 0 });
};

describe("кран спасения", () => {
  beforeEach(reset);

  it("начисляет 500 монет при нулевом балансе", () => {
    useStore.setState({ balance: 0 });
    const res = useStore.getState().faucet();
    expect(res.ok).toBe(true);
    expect(res.amount).toBe(500);
    expect(useStore.getState().balance).toBe(500);
    expect(useStore.getState().transactions[0].note).toMatch(/кран/i);
  });

  it("не даёт бесконечно печатать деньги при крупном балансе", () => {
    useStore.setState({ balance: START_BALANCE });
    const res = useStore.getState().faucet();
    expect(res.ok).toBe(false);
    expect(useStore.getState().balance).toBe(START_BALANCE);
  });

  it("держит кулдаун между выдачами", () => {
    useStore.setState({ balance: 0 });
    expect(useStore.getState().faucet().ok).toBe(true);
    useStore.setState({ balance: 0 });
    const second = useStore.getState().faucet();
    expect(second.ok).toBe(false);
    expect(second.nextIn).toBeGreaterThan(0);
    expect(useStore.getState().balance).toBe(0);
  });

  it("не позволяет уйти в NaN даже если баланс испорчен", () => {
    useStore.setState({ balance: Number.NaN, lastFaucet: 0 });
    useStore.getState().faucet();
    expect(Number.isFinite(useStore.getState().balance)).toBe(true);
  });
});

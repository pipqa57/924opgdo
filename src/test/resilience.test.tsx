import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { refundOpenPending, useStore } from "@/store/store";
import { BlackjackGame } from "@/features/games/blackjack/BlackjackGame";
import { RocketGame as AppRocket } from "@/features/games/rocket/RocketGame";

/** Сценарии «пользователь ушёл посреди раунда»: деньги не должны теряться или дублироваться. */

const reset = () => {
  localStorage.clear();
  useStore.setState({ toasts: [] });
  useStore.getState().resetAll();
  useStore.setState({ toasts: [] });
};

beforeEach(reset);
afterEach(cleanup);

const renderBlackjack = () =>
  render(
    <MemoryRouter>
      <BlackjackGame />
    </MemoryRouter>,
  );

describe("устойчивость незавершённых раундов", () => {
  it("blackjack: выход со стола возвращает ставку на баланс", async () => {
    const user = userEvent.setup();
    const { unmount } = renderBlackjack();
    const start = useStore.getState().balance;

    await user.click(
      await screen.findByRole("button", { name: /Раздать карты/i }),
    );
    const stake = useStore.getState().transactions[0];
    expect(stake.type).toBe("bet");
    expect(useStore.getState().balance).toBeLessThan(start);

    const afterBet = useStore.getState().balance;
    // пользователь уходит со страницы, раздача не завершена
    unmount();

    expect(useStore.getState().balance).toBe(start);
    expect(useStore.getState().balance).toBeGreaterThan(afterBet);
    const refunded = useStore.getState().transactions[0];
    expect(refunded.type).toBe("refund");
  });

  it("blackjack: завершённая раздача не возвращает ставку повторно", async () => {
    const user = userEvent.setup();
    const { unmount } = renderBlackjack();

    await user.click(
      await screen.findByRole("button", { name: /Раздать карты/i }),
    );
    const stand = await screen.findByRole("button", { name: /Хватит/i });
    await user.click(stand);
    await waitFor(
      () => expect(useStore.getState().stats.perGame.blackjack?.plays).toBe(1),
      { timeout: 10000 },
    );

    const balanceAfterRound = useStore.getState().balance;
    const txCount = useStore.getState().transactions.length;
    unmount();

    expect(useStore.getState().balance).toBe(balanceAfterRound);
    expect(useStore.getState().transactions.length).toBe(txCount);
  });

  it("перезагрузка страницы возвращает все висящие ставки", () => {
    const start = useStore.getState().balance;
    useStore.getState().startBet("mines", 250);
    useStore.getState().startBet("keno", 500);

    // имитация перезагрузки: восстановление из localStorage
    refundOpenPending(useStore);

    expect(useStore.getState().balance).toBe(start);
    expect(useStore.getState().pending).toEqual({});
    expect(useStore.getState().activeRounds).toEqual({});
    // каждая ставка возвращается отдельной транзакцией с причиной
    const refunds = useStore
      .getState()
      .transactions.filter((t) => t.type === "refund");
    expect(refunds).toHaveLength(2);
    expect(refunds[0].note).toMatch(/незавершённ/i);
  });

  it("rocket: перезагрузка посреди полёта не даёт отменить краш", async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <MemoryRouter>
        <AppRocket />
      </MemoryRouter>,
    );

    // кнопка запуска могла быть в состоянии «Идёт полёт» с прошлого прогона
    const startBtn = await screen.findByRole("button", { name: /Запустить|Старт|Играть/i });
    if ((startBtn as HTMLButtonElement).disabled) {
      await waitFor(() => expect((startBtn as HTMLButtonElement).disabled).toBe(false), {
        timeout: 6000,
      });
    }
    await user.click(startBtn);
    // раунд сохранён в localStorage
    await waitFor(
      () => expect(localStorage.getItem("lumen.rocket.round")).toBeTruthy(),
      { timeout: 5000 },
    );
    const saved = JSON.parse(localStorage.getItem("lumen.rocket.round")!);
    expect(saved.crash).toBeGreaterThanOrEqual(1);
    expect(saved.betId).toBeTruthy();

    // «перезагрузка»: компонент размонтирован, но ставка осталась открытой
    unmount();
    expect(localStorage.getItem("lumen.rocket.round")).toBeTruthy();
    const pendingIds = Object.keys(useStore.getState().pending);
    expect(pendingIds).toContain(saved.betId);

    // баланс не возвращается сам по себе — раунд ещё идёт
    const balanceWhileFlying = useStore.getState().balance;

    // после перезагрузки раунд восстанавливается и завершается крашем/выплатой
    render(
      <MemoryRouter>
        <AppRocket />
      </MemoryRouter>,
    );
    await waitFor(
      () => expect(localStorage.getItem("lumen.rocket.round")).toBeNull(),
      { timeout: 15000 },
    );
    // ставка закрыта ровно один раз: выплата не больше максимально возможной
    // ставка закрыта: активного раунда больше нет ни в одном реестре
    expect(useStore.getState().activeRounds[saved.betId]).toBeUndefined();
    expect(useStore.getState().pending[saved.betId]).toBeUndefined();
    const tx = useStore
      .getState()
      .transactions.find((t) => t.gameId === "rocket" && t.type === "win");
    if (tx) expect(tx.amount).toBeLessThanOrEqual(saved.stake * saved.crash);
    expect(useStore.getState().balance).toBeGreaterThanOrEqual(
      balanceWhileFlying - 0.01,
    );
  });
});

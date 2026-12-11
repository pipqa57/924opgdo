import { beforeEach, describe, expect, it } from "vitest";
import {
  refundOpenPending,
  START_BALANCE,
  STORE_VERSION,
  useStore,
} from "@/store/store";
import { ACHIEVEMENTS } from "@/data/achievements";

/** Сбрасываем прогресс и «выключаем» автонаграды достижений, чтобы проверять чистую арифметику. */
const reset = (withAchievements = true) => {
  useStore.getState().resetAll();
  const seeded = withAchievements
    ? Object.fromEntries(
        ACHIEVEMENTS.map((a) => [a.id, new Date().toISOString()]),
      )
    : {};
  useStore.setState({ toasts: [], achievements: seeded, xp: 0 });
};

describe("виртуальный кошелёк", () => {
  beforeEach(reset);

  it("стартовый баланс — 10 000 монет", () => {
    expect(useStore.getState().balance).toBe(START_BALANCE);
  });

  it("пополнение зачисляется мгновенно и пишется в историю", () => {
    const before = useStore.getState().transactions.length;
    useStore.getState().deposit(123456);
    expect(useStore.getState().balance).toBe(START_BALANCE + 123456);
    const tx = useStore.getState().transactions[0];
    expect(tx.type).toBe("deposit");
    expect(tx.amount).toBe(123456);
    expect(tx.balanceAfter).toBe(START_BALANCE + 123456);
    expect(useStore.getState().transactions.length).toBe(before + 1);
  });

  it("пополнение без верхнего лимита", () => {
    useStore.getState().deposit(1_000_000_000);
    expect(useStore.getState().balance).toBe(START_BALANCE + 1_000_000_000);
    useStore.getState().deposit(500_000_000);
    expect(useStore.getState().balance).toBe(START_BALANCE + 1_500_000_000);
  });

  it("установка точного баланса", () => {
    useStore.getState().setBalance(777);
    expect(useStore.getState().balance).toBe(777);
    expect(useStore.getState().transactions[0].type).toBe("adjust");
    useStore.getState().setBalance(0);
    expect(useStore.getState().balance).toBe(0);
  });

  it("ставка списывается ровно один раз", () => {
    const start = useStore.getState().balance;
    const res = useStore.getState().startBet("plinko", 100);
    expect(res.ok).toBe(true);
    expect(useStore.getState().balance).toBe(start - 100);

    // повторный расчёт той же ставки не должен начислять выигрыш дважды
    useStore.getState().finishBet(res.betId!, { payout: 300, multiplier: 3 });
    expect(useStore.getState().balance).toBe(start - 100 + 300);
    useStore.getState().finishBet(res.betId!, { payout: 300, multiplier: 3 });
    expect(useStore.getState().balance).toBe(start - 100 + 300);
  });

  it("нельзя начать два параллельных раунда в одной игре", () => {
    const a = useStore.getState().startBet("dice", 50);
    const b = useStore.getState().startBet("dice", 50);
    expect(a.ok).toBe(true);
    expect(b.ok).toBe(false);
    expect(useStore.getState().balance).toBe(START_BALANCE - 50);
  });

  it("ставка больше баланса отклоняется", () => {
    const res = useStore.getState().startBet("plinko", START_BALANCE + 1);
    expect(res.ok).toBe(false);
    expect(useStore.getState().balance).toBe(START_BALANCE);
  });

  it("возврат ставки восстанавливает баланс", () => {
    const res = useStore.getState().startBet("mines", 250);
    expect(useStore.getState().balance).toBe(START_BALANCE - 250);
    useStore.getState().refundBet(res.betId!);
    expect(useStore.getState().balance).toBe(START_BALANCE);
    useStore.getState().refundBet(res.betId!);
    expect(useStore.getState().balance).toBe(START_BALANCE);
  });

  it("выигрыш обновляет статистику и серии", () => {
    const res = useStore.getState().startBet("rocket", 100);
    useStore.getState().finishBet(res.betId!, { payout: 250, multiplier: 2.5 });
    const s = useStore.getState().stats;
    expect(s.gamesPlayed).toBe(1);
    expect(s.wins).toBe(1);
    expect(s.totalWagered).toBe(100);
    expect(s.biggestMultiplier).toBe(2.5);
    expect(s.currentStreak).toBe(1);
    expect(s.perGame.rocket.plays).toBe(1);
  });

  it("проигрыш обнуляет текущую серию", () => {
    let r = useStore.getState().startBet("dice", 10);
    useStore.getState().finishBet(r.betId!, { payout: 20, multiplier: 2 });
    r = useStore.getState().startBet("dice", 10);
    useStore.getState().finishBet(r.betId!, { payout: 0, multiplier: 0 });
    expect(useStore.getState().stats.currentStreak).toBe(0);
    expect(useStore.getState().stats.losses).toBe(1);
  });

  it("завершённые раунды сохраняются в историю", () => {
    const res = useStore.getState().startBet("limbo", 30);
    useStore
      .getState()
      .finishBet(res.betId!, {
        payout: 90,
        multiplier: 3,
        meta: { target: 2 },
      });
    const bet = useStore.getState().bets[0];
    expect(bet.gameId).toBe("limbo");
    expect(bet.payout).toBe(90);
    expect(bet.won).toBe(true);
    expect(bet.meta?.target).toBe(2);
  });

  it("ежедневный бонус выдаётся один раз в день", () => {
    const first = useStore.getState().claimDaily();
    expect(first.ok).toBe(true);
    expect(first.amount).toBeGreaterThan(0);
    const second = useStore.getState().claimDaily();
    expect(second.ok).toBe(false);
    expect(useStore.getState().canClaimDaily()).toBe(false);
  });

  it("достижение за первую ставку выдаётся и начисляет награду", () => {
    reset(false);
    const res = useStore.getState().startBet("plinko", 100);
    useStore.getState().finishBet(res.betId!, { payout: 0, multiplier: 0 });
    const unlocked = useStore.getState().achievements;
    expect(unlocked["first-bet"]).toBeTruthy();
    expect(unlocked["first-win"]).toBeUndefined();
  });

  it("избранное переключается", () => {
    const before = useStore.getState().favorites.includes("rocket");
    useStore.getState().toggleFavorite("rocket");
    expect(useStore.getState().favorites.includes("rocket")).toBe(!before);
    useStore.getState().toggleFavorite("rocket");
    expect(useStore.getState().favorites.includes("rocket")).toBe(before);
  });

  it("недавние игры не дублируются и ограничены 8", () => {
    const push = useStore.getState().pushRecent;
    ["plinko", "dice", "mines", "plinko"].forEach(push);
    expect(useStore.getState().recent[0]).toBe("plinko");
    expect(new Set(useStore.getState().recent).size).toBe(
      useStore.getState().recent.length,
    );
    [
      "rocket",
      "limbo",
      "keno",
      "wheel",
      "baccarat",
      "blackjack",
      "plinko",
      "dice",
      "mines",
    ].forEach(push);
    expect(useStore.getState().recent.length).toBe(8);
  });

  it("сброс прогресса возвращает стартовое состояние", () => {
    useStore.getState().deposit(5000);
    useStore.getState().resetAll();
    expect(useStore.getState().balance).toBe(START_BALANCE);
    expect(useStore.getState().bets.length).toBe(0);
    expect(useStore.getState().stats.gamesPlayed).toBe(0);
  });

  it("instant-раунд с известным исходом выплачивается при перезагрузке", () => {
    const start = useStore.getState().balance;
    const bet = useStore.getState().startBet("plinko", 500, {
      kind: "instant",
      outcome: { payout: 1250, multiplier: 2.5, meta: { bucket: 5 } },
    });
    expect(bet.ok).toBe(true);
    // имитация перезагрузки: сверка открытых раундов в свежей сессии
    const result = useStore.getState().reconcileOpenRounds();
    expect(result.settled).toBe(1);
    expect(result.refunded).toBe(0);
    expect(useStore.getState().balance).toBe(start - 500 + 1250);
    expect(useStore.getState().bets[0].payout).toBe(1250);
    expect(useStore.getState().activeRounds[bet.betId!]).toBeUndefined();
  });

  it("interactive-раунд без resume возвращает ставку (игрок ничего не видел)", () => {
    const start = useStore.getState().balance;
    useStore.getState().startBet("mines", 250, { kind: "interactive" });
    const result = useStore.getState().reconcileOpenRounds();
    expect(result.refunded).toBe(1);
    expect(useStore.getState().balance).toBe(start);
    expect(useStore.getState().transactions[0].type).toBe("refund");
  });

  it("interactive-раунд с resume ждёт продолжения, деньги не двигаются", () => {
    const start = useStore.getState().balance;
    useStore.getState().startBet("rocket", 400, {
      kind: "interactive",
      resume: { crashSeed: "abc", startedAt: 123 },
    });
    const result = useStore.getState().reconcileOpenRounds();
    expect(result.resumed).toHaveLength(1);
    expect(useStore.getState().balance).toBe(start - 400);
  });

  it("повторная сверка ничего не начисляет", () => {
    useStore.getState().startBet("dice", 100, { kind: "instant" });
    useStore.getState().reconcileOpenRounds();
    const after = useStore.getState().balance;
    const second = useStore.getState().reconcileOpenRounds();
    expect(second.settled + second.refunded).toBe(0);
    expect(useStore.getState().balance).toBe(after);
  });

  it("ничья не считается поражением и не рвёт серию", () => {
    let r = useStore.getState().startBet("blackjack", 100);
    useStore.getState().finishBet(r.betId!, { payout: 200, multiplier: 2 });
    expect(useStore.getState().stats.currentStreak).toBe(1);
    r = useStore.getState().startBet("baccarat", 100);
    useStore.getState().finishBet(r.betId!, { payout: 100, multiplier: 1 });
    const s = useStore.getState().stats;
    expect(s.pushes).toBe(1);
    expect(s.losses).toBe(0);
    expect(s.wins).toBe(1);
    expect(s.currentStreak).toBe(1);
    expect(useStore.getState().bets[0].outcome).toBe("push");
  });

  it("за один раунд начисляются награды за все пройденные уровни", () => {
    useStore.getState().setBalance(1_000_000);
    const before = useStore.getState().xp;
    const r = useStore.getState().startBet("dice", 1_000_000);
    // огромный выигрыш прокачивает сразу несколько уровней
    useStore.getState().finishBet(r.betId!, {
      payout: 900_000_000,
      multiplier: 900,
    });
    const rewards = useStore
      .getState()
      .transactions.filter((t) => t.note.startsWith("Награда за уровни"));
    expect(rewards.length).toBe(1);
    const levels = useStore.getState().activity.filter((a) => a.kind === "level");
    expect(levels.length).toBeGreaterThan(1);
    expect(useStore.getState().xp).toBeGreaterThan(before);
  });

  it("перезагрузка страницы восстанавливает баланс и активные раунды из localStorage", async () => {
    const start = useStore.getState().balance;
    const bet = useStore.getState().startBet("mines", 300, {
      kind: "interactive",
      resume: { mines: 3 },
    });
    expect(bet.ok).toBe(true);
    const snapshot = useStore.getState();

    // «перезагрузка»: читаем то, что реально легло в localStorage
    const persisted = JSON.parse(
      localStorage.getItem("lumen.casino.v1") ?? "{}",
    );
    expect(persisted.state.activeRounds).toBeTruthy();
    expect(persisted.state.activeRounds[bet.betId!].stake).toBe(300);
    expect(persisted.state.balance).toBe(snapshot.balance);
    expect(persisted.state.balance).toBe(start - 300);
    expect(persisted.state.pending).toBeUndefined();
    // версия схемы поднята до 3 вместе с миграцией колесо → рулетка
    expect(persisted.version).toBe(STORE_VERSION);
  });
});

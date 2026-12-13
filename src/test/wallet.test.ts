import { beforeEach, describe, expect, it } from "vitest";
import { refundOpenPending, START_BALANCE, useStore } from "@/store/store";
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

  it("незавершённые ставки возвращаются при перезагрузке страницы", () => {
    const start = useStore.getState().balance;
    // две «зависшие» ставки, как будто вкладку закрыли посреди раунда
    useStore.getState().startBet("plinko", 500);
    useStore.getState().startBet("rocket", 250);
    expect(useStore.getState().balance).toBe(start - 750);
    expect(Object.keys(useStore.getState().pending)).toHaveLength(2);

    const refunded = refundOpenPending(useStore);

    expect(refunded).toBe(750);
    expect(useStore.getState().balance).toBe(start);
    expect(useStore.getState().pending).toEqual({});
    expect(useStore.getState().transactions[0].type).toBe("refund");
    expect(useStore.getState().transactions[0].amount).toBe(750);
  });

  it("повторный возврат ничего не начисляет", () => {
    const start = useStore.getState().balance;
    useStore.getState().startBet("dice", 100);
    refundOpenPending(useStore);
    const after = useStore.getState().balance;
    expect(refundOpenPending(useStore)).toBe(0);
    expect(useStore.getState().balance).toBe(after);
    expect(after).toBe(start);
  });

  it("магазин лисы: покупка списывает монеты, надевает предмет и повышает кешбек", () => {
    const start = useStore.getState().balance;
    expect(useStore.getState().foxCashbackPct()).toBe(0);

    const buyCap = useStore.getState().buyFoxItem("cap-street");
    expect(buyCap.ok).toBe(true);
    expect(useStore.getState().balance).toBe(start - 500);
    expect(useStore.getState().foxWardrobe.owned).toContain("cap-street");
    expect(useStore.getState().foxWardrobe.equipped.headwear).toBe("cap-street");
    expect(useStore.getState().foxCashbackPct()).toBe(2);

    // покупка более дорогого головного убора заменяет слот и увеличивает кешбек
    useStore.getState().deposit(20000);
    const buyCrown = useStore.getState().buyFoxItem("crown-gold");
    expect(buyCrown.ok).toBe(true);
    expect(useStore.getState().foxWardrobe.equipped.headwear).toBe("crown-gold");
    expect(useStore.getState().foxCashbackPct()).toBe(8);

    // снятие снижает кешбек до 0, повторное надевание возвращает 8%
    useStore.getState().equipFoxItem("headwear", null);
    expect(useStore.getState().foxCashbackPct()).toBe(0);
    useStore.getState().equipFoxItem("headwear", "crown-gold");
    expect(useStore.getState().foxCashbackPct()).toBe(8);
  });

  it("сеты одежды лисы дают бонус только при полном комплекте и открывают достижения", () => {
    reset(false);
    useStore.getState().deposit(200_000);

    // Покупка одного предмета открывает достижение fox-first, но сет-бонус не даёт
    useStore.getState().buyFoxItem("cap-street");
    expect(useStore.getState().achievements["fox-first"]).toBeTruthy();

    useStore.getState().buyFoxItem("shades-aviator");
    useStore.getState().buyFoxItem("scarf-crimson");
    expect(useStore.getState().achievements["fox-style"]).toBeTruthy();

    // Все 3 предмета сета «Стрит-стайл»: 2 + 2 + 3 = 7% + 4% бонус сета = 11%
    expect(useStore.getState().foxCashbackPct()).toBe(11);
  });

  it("дневная статистика, честный хэш раунда и джекпот обновляются при завершении ставки", () => {
    const jackpotBefore = useStore.getState().hallJackpot;
    const res = useStore.getState().startBet("dice", 200);
    useStore.getState().finishBet(res.betId!, { payout: 400, multiplier: 2 });

    const state = useStore.getState();
    const bet = state.bets[0];
    expect(bet.fair).toBeTruthy();
    expect(bet.fair?.nonce).toBe(1);
    expect(bet.fair?.hash).toMatch(/^[a-f0-9]+$/i);
    expect(state.hallJackpot).toBeGreaterThan(jackpotBefore);

    const todayKey = new Date().toISOString().slice(0, 10);
    expect(state.stats.daily[todayKey]?.wins).toBe(1);
    expect(state.stats.daily[todayKey]?.games).toContain("dice");
  });

  it("дождь монет в чате начисляет награду только один раз на dropId", () => {
    const start = useStore.getState().balance;
    const first = useStore.getState().claimChatRain("rain-test-1", 350);
    expect(first.ok).toBe(true);
    expect(useStore.getState().balance).toBe(start + 350);

    const second = useStore.getState().claimChatRain("rain-test-1", 350);
    expect(second.ok).toBe(false);
    expect(useStore.getState().balance).toBe(start + 350);
  });
});

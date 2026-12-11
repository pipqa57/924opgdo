import { describe, it, expect } from "vitest";
import { CATALOG_BY_ID, CATALOG_GAMES, GAMES, GAMES_BY_ID, SLOT_GAMES } from "@/data/games";
import { INSTANT_GAMES, isInteractiveGame } from "@/lib/roundPolicy";
import { PAYOUTS, rtpOf } from "@/lib/roulette";

/** Проверяем структуру каталога: одна механика — один пункт. */
describe("каталог: дедупликация механик", () => {
  it("шесть автоматов собраны в одну категорию «Слоты»", () => {
    expect(SLOT_GAMES).toHaveLength(6);
    for (const g of SLOT_GAMES) {
      expect(g.category).toBe("slots");
      expect(g.family).toBe("slots");
      expect(g.mechanics, `${g.id}: нужна строка механике`).toBeTruthy();
    }
    // уникальные описания механики — иначе карточки неразличимы
    const mechanics = new Set(SLOT_GAMES.map((g) => g.mechanics));
    expect(mechanics.size).toBe(6);
  });

  it("в каталоге слоты представлены одним пунктом со ссылкой на витрину", () => {
    const slotEntries = CATALOG_GAMES.filter((g) => g.category === "slots");
    expect(slotEntries).toHaveLength(1);
    expect(slotEntries[0].id).toBe("slots");
    expect(CATALOG_BY_ID.slots).toBeTruthy();
    // группа не ломает адреса автоматов
    for (const g of SLOT_GAMES) expect(GAMES_BY_ID[g.id]).toBeTruthy();
  });

  it("прежние идентификаторы автоматов живы и не переименованы", () => {
    const ids = SLOT_GAMES.map((g) => g.id).sort();
    expect(ids).toEqual(
      [
        "slots-classic",
        "slots-diamond",
        "slots-fruit",
        "slots-lucky777",
        "slots-megaspin",
        "slots-neon",
      ].sort(),
    );
  });

  it("в каталоге нет двух режимов с одинаковым названием", () => {
    const names = CATALOG_GAMES.map((g) => g.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("Кости и Лимбо различаются решением игрока, Блэкджек и Баккара — циклом", () => {
    const dice = GAMES_BY_ID.dice;
    const limbo = GAMES_BY_ID.limbo;
    const bj = GAMES_BY_ID.blackjack;
    const bac = GAMES_BY_ID.baccarat;
    // Кости: порог + сторона; Лимбо: только цель-множитель
    expect(dice.description).toMatch(/порог/i);
    expect(dice.description).toMatch(/меньше|больше/i);
    expect(limbo.description).toMatch(/множитель/i);
    // Блэкджек: решения по ходу; Баккара: одно решение до раздачи
    expect(bj.description).toMatch(/решаете|Hit|взять/i);
    expect(bac.description).toMatch(/Решений нет|фиксированн/i);
    // и они не одно и то же по категории арта
    expect(bj.art).not.toBe(bac.art);
  });

  it("рулетка заменила колесо, адрес /game/wheel остался алиасом", () => {
    expect(GAMES_BY_ID.wheel).toBeUndefined();
    expect(GAMES_BY_ID.roulette).toBeTruthy();
    expect(GAMES_BY_ID.roulette.rtp).toBeCloseTo(97.3, 1);
    // рулетка — мгновенная игра: исход известен до анимации
    expect(INSTANT_GAMES.has("roulette")).toBe(true);
    expect(isInteractiveGame("roulette")).toBe(false);
  });

  it("у каждой игры каталога есть маршрут и положительный лимит", () => {
    for (const g of CATALOG_GAMES) {
      expect(g.id, g.name).toBeTruthy();
      expect(g.minBet, g.id).toBeGreaterThan(0);
      expect(g.maxBet, g.id).toBeGreaterThanOrEqual(g.minBet);
      expect(g.rtp, g.id).toBeGreaterThan(90);
      expect(g.rtp, g.id).toBeLessThanOrEqual(100);
    }
  });

  it("RTP рулетки в каталоге совпадает с расчётным 36/37", () => {
    expect(GAMES_BY_ID.roulette.rtp).toBeCloseTo((rtpOf("red") * 100), 1);
    // таблица выплат не «подкручена» маркетингом
    expect(PAYOUTS.straight).toBe(35);
  });
});

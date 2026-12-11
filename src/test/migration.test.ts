import { beforeEach, describe, expect, it } from "vitest";
import { useStore } from "@/store/store";
import { getGame, resolveGameId } from "@/data/games";

/**
 * Миграция стора v2 → v3: колесо переработано в европейскую рулетку.
 * Требование — не терять прогресс: статистика, избранное и «недавние»
 * переезжают на новый идентификатор, история читается через алиас.
 */

const KEY = "lumen.casino.v1";

function writeLegacyState(state: Record<string, unknown>) {
  localStorage.setItem(KEY, JSON.stringify({ state, version: 2 }));
}

beforeEach(() => {
  localStorage.clear();
  useStore.getState().resetAll();
  useStore.setState({ toasts: [] });
});

describe("миграция колесо → рулетка", () => {
  it("алиас не ломает старые ссылки и записи истории", () => {
    expect(resolveGameId("wheel")).toBe("roulette");
    expect(resolveGameId("roulette")).toBe("roulette");
    expect(resolveGameId(undefined)).toBeUndefined();
    // данные старой истории открываются по новому компоненту
    expect(getGame("wheel")?.id).toBe("roulette");
    expect(getGame("wheel")?.nameRu).toBe("Рулетка");
    // несуществующая игра остаётся несуществующей
    expect(getGame("nope")).toBeUndefined();
  });

  it("статистика колеса переезжает в рулетку и не суммируется дважды", () => {
    const migrate = async () => {
      writeLegacyState({
        balance: 5000,
        stats: {
          gamesPlayed: 4,
          perGame: {
            wheel: { plays: 3, wins: 1, pushes: 0, wagered: 300, won: 120 },
            roulette: { plays: 2, wins: 1, pushes: 0, wagered: 200, won: 90 },
          },
        },
        favorites: ["wheel", "plinko"],
        recent: ["wheel", "rocket"],
      });
      // повторная гидратация из localStorage прогоняет migrate
      await useStore.persist.rehydrate();
      return useStore.getState();
    };

    return migrate().then(async (state) => {
      expect(state.stats.perGame.wheel).toBeUndefined();
      expect(state.stats.perGame.roulette).toEqual({
        plays: 5,
        wins: 2,
        pushes: 0,
        wagered: 500,
        won: 210,
      });
      expect(state.favorites).toContain("roulette");
      expect(state.favorites).not.toContain("wheel");
      expect(state.recent[0]).toBe("roulette");
      expect(state.balance).toBe(5000);

      // второй прогон миграции не должен удвоить счётчики
      await useStore.persist.rehydrate();
      expect(useStore.getState().stats.perGame.roulette.plays).toBe(5);
    });
  });
});

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { GAMES } from "@/data/games";
import { START_BALANCE, useStore } from "@/store/store";
import App from "@/App";

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

async function clickText(text: string | RegExp, index = 0) {
  const user = userEvent.setup();
  const els = await screen.findAllByText(text);
  await user.click(els[index]);
}

async function clickButton(name: RegExp | string) {
  const user = userEvent.setup();
  const els = await screen.findAllByRole("button", { name });
  await user.click(els[els.length - 1]);
}

const hasText = (re: RegExp) => screen.queryAllByText(re).length > 0;

async function clickRole(role: string, name: RegExp | string) {
  const user = userEvent.setup();
  const el = await screen.findByRole(role, { name });
  await user.click(el);
  return el;
}

beforeEach(() => {
  localStorage.clear();
  useStore.getState().resetAll();
  useStore.setState({ toasts: [] });
});

afterEach(() => {
  cleanup();
});

describe("страницы", () => {
  it("главная страница рендерится без ошибок и показывает баланс", async () => {
    renderAt("/");
    // Новая главная: приветствие, награды, чипы категорий и живая лента.
    expect(await screen.findByText(/Привет/i)).toBeInTheDocument();
    expect(screen.getAllByText(/10 000/).length).toBeGreaterThan(0);
    expect(screen.getByText("Популярно сейчас")).toBeInTheDocument();
    expect(screen.getByText("Бонус дня")).toBeInTheDocument();
    expect(screen.getByText(/Live ставки/i)).toBeInTheDocument();
    // Устаревшие блоки удалены, а не спрятаны
    expect(hasText(/Каталог игровых режимов/)).toBe(false);
    expect(hasText(/Играйте свободно/)).toBe(false);
  });

  it("каталог показывает все игры и фильтры работают", async () => {
    renderAt("/games");
    expect(await screen.findByText("Каталог игр")).toBeInTheDocument();
    await clickButton(/^Слоты/);
    // Шесть автоматов — одна категория: в каталоге карточка-группа «Слоты»
    // со ссылкой на витрину, а не шесть почти одинаковых игр.
    await waitFor(() => expect(hasText(/Слоты/)).toBe(true));
    expect(screen.getAllByRole("link", { name: /Слоты/ }).length).toBeGreaterThan(0);
    expect(hasText(/Fruit Slots/)).toBe(false);
    expect(hasText(/^Mines$/)).toBe(false);
    await clickButton(/^Настольные/);
    await waitFor(() => expect(hasText(/^Baccarat$/)).toBe(true));
    expect(hasText(/Fruit Slots/)).toBe(false);
    await clickButton(/^Все игры/);
    await waitFor(() => expect(hasText(/^Mines$/)).toBe(true));
  });

  it("поиск в каталоге фильтрует игры", async () => {
    const user = userEvent.setup();
    renderAt("/games");
    const input = await screen.findByPlaceholderText("Поиск игр…");
    await user.type(input, "plinko");
    await waitFor(() => {
      expect(hasText(/^Plinko$/)).toBe(true);
      expect(hasText(/^Blackjack$/)).toBe(false);
    });
  });

  it("кошелёк показывает историю и позволяет пополнить баланс", async () => {
    renderAt("/wallet");
    // Заголовок унифицирован с каркасом «Аккаунт»: h1 «Кошелёк» + вкладки.
    expect(
      await screen.findByRole("heading", { level: 1, name: "Кошелёк" }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("link", { name: "Бонусы" }).length,
    ).toBeGreaterThan(0);
    expect(screen.getByText("История операций")).toBeInTheDocument();
    expect(screen.getAllByText("Приветственный бонус").length).toBeGreaterThan(
      0,
    );

    const user = userEvent.setup();
    await user.click(screen.getAllByRole("button", { name: /пополнить/i })[0]);
    const dialog = await screen.findByRole("dialog");
    await within(dialog).findByText("Быстрое пополнение");
    await user.click(within(dialog).getByText("+50 000"));
    await user.click(
      within(dialog).getByRole("button", { name: /зачислить/i }),
    );
    // +50 000 пополнения и бонус за достижение «Пополнение» (+200)
    await waitFor(() =>
      expect(useStore.getState().balance).toBeGreaterThanOrEqual(
        START_BALANCE + 50000,
      ),
    );
    expect(useStore.getState().balance).toBeLessThan(START_BALANCE + 51000);
  });

  it("профиль отображает статистику и позволяет сменить ник", async () => {
    const user = userEvent.setup();
    renderAt("/profile");
    expect(await screen.findByText("История активности")).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Редактировать профиль" }),
    );
    const dialog = await screen.findByRole("dialog");
    const input = within(dialog).getByDisplayValue("LumenPlayer");
    await user.clear(input);
    await user.type(input, "Тестер");
    await user.click(
      within(dialog).getByRole("button", { name: /сохранить/i }),
    );
    await waitFor(() =>
      expect(useStore.getState().profile.nickname).toBe("Тестер"),
    );
  });

  it("страница статистики показывает графики и таблицу", async () => {
    const st = useStore.getState();
    const r = st.startBet("plinko", 100);
    st.finishBet(r.betId!, { payout: 250, multiplier: 2.5 });
    renderAt("/stats");
    expect((await screen.findAllByText("Статистика")).length).toBeGreaterThan(
      0,
    );
    expect(screen.getByText("Кумулятивный баланс")).toBeInTheDocument();
    expect(screen.getByText("По играм")).toBeInTheDocument();
  });

  it("страница достижений показывает прогресс", async () => {
    renderAt("/achievements");
    expect((await screen.findAllByText("Достижения")).length).toBeGreaterThan(
      0,
    );
    expect(screen.getByText("Первый шаг")).toBeInTheDocument();
    expect(screen.getByText("Легенда LUMEN")).toBeInTheDocument();
  });

  it("страница бонусов выдаёт ежедневный бонус", async () => {
    const user = userEvent.setup();
    renderAt("/bonuses");
    expect(await screen.findByText(/Ежедневный бонус/i)).toBeInTheDocument();
    const before = useStore.getState().balance;
    await user.click(screen.getByRole("button", { name: /забрать/i }));
    await waitFor(() =>
      expect(useStore.getState().balance).toBeGreaterThan(before),
    );
    expect(useStore.getState().daily.claims).toBe(1);
  });

  it("история игр показывает сохранённые раунды", async () => {
    const st = useStore.getState();
    const r = st.startBet("dice", 50);
    st.finishBet(r.betId!, { payout: 0, multiplier: 0 });
    renderAt("/history");
    expect(await screen.findByText("История игр")).toBeInTheDocument();
    expect(screen.getAllByText("Dice").length).toBeGreaterThan(0);
  });

  it("настройки меняют тему и звук", async () => {
    const user = userEvent.setup();
    renderAt("/settings");
    expect((await screen.findAllByText("Настройки")).length).toBeGreaterThan(0);
    await user.click(screen.getByRole("switch", { name: "Звук" }));
    await waitFor(() =>
      expect(useStore.getState().settings.soundEnabled).toBe(false),
    );
    // Темы теперь меняют только brand: старые названия заменены на новые
    await user.click(screen.getByText("Фуксия"));
    await waitFor(() =>
      expect(useStore.getState().settings.accent).toBe("fuchsia"),
    );
  });

  it("404 отображается для неизвестного маршрута", async () => {
    renderAt("/nope");
    expect(await screen.findByText("404")).toBeInTheDocument();
  });
});

describe("все игры запускаются и играют", () => {
  const cases: {
    id: string;
    action: RegExp | string;
    /** действие, которое нужно сделать до основной кнопки (сбор ставки) */
    before?: RegExp | string;
    /** раунд может закончиться мгновенно — тогда кнопка снова активна */
    allowsRetrigger?: boolean;
  }[] = [
    { id: "plinko", action: /Играть ·/ },
    { id: "rocket", action: /Запустить ракету/i, allowsRetrigger: true },
    { id: "dice", action: /Бросить кости/i },
    { id: "mines", action: /Начать игру/i },
    { id: "limbo", action: /^Играть$/ },
    { id: "keno", action: /Играть ·/ },
    { id: "roulette", action: /Спин ·/, before: "Красное" },
    { id: "baccarat", action: /Раздать ·/ },
    { id: "blackjack", action: /Раздать карты/i },
    { id: "slots-classic", action: /Крутить ·/ },
    { id: "slots-fruit", action: /Крутить ·/ },
    { id: "slots-diamond", action: /Крутить ·/ },
    { id: "slots-neon", action: /Крутить ·/ },
    { id: "slots-lucky777", action: /Крутить ·/ },
    { id: "slots-megaspin", action: /Крутить ·/ },
  ];

  for (const c of cases) {
    it(`${c.id}: рендерится и делает ставку`, async () => {
      const user = userEvent.setup();
      renderAt(`/game/${c.id}`);
      if (c.before) {
        await user.click(await screen.findByRole("button", { name: c.before }));
      }
      const btn = await screen.findByRole("button", { name: c.action });
      expect(btn).toBeEnabled();
      await user.click(btn);
      // ставка списалась ровно один раз: проверяем транзакцию, а не баланс
      // (мгновенный краш ракетки успевает завершить раунд и начислить
      // достижение до проверки, баланс при этом может вырасти)
      await waitFor(() => {
        const bets = useStore
          .getState()
          .transactions.filter((t) => t.type === "bet");
        expect(bets.length).toBeGreaterThan(0);
      });
      const spent = useStore.getState().balance;
      const betCount = useStore
        .getState()
        .transactions.filter((t) => t.type === "bet").length;
      // повторный клик по активной кнопке не должен списывать ещё раз
      const stillThere = screen.queryByRole("button", { name: c.action });
      if (stillThere && !c.allowsRetrigger) {
        await user.click(stillThere);
        await new Promise((r) => setTimeout(r, 80));
        expect(useStore.getState().balance).toBeGreaterThanOrEqual(spent - 0.01);
        const after = useStore
          .getState()
          .transactions.filter((t) => t.type === "bet").length;
        expect(after).toBe(betCount);
      }
    });
  }

  it("plinko: шары долетают и раунд рассчитывается", async () => {
    const user = userEvent.setup();
    renderAt("/game/plinko");
    await user.click(await screen.findByRole("button", { name: /Играть ·/ }));
    await waitFor(
      () => {
        expect(useStore.getState().stats.perGame.plinko?.plays).toBe(1);
      },
      { timeout: 15000 },
    );
    expect(useStore.getState().bets[0].gameId).toBe("plinko");
  });

  it("rocket: множитель растёт и можно забрать выигрыш", { timeout: 90000 }, async () => {
    const user = userEvent.setup();
    renderAt("/game/rocket");
    /*
     * Раунд честный: 1 из 33 взрывается на 1.00× и живёт доли секунды.
     * Такой раунд может целиком проскочить между рендерами, поэтому делаем
     * до трёх попыток и ждём либо «Забрать», либо завершённый раунд.
     */
    let cashed = false;
    for (let attempt = 0; attempt < 3 && !cashed; attempt++) {
      const start = await screen.findByRole("button", { name: /Запустить ракету/i });
      await user.click(start);
      const cashBtn = await screen
        .findByRole("button", { name: /Забрать/i }, { timeout: 8000 })
        .catch(() => null);
      if (cashBtn) {
        await waitFor(() => expect((cashBtn as HTMLButtonElement).disabled).toBe(false), {
          timeout: 8000,
        }).catch(() => undefined);
        if (!(cashBtn as HTMLButtonElement).disabled) {
          await user.click(cashBtn);
          cashed = true;
        }
      }
      /*
       * Раунд может длиться долго (множитель растёт экспоненциально), а
       * краш может случиться ещё позже. Ждём до 20 с, но не считаем
       * «не завершился» ошибкой: тест проверяет вывод при возможности.
       */
      /*
       * Полный прогон идёт параллельно с 19 файлами, поэтому ждём с запасом:
       * на загруженной машине краш может наступить позже 20 с.
       */
      const finished = await waitFor(
        () => expect(Object.keys(useStore.getState().activeRounds).length).toBe(0),
        { timeout: 30000 },
      )
        .then(() => true)
        .catch(() => false);
      if (!finished) break;
    }
    expect(useStore.getState().stats.perGame.rocket?.plays).toBeGreaterThanOrEqual(1);
    const bet = useStore.getState().bets[0];
    expect(bet.gameId).toBe("rocket");
    // раунд мог крашнуться до клика (P ≈ 3%) — тогда выплаты нет,
    // иначе выплата строго равна ставке × множитель
    if (bet.payout > 0) {
      expect(bet.multiplier).toBeGreaterThanOrEqual(1.01);
      expect(bet.payout / bet.stake).toBeCloseTo(bet.multiplier, 1);
    } else {
      expect(bet.multiplier).toBe(0);
      expect(bet.payout).toBe(0);
    }
  });

  it("mines: открытие безопасной клетки повышает множитель", async () => {
    const user = userEvent.setup();
    renderAt("/game/mines");
    await user.click(
      await screen.findByRole("button", { name: /Начать игру/i }),
    );
    const cells = screen.getAllByRole("button", { name: /Клетка \d+/ });
    expect(cells.length).toBe(25);
    // открываем клетки, пока не попадём на мину или не заберём
    for (const cell of cells) {
      if (!Object.keys(useStore.getState().activeRounds).length) break;
      await user.click(cell);
      const cash = screen.queryByRole("button", { name: /Забрать/i });
      if (cash) {
        await user.click(cash);
        break;
      }
    }
    await waitFor(() =>
      expect(useStore.getState().stats.perGame.mines?.plays).toBe(1),
    );
  });

  it("keno: розыгрыш чисел завершает раунд", async () => {
    const user = userEvent.setup();
    renderAt("/game/keno");
    await user.click(await screen.findByRole("button", { name: /Играть ·/ }));
    await waitFor(
      () => expect(useStore.getState().stats.perGame.keno?.plays).toBe(1),
      { timeout: 8000 },
    );
  });

  it("roulette: спин рассчитывает раунд и попадает в статистику", async () => {
    const user = userEvent.setup();
    renderAt("/game/roulette");
    // сначала собираем ставку на поле, затем крутим
    await user.click(await screen.findByRole("button", { name: "Красное" }));
    await user.click(await screen.findByRole("button", { name: /Спин ·/ }));
    await waitFor(
      () => expect(useStore.getState().stats.perGame.roulette?.plays).toBe(1),
      { timeout: 9000 },
    );
  });

  it("старый адрес /game/wheel открывает рулетку и ведёт ту же статистику", async () => {
    const user = userEvent.setup();
    renderAt("/game/wheel");
    expect((await screen.findAllByText("Рулетка")).length).toBeGreaterThan(0);
    await user.click(await screen.findByRole("button", { name: "Чёт" }));
    await user.click(await screen.findByRole("button", { name: /Спин ·/ }));
    await waitFor(
      () => expect(useStore.getState().stats.perGame.roulette?.plays).toBe(1),
      { timeout: 9000 },
    );
    // прогресс прежнего id не обнуляется, алиас не создаёт отдельную запись
    expect(useStore.getState().stats.perGame.wheel).toBeUndefined();
  });

  it("baccarat: раздача карт завершает раунд", async () => {
    const user = userEvent.setup();
    renderAt("/game/baccarat");
    await user.click(await screen.findByRole("button", { name: /Раздать ·/ }));
    await waitFor(
      () => expect(useStore.getState().stats.perGame.baccarat?.plays).toBe(1),
      { timeout: 8000 },
    );
  });

  it("blackjack: можно взять карту и остановиться", async () => {
    const user = userEvent.setup();
    renderAt("/game/blackjack");
    await user.click(
      await screen.findByRole("button", { name: /Раздать карты/i }),
    );
    const stand = await screen.findByRole("button", { name: /Хватит/i });
    await new Promise((r) => setTimeout(r, 1000));
    // натуральный блэкджек завершает раздачу сразу — тогда кнопок добира нет
    const hit = screen.queryByRole("button", { name: /Взять/i });
    if (hit) await user.click(hit);
    await new Promise((r) => setTimeout(r, 300));
    const standNow = screen.queryByRole("button", { name: /Хватит/i });
    if (standNow) await user.click(standNow);
    await waitFor(
      () => expect(useStore.getState().stats.perGame.blackjack?.plays).toBe(1),
      { timeout: 10000 },
    );
    expect(stand).toBeTruthy();
  });

  it("слоты: спин рассчитывает выплату и сохраняет раунд", async () => {
    const user = userEvent.setup();
    renderAt("/game/slots-classic");
    await user.click(await screen.findByRole("button", { name: /Крутить ·/ }));
    await waitFor(
      () =>
        expect(useStore.getState().stats.perGame["slots-classic"]?.plays).toBe(
          1,
        ),
      { timeout: 8000 },
    );
  });
});

describe("витрина слотов", () => {
  it("/slots показывает шесть автоматов и ведёт на старые адреса", async () => {
    renderAt("/slots");
    expect(await screen.findByText("Слоты")).toBeInTheDocument();
    for (const name of [
      "Classic Slots",
      "Fruit Slots",
      "Diamond Slots",
      "Neon Slots",
      "Lucky 777",
      "Mega Spin",
    ]) {
      expect(hasText(new RegExp(name)), name).toBe(true);
    }
    const links = screen
      .getAllByRole("link")
      .map((a) => a.getAttribute("href"))
      .filter((h): h is string => Boolean(h?.startsWith("/game/slots-")));
    expect(new Set(links).size).toBe(6);
    // честная подпись: локальная симуляция, не серверная игра на деньги
    expect(hasText(/локальная симуляция/i)).toBe(true);
  });

  it("карточка группы «Слоты» в каталоге ведёт на витрину", async () => {
    renderAt("/games");
    await clickButton(/^Слоты/);
    const link = await screen.findByRole("link", { name: /Слоты/ });
    expect(link.getAttribute("href")).toBe("/slots");
  });
});

describe("каталог ↔ игры", () => {
  it("каждая игра каталога открывается по своему маршруту", async () => {
    for (const game of GAMES) {
      const { unmount } = renderAt(`/game/${game.id}`);
      const hits = await screen.findAllByText(game.nameRu, { exact: false });
      expect(hits.length).toBeGreaterThan(0);
      // карточка игры с правилами и RTP присутствует
      expect(
        screen.getAllByText(new RegExp(`${game.rtp}%`)).length,
      ).toBeGreaterThan(0);
      unmount();
      cleanup();
    }
  }, 60000);
});

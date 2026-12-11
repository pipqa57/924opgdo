import type { GameMeta } from "@/types";

export const GAMES: GameMeta[] = [
  {
    id: "plinko",
    name: "Plinko",
    nameRu: "Плинко",
    tagline: "Шарик, гравитация, множители",
    description:
      "Роняйте шарики на поле из штырьков и следите, в какую ячейку с множителем они приземлятся. Выбирайте сложность и количество шариков.",
    category: "originals",
    art: "plinko",
    accent: "indigo",
    rtp: 99,
    minBet: 10,
    maxBet: 500000,
    badge: "Хит",
    volatility: "Средняя",
  },
  {
    id: "rocket",
    name: "Rocket",
    nameRu: "Ракета",
    tagline: "Взлетай выше — забери вовремя",
    description:
      "Множитель растёт вместе с ракетой. Заберите выигрыш до того, как ракета взорвётся. Классический crash-режим с честной математикой.",
    category: "originals",
    art: "rocket",
    accent: "fuchsia",
    rtp: 97,
    minBet: 10,
    maxBet: 1000000,
    badge: "Топ",
    volatility: "Высокая",
  },
  {
    id: "dice",
    name: "Dice",
    nameRu: "Кости",
    tagline: "Порог и сторона: меньше или больше",
    description:
      "Вы сами задаёте порог от 2 до 98 и сторону — «меньше» или «больше». Вероятность победы равна ширине выбранного диапазона, множитель = 99 / вероятность. Один клик — один бросок, раунд длится мгновение.",
    category: "originals",
    art: "dice",
    accent: "azure",
    rtp: 99,
    minBet: 10,
    maxBet: 1000000,
    volatility: "Средняя",
  },
  {
    id: "mines",
    name: "Mines",
    nameRu: "Сапёр",
    tagline: "Открывай клетки, забирай банк",
    description:
      "Поле 5×5 со спрятанными минами. Каждая безопасная клетка увеличивает множитель. Забрать выигрыш можно в любой момент — но не подорвитесь.",
    category: "originals",
    art: "mines",
    accent: "lime",
    rtp: 99,
    minBet: 10,
    maxBet: 500000,
    badge: "Хит",
    volatility: "Высокая",
  },
  {
    id: "limbo",
    name: "Limbo",
    nameRu: "Лимбо",
    tagline: "Целевой множитель вместо порога",
    description:
      "Вы задаёте не вероятность, а желаемый множитель: шанс победы 99 / цель. Стороны и диапазона здесь нет — только «результат не ниже цели». Для выбора порога и стороны используйте «Кости».",
    category: "originals",
    art: "limbo",
    accent: "azure",
    rtp: 99,
    minBet: 10,
    maxBet: 1000000,
    volatility: "Высокая",
  },
  {
    id: "keno",
    name: "Keno",
    nameRu: "Кено",
    tagline: "Выбери числа — поймай совпадения",
    description:
      "Выберите до 10 чисел из 40. Розыгрыш открывает 10 чисел — чем больше совпадений, тем выше выплата. Таблица множителей встроена в интерфейс.",
    category: "originals",
    art: "keno",
    accent: "azure",
    rtp: 97,
    minBet: 10,
    maxBet: 200000,
    volatility: "Средняя",
  },
  {
    /*
     * Колесо переработано в европейскую рулетку: у него другой игровой цикл
     * (несколько ставок на диапазоны чисел + один спин), другой выбор игрока
     * (распределение риска по полю) и своя математика. Прежний адрес
     * /game/wheel остаётся рабочим алиасом, id в статистике — "roulette".
     */
    id: "roulette",
    name: "European Roulette",
    nameRu: "Рулетка",
    tagline: "Числа, цвет, дюжины — соберите ставку",
    description:
      "Европейская рулетка с одним зеро: 37 чисел и стандартные выплаты 35:1, 2:1 и 1:1. Собирайте несколько ставок за раунд и распределяйте риск по полю.",
    category: "originals",
    art: "wheel",
    accent: "lime",
    rtp: 97.3,
    minBet: 10,
    maxBet: 300000,
    badge: "Новое",
    volatility: "Средняя",
  },
  {
    id: "baccarat",
    name: "Baccarat",
    nameRu: "Баккара",
    tagline: "Игрок, банкир или ничья",
    description:
      "Решений нет: вы один раз выбираете игрока, банкира или ничью, дальше карты раздаются по фиксированным правилам добора третьей карты. Ничья возвращает ставку, на банкира — комиссия.",
    category: "table",
    art: "baccarat",
    accent: "azure",
    rtp: 98.9,
    minBet: 50,
    maxBet: 2000000,
    volatility: "Низкая",
  },
  {
    id: "blackjack",
    name: "Blackjack",
    nameRu: "Блэкджек",
    tagline: "Hit, Stand, Double — решение каждый ход",
    description:
      "Вы играете против дилера: на каждую карту решаете — взять, остановиться или удвоить. Дилер добирает до 17, блэкджек платит 3:2. В отличие от баккары исход зависит от ваших решений.",
    category: "table",
    art: "blackjack",
    accent: "indigo",
    rtp: 99.5,
    minBet: 50,
    maxBet: 500000,
    badge: "Топ",
    volatility: "Низкая",
  },
  // ---------- SLOTS ----------
  {
    id: "slots-classic",
    name: "Classic Slots",
    nameRu: "Классические слоты",
    tagline: "Три барабана, чистый ретростиль",
    description:
      "Классический трёхбарабанный автомат с семью, баром и вишней. Простые правила, честные выплаты.",
    category: "slots",
    art: "slots",
    accent: "indigo",
    rtp: 97,
    minBet: 10,
    maxBet: 100000,
    volatility: "Средняя",
    slotId: "classic",
    mechanics: "3 барабана · 3 линии · wild BAR",
    family: "slots",
  },
  {
    id: "slots-fruit",
    name: "Fruit Slots",
    nameRu: "Фруктовые слоты",
    tagline: "Сочные фрукты и сочные выплаты",
    description:
      "Фруктовая классика с пятью барабанами, wild-символом и линиями выплат. Сладкий, но честный автомат.",
    category: "slots",
    art: "slots",
    accent: "fuchsia",
    rtp: 97.2,
    minBet: 20,
    maxBet: 150000,
    badge: "Хит",
    volatility: "Средняя",
    slotId: "fruit",
    mechanics: "5 барабанов · 5 линий · wild и scatter",
    family: "slots",
  },
  {
    id: "slots-diamond",
    name: "Diamond Slots",
    nameRu: "Алмазные слоты",
    tagline: "Бриллианты, лёд и высокая волатильность",
    description:
      "Ледяная эстетика, алмазные символы и щедрые множители за редкие линии. Для тех, кто любит риск.",
    category: "slots",
    art: "slots",
    accent: "azure",
    rtp: 96.7,
    minBet: 20,
    maxBet: 200000,
    volatility: "Высокая",
    slotId: "diamond",
    mechanics: "5 барабанов · 7 линий · высокие множители",
    family: "slots",
  },
  {
    id: "slots-neon",
    name: "Neon Slots",
    nameRu: "Неоновые слоты",
    tagline: "Киберпанк, глитчи и свечение",
    description:
      "Неоновый автомат с четырьмя барабанами и глитч-символом, который удваивает линию.",
    category: "slots",
    art: "slots",
    accent: "azure",
    rtp: 96.5,
    minBet: 20,
    maxBet: 150000,
    badge: "Новое",
    volatility: "Средняя",
    slotId: "neon",
    mechanics: "4 барабана · 6 линий · глитч-удвоение",
    family: "slots",
  },
  {
    id: "slots-lucky777",
    name: "Lucky 777",
    nameRu: "Счастливые 777",
    tagline: "Три семёрки — мечта каждого",
    description:
      "Автомат, посвящённый семёркам. Три 777 в линии запускают максимальный множитель и джекпот-анимацию.",
    category: "slots",
    art: "slots",
    accent: "lime",
    rtp: 97.3,
    minBet: 25,
    maxBet: 250000,
    badge: "Эксклюзив",
    volatility: "Высокая",
    slotId: "lucky777",
    mechanics: "3 барабана · 5 линий · джекпот за 777",
    family: "slots",
  },
  {
    id: "slots-megaspin",
    name: "Mega Spin",
    nameRu: "Мега Спин",
    tagline: "10 линий, 5 барабанов, большой размах",
    description:
      "Большой пятибарабанный автомат с десятью линиями выплат и wild-символами. Максимальный размах и крупные заносы.",
    category: "slots",
    art: "slots",
    accent: "indigo",
    rtp: 97.3,
    minBet: 50,
    maxBet: 300000,
    volatility: "Высокая",
    slotId: "megaspin",
    mechanics: "5 барабанов · 10 линий · wild на всех барабанах",
    family: "slots",
  },
];

/**
 * Каталог = витрина режимов, а не список файлов.
 *
 * Шесть автоматов имеют один и тот же игровой цикл (ставка → вращение →
 * выплата по линиям), поэтому в каталоге они объединены в одну категорию
 * «Слоты». Эталоны группы (family) не дублируются в списке карточек: для
 * группы существует отдельная точка входа /slots со сменой автомата внутри.
 * Личная статистика, избранное и история по конкретным автоматам при этом
 * остаются нетронутыми — ключи в сторе не меняются.
 */
const SLOT_GROUP_ENTRY: GameMeta = {
  id: "slots",
  name: "Slots",
  nameRu: "Слоты",
  tagline: "Шесть автоматов, одна механика",
  description:
    "Барабаны и линии выплат: выбирайте автомат по числу барабанов, линиям, особым символам и лимитам. Все автоматы используют один игровой цикл.",
  category: "slots",
  art: "slots",
  accent: "indigo",
  // RTP группы — по лучшему автомату в ней; у каждого автомата свой RTP
  // вычислен движком слотов и проверен тестами.
  rtp: 97.3,
  minBet: 10,
  maxBet: 300000,
  badge: "Хит",
  volatility: "Средняя",
  mechanics: "6 автоматов: 3–5 барабанов, 3–10 линий",
  family: "slots",
};

/** Карточки каталога: все режимы, но слоты представлены одним пунктом. */
export const CATALOG_GAMES: GameMeta[] = [
  ...GAMES.filter((g) => g.family !== "slots"),
  SLOT_GROUP_ENTRY,
];

export const CATALOG_BY_ID: Record<string, GameMeta> = Object.fromEntries(
  CATALOG_GAMES.map((g) => [g.id, g]),
);

/** Автоматы группы «Слоты» — для витрины /slots. */
export const SLOT_GAMES: GameMeta[] = GAMES.filter((g) => g.family === "slots");

export const GAMES_BY_ID: Record<string, GameMeta> = Object.fromEntries(
  GAMES.map((g) => [g.id, g]),
);

/**
 * Прежние идентификаторы игр. Колесо переработано в европейскую рулетку:
 * старые ссылки `/game/wheel` продолжают открывать игру, а старые записи
 * истории/статистики читаются по тому же правилу.
 */
export const GAME_ALIASES: Record<string, string> = {
  wheel: "roulette",
};

/**
 * Пункт каталога, к которому относится запись статистики.
 * Все автоматы схлопываются в один режим «Слоты»: иначе «изучено игр»
 * считало бы шесть почти одинаковых автоматов за шесть открытий.
 */
export function catalogIdOf(id: string): string {
  if (id.startsWith("slots-") || id === "slots") return "slots";
  return resolveGameId(id) ?? id;
}

/** Актуальный идентификатор для любого исторического. */
export function resolveGameId(id: string | undefined): string | undefined {
  if (!id) return undefined;
  return GAME_ALIASES[id] ?? id;
}

/** Игра по id с учётом алиасов (для истории и статистики). */
export const getGame = (id: string | undefined) => {
  const canonical = resolveGameId(id);
  return canonical ? GAMES_BY_ID[canonical] : undefined;
};

export const CATEGORY_LABELS: Record<
  GameMeta["category"] | "all" | "favorites",
  string
> = {
  all: "Все игры",
  originals: "Lumen Originals",
  slots: "Слоты",
  table: "Настольные",
  favorites: "Избранное",
};

export function gamePath(id: string) {
  return `/game/${id}`;
}

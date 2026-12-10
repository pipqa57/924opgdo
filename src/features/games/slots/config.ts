export interface SlotSymbol {
  id: string;
  glyph: string;
  name: string;
  weight: number;
  /** выплаты за 3/4/5 в линии, в единицах ставки на линию */
  pays: number[];
  kind?: "normal" | "wild" | "scatter";
  /** цвет символа */
  color: string;
  glow?: string;
}

export interface SlotTheme {
  bg: string;
  frame: string;
  accent: string;
  reelBg: string;
  cabinet: string;
  font?: string;
}

export interface SlotConfig {
  id: string;
  name: string;
  nameRu: string;
  tagline: string;
  reels: number;
  rows: number;
  lines: number[][];
  symbols: SlotSymbol[];
  theme: SlotTheme;
  /** множитель ставки за линию */
  lineCostFactor: number;
  description: string;
  rules: string[];
  maxWinMultiplier: number;
}

const line = (rows: number[]) => rows;

/* =============== CLASSIC =============== */
export const CLASSIC: SlotConfig = {
  id: "classic",
  name: "Classic Slots",
  nameRu: "Классические слоты",
  tagline: "Три барабана, один характер",
  reels: 3,
  rows: 3,
  lines: [line([1, 1, 1]), line([0, 0, 0]), line([2, 2, 2])],
  lineCostFactor: 1,
  theme: {
    bg: "from-[#0d1a16] via-[#0a1411] to-[#060b09]",
    frame: "border-gold-400/25",
    accent: "#F2CE74",
    reelBg: "bg-[#0b1512]",
    cabinet: "bg-gradient-to-b from-[#132720] to-[#0a1210]",
  },
  description: "Классический трёхбарабанный автомат с тремя линиями выплат.",
  rules: [
    "Три линии: верхняя, средняя и нижняя",
    "Символ BAR — wild, заменяет любые символы",
    "Минимальная выплата — три одинаковых символа в линии",
  ],
  maxWinMultiplier: 1000,
  symbols: [
    {
      id: "seven",
      glyph: "7",
      name: "Семёрка",
      weight: 4,
      pays: [58, 232, 929],
      color: "#F2CE74",
      glow: "rgba(242,206,116,0.5)",
    },
    {
      id: "bar",
      glyph: "BAR",
      name: "BAR",
      weight: 7,
      pays: [27.9, 104, 348],
      kind: "wild",
      color: "#E5B44C",
    },
    {
      id: "bell",
      glyph: "🔔",
      name: "Колокол",
      weight: 10,
      pays: [16.3, 51.1, 163],
      color: "#F7DE9B",
    },
    {
      id: "cherry",
      glyph: "🍒",
      name: "Вишня",
      weight: 14,
      pays: [9.3, 27.9, 92.9],
      color: "#FB7185",
    },
    {
      id: "lemon",
      glyph: "🍋",
      name: "Лимон",
      weight: 18,
      pays: [5.9, 18.6, 55.7],
      color: "#FDE68A",
    },
    {
      id: "plum",
      glyph: "🍇",
      name: "Слива",
      weight: 20,
      pays: [3.7, 11.6, 34.8],
      color: "#C4B5FD",
    },
  ],
};

/* =============== FRUIT =============== */
export const FRUIT: SlotConfig = {
  id: "fruit",
  name: "Fruit Slots",
  nameRu: "Фруктовые слоты",
  tagline: "Сочная классика на пяти барабанах",
  reels: 5,
  rows: 3,
  lines: [
    line([1, 1, 1, 1, 1]),
    line([0, 0, 0, 0, 0]),
    line([2, 2, 2, 2, 2]),
    line([0, 1, 2, 1, 0]),
    line([2, 1, 0, 1, 2]),
    line([0, 0, 1, 2, 2]),
    line([2, 2, 1, 0, 0]),
    line([1, 0, 1, 2, 1]),
    line([1, 2, 1, 0, 1]),
  ],
  lineCostFactor: 1,
  theme: {
    bg: "from-[#25120f] via-[#170c0a] to-[#0b0606]",
    frame: "border-ruby-400/25",
    accent: "#FB7185",
    reelBg: "bg-[#160d0b]",
    cabinet: "bg-gradient-to-b from-[#2a1411] to-[#120907]",
  },
  description: "Пять барабанов, девять линий и сочные фрукты с wild-символом.",
  rules: [
    "Девять линий выплат слева направо",
    "Арбуз — wild, заменяет любой символ",
    "Три и более scatter платят от общей ставки",
  ],
  maxWinMultiplier: 2500,
  symbols: [
    {
      id: "melon",
      glyph: "🍉",
      name: "Арбуз",
      weight: 5,
      pays: [17.6, 88.6, 443],
      kind: "wild",
      color: "#00E58A",
    },
    {
      id: "straw",
      glyph: "🍓",
      name: "Клубника",
      weight: 9,
      pays: [11.9, 44.3, 176],
      color: "#FB7185",
    },
    {
      id: "orange",
      glyph: "🍊",
      name: "Апельсин",
      weight: 12,
      pays: [7.3, 26.7, 103],
      color: "#FDBA74",
    },
    {
      id: "cherry",
      glyph: "🍒",
      name: "Вишня",
      weight: 14,
      pays: [5.2, 17.6, 66.5],
      color: "#F43F5E",
    },
    {
      id: "grape",
      glyph: "🍇",
      name: "Виноград",
      weight: 16,
      pays: [3.2, 11.9, 41.4],
      color: "#C4B5FD",
    },
    {
      id: "lemon",
      glyph: "🍋",
      name: "Лимон",
      weight: 18,
      pays: [2.2, 7.3, 26.7],
      color: "#FDE68A",
    },
    {
      id: "star",
      glyph: "⭐",
      name: "Звезда",
      weight: 3,
      pays: [7.3, 29.5, 119],
      kind: "scatter",
      color: "#F2CE74",
    },
  ],
};

/* =============== DIAMOND =============== */
export const DIAMOND: SlotConfig = {
  id: "diamond",
  name: "Diamond Slots",
  nameRu: "Алмазные слоты",
  tagline: "Холодный блеск и большие множители",
  reels: 5,
  rows: 3,
  lines: [
    line([1, 1, 1, 1, 1]),
    line([0, 0, 0, 0, 0]),
    line([2, 2, 2, 2, 2]),
    line([0, 1, 2, 1, 0]),
    line([2, 1, 0, 1, 2]),
    line([1, 0, 0, 0, 1]),
    line([1, 2, 2, 2, 1]),
    line([0, 1, 1, 1, 0]),
    line([2, 1, 1, 1, 2]),
    line([0, 0, 1, 1, 1]),
    line([2, 2, 1, 1, 1]),
    line([1, 1, 0, 0, 0]),
    line([1, 1, 2, 2, 2]),
    line([0, 1, 0, 1, 0]),
    line([2, 1, 2, 1, 2]),
  ],
  lineCostFactor: 1,
  theme: {
    bg: "from-[#0a1a24] via-[#08131a] to-[#04090c]",
    frame: "border-sky-400/25",
    accent: "#38BDF8",
    reelBg: "bg-[#08151c]",
    cabinet: "bg-gradient-to-b from-[#0e2330] to-[#061016]",
  },
  description: "Пятнадцать линий, ледяная эстетика и высокая волатильность.",
  rules: [
    "Пятнадцать линий выплат",
    "Алмаз — wild с выплатой по линии",
    "Кристалл — scatter, платит от общей ставки",
    "Высокая волатильность: редкие, но крупные заносы",
  ],
  maxWinMultiplier: 5000,
  symbols: [
    {
      id: "diamond",
      glyph: "◆",
      name: "Алмаз",
      weight: 4,
      pays: [23.2, 116, 617],
      kind: "wild",
      color: "#7DD3FC",
    },
    {
      id: "crown",
      glyph: "♛",
      name: "Корона",
      weight: 8,
      pays: [15.4, 61.7, 278],
      color: "#C4B5FD",
    },
    {
      id: "ring",
      glyph: "◉",
      name: "Кольцо",
      weight: 11,
      pays: [9.2, 33.9, 139],
      color: "#F2CE74",
    },
    {
      id: "ice",
      glyph: "❄",
      name: "Кристалл",
      weight: 13,
      pays: [6.2, 23.2, 92.6],
      color: "#E0F2FE",
    },
    {
      id: "drop",
      glyph: "◈",
      name: "Капля",
      weight: 16,
      pays: [3.8, 13.9, 49.3],
      color: "#38BDF8",
    },
    {
      id: "shard",
      glyph: "▽",
      name: "Осколок",
      weight: 18,
      pays: [2.5, 9.2, 30.9],
      color: "#94A3B8",
    },
    {
      id: "star",
      glyph: "✶",
      name: "Звезда",
      weight: 2,
      pays: [9.2, 38.5, 154],
      kind: "scatter",
      color: "#F2CE74",
    },
  ],
};

/* =============== NEON =============== */
export const NEON: SlotConfig = {
  id: "neon",
  name: "Neon Slots",
  nameRu: "Неоновые слоты",
  tagline: "Киберпанк, глитчи и свечение",
  reels: 4,
  rows: 3,
  lines: [
    line([1, 1, 1, 1]),
    line([0, 0, 0, 0]),
    line([2, 2, 2, 2]),
    line([0, 1, 2, 1]),
    line([2, 1, 0, 1]),
    line([1, 0, 1, 2]),
    line([1, 2, 1, 0]),
    line([0, 1, 0, 1]),
  ],
  lineCostFactor: 1,
  theme: {
    bg: "from-[#1a0f2e] via-[#120a20] to-[#07040d]",
    frame: "border-orchid-400/30",
    accent: "#A78BFA",
    reelBg: "bg-[#0f0819]",
    cabinet: "bg-gradient-to-b from-[#221334] to-[#0c0616]",
  },
  description:
    "Четыре барабана, восемь линий и глитч-символ, удваивающий линию.",
  rules: [
    "Восемь линий выплат слева направо",
    "Глитч — wild, заменяет символы",
    "Бонус-символ ⚡ платит от общей ставки",
  ],
  maxWinMultiplier: 3000,
  symbols: [
    {
      id: "glitch",
      glyph: "⌁",
      name: "Глитч",
      weight: 5,
      pays: [33, 153, 611],
      kind: "wild",
      color: "#A78BFA",
    },
    {
      id: "skull",
      glyph: "☠",
      name: "Череп",
      weight: 8,
      pays: [21.2, 82.3, 330],
      color: "#F472B6",
    },
    {
      id: "pad",
      glyph: "⬢",
      name: "Чип",
      weight: 12,
      pays: [13, 47, 188],
      color: "#22D3EE",
    },
    {
      id: "arrow",
      glyph: "➤",
      name: "Стрелка",
      weight: 15,
      pays: [8.2, 30.6, 113],
      color: "#C4B5FD",
    },
    {
      id: "dot",
      glyph: "◍",
      name: "Орб",
      weight: 18,
      pays: [4.7, 16.5, 56.5],
      color: "#818CF8",
    },
    {
      id: "plus",
      glyph: "✚",
      name: "Крест",
      weight: 20,
      pays: [3.3, 11.8, 37.6],
      color: "#94A3B8",
    },
    {
      id: "bolt",
      glyph: "⚡",
      name: "Разряд",
      weight: 2,
      pays: [18.8, 70.6, 282],
      kind: "scatter",
      color: "#FDE047",
    },
  ],
};

/* =============== LUCKY 777 =============== */
export const LUCKY777: SlotConfig = {
  id: "lucky777",
  name: "Lucky 777",
  nameRu: "Счастливые 777",
  tagline: "Три семёрки — и мир замирает",
  reels: 3,
  rows: 3,
  lines: [
    line([1, 1, 1]),
    line([0, 0, 0]),
    line([2, 2, 2]),
    line([0, 1, 2]),
    line([2, 1, 0]),
  ],
  lineCostFactor: 1,
  theme: {
    bg: "from-[#241a06] via-[#160f04] to-[#0b0802]",
    frame: "border-gold-400/35",
    accent: "#F2CE74",
    reelBg: "bg-[#151004]",
    cabinet: "bg-gradient-to-b from-[#2c2109] to-[#120d03]",
  },
  description:
    "Автомат, посвящённый семёркам. Три 777 в линии запускают джекпот.",
  rules: [
    "Пять линий выплат",
    "Семёрка — самый дорогой символ",
    "Дабл-семёрка и трипл-семёрка платят прогрессивно",
    "Джекпот за три семёрки в линии — 400× на линию",
  ],
  maxWinMultiplier: 7777,
  symbols: [
    {
      id: "seven",
      glyph: "7",
      name: "Семёрка",
      weight: 3,
      pays: [176, 874, 2331],
      color: "#F2CE74",
      glow: "rgba(242,206,116,0.6)",
    },
    {
      id: "sevenblue",
      glyph: "7",
      name: "Синяя семёрка",
      weight: 6,
      pays: [81.6, 321, 1166],
      color: "#7DD3FC",
    },
    {
      id: "bell",
      glyph: "🔔",
      name: "Колокол",
      weight: 10,
      pays: [46.7, 151, 525],
      color: "#F7DE9B",
    },
    {
      id: "clover",
      glyph: "🍀",
      name: "Клевер",
      weight: 13,
      pays: [29.1, 93.1, 321],
      color: "#00E58A",
    },
    {
      id: "coin",
      glyph: "🪙",
      name: "Монета",
      weight: 16,
      pays: [17.5, 58.2, 185],
      color: "#E5B44C",
    },
    {
      id: "star",
      glyph: "⭐",
      name: "Звезда",
      weight: 18,
      pays: [10.5, 34.9, 105],
      color: "#FDE68A",
    },
    {
      id: "diamond",
      glyph: "💎",
      name: "Алмаз",
      weight: 2,
      pays: [58.2, 232, 874],
      kind: "scatter",
      color: "#93C5FD",
    },
  ],
};

/* =============== MEGA SPIN =============== */
export const MEGASPIN: SlotConfig = {
  id: "megaspin",
  name: "Mega Spin",
  nameRu: "Мега Спин",
  tagline: "10 линий · 5 барабанов · максимум",
  reels: 5,
  rows: 3,
  lines: [
    line([1, 1, 1, 1, 1]),
    line([0, 0, 0, 0, 0]),
    line([2, 2, 2, 2, 2]),
    line([0, 1, 2, 1, 0]),
    line([2, 1, 0, 1, 2]),
    line([0, 0, 1, 2, 2]),
    line([2, 2, 1, 0, 0]),
    line([1, 0, 1, 2, 1]),
    line([1, 2, 1, 0, 1]),
    line([0, 1, 1, 1, 0]),
  ],
  lineCostFactor: 1,
  theme: {
    bg: "from-[#0b1c17] via-[#081410] to-[#040a08]",
    frame: "border-jade-400/30",
    accent: "#00E58A",
    reelBg: "bg-[#071310]",
    cabinet: "bg-gradient-to-b from-[#10241e] to-[#06100d]",
  },
  description:
    "Большой пятибарабанный автомат с десятью линиями и wild-символами.",
  rules: [
    "Десять линий выплат слева направо",
    "Мега-символ MEGA — wild",
    "Скаттер 💠 платит от общей ставки",
    "Максимальный занос — 5000× ставки",
  ],
  maxWinMultiplier: 5000,
  symbols: [
    {
      id: "mega",
      glyph: "M",
      name: "MEGA",
      weight: 4,
      pays: [22.6, 113, 494],
      kind: "wild",
      color: "#7BF0C0",
    },
    {
      id: "seven",
      glyph: "7",
      name: "Семёрка",
      weight: 7,
      pays: [15.5, 63.4, 268],
      color: "#F2CE74",
    },
    {
      id: "bar",
      glyph: "BAR",
      name: "BAR",
      weight: 10,
      pays: [9.9, 36.7, 134],
      color: "#E5B44C",
    },
    {
      id: "bell",
      glyph: "🔔",
      name: "Колокол",
      weight: 13,
      pays: [6.3, 24, 87.4],
      color: "#F7DE9B",
    },
    {
      id: "cherry",
      glyph: "🍒",
      name: "Вишня",
      weight: 16,
      pays: [3.9, 14.1, 47.9],
      color: "#FB7185",
    },
    {
      id: "lemon",
      glyph: "🍋",
      name: "Лимон",
      weight: 19,
      pays: [2.4, 8.5, 28.2],
      color: "#FDE68A",
    },
    {
      id: "gem",
      glyph: "💠",
      name: "Скаттер",
      weight: 2,
      pays: [9.9, 39.5, 155],
      kind: "scatter",
      color: "#38BDF8",
    },
  ],
};

export const SLOT_CONFIGS: Record<string, SlotConfig> = {
  classic: CLASSIC,
  fruit: FRUIT,
  diamond: DIAMOND,
  neon: NEON,
  lucky777: LUCKY777,
  megaspin: MEGASPIN,
};

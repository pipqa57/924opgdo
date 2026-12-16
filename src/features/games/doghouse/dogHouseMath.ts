import { randomFloat, randomInt } from "@/lib/rng";

export type DogSymbolId =
  | "rottweiler"
  | "yorkie"
  | "pug"
  | "dachshund"
  | "collar"
  | "bone"
  | "a"
  | "k"
  | "q"
  | "j"
  | "t"
  | "wild"
  | "bonus";

export interface DogSymbolDef {
  id: DogSymbolId;
  label: string;
  labelRu: string;
  /** Выплаты за 3 / 4 / 5 в линии (в долях линейной ставки = totalBet / 20) */
  pays: [number, number, number];
  tier: "dog" | "item" | "royal" | "wild" | "bonus";
  frameColor: string;
  accentColor: string;
}

export const DOG_SYMBOLS: Record<DogSymbolId, DogSymbolDef> = {
  rottweiler: {
    id: "rottweiler",
    label: "Rottweiler",
    labelRu: "Ротвейлер",
    pays: [75, 260, 1120],
    tier: "dog",
    frameColor: "#1D6FD8",
    accentColor: "#60A5FA",
  },
  yorkie: {
    id: "yorkie",
    label: "Yorkie",
    labelRu: "Йоркшир",
    pays: [52, 168, 750],
    tier: "dog",
    frameColor: "#DB2777",
    accentColor: "#F472B6",
  },
  pug: {
    id: "pug",
    label: "Pug",
    labelRu: "Мопс",
    pays: [37, 98, 450],
    tier: "dog",
    frameColor: "#65A30D",
    accentColor: "#A3E635",
  },
  dachshund: {
    id: "dachshund",
    label: "Dachshund",
    labelRu: "Такса",
    pays: [28, 70, 300],
    tier: "dog",
    frameColor: "#0D9488",
    accentColor: "#2DD4BF",
  },
  collar: {
    id: "collar",
    label: "Collar",
    labelRu: "Ошейник",
    pays: [18, 44, 210],
    tier: "item",
    frameColor: "#10B981",
    accentColor: "#34D399",
  },
  bone: {
    id: "bone",
    label: "Bone",
    labelRu: "Косточка",
    pays: [13, 33, 150],
    tier: "item",
    frameColor: "#D97706",
    accentColor: "#FBBF24",
  },
  a: {
    id: "a",
    label: "A",
    labelRu: "Туз A",
    pays: [6, 20, 75],
    tier: "royal",
    frameColor: "#EA580C",
    accentColor: "#FB7185",
  },
  k: {
    id: "k",
    label: "K",
    labelRu: "Король K",
    pays: [6, 20, 75],
    tier: "royal",
    frameColor: "#CA8A04",
    accentColor: "#FACC15",
  },
  q: {
    id: "q",
    label: "Q",
    labelRu: "Дама Q",
    pays: [4, 12, 45],
    tier: "royal",
    frameColor: "#9333EA",
    accentColor: "#E879F9",
  },
  j: {
    id: "j",
    label: "J",
    labelRu: "Валет J",
    pays: [4, 12, 45],
    tier: "royal",
    frameColor: "#0284C7",
    accentColor: "#38BDF8",
  },
  t: {
    id: "t",
    label: "10",
    labelRu: "Десятка 10",
    pays: [4, 10, 40],
    tier: "royal",
    frameColor: "#16A34A",
    accentColor: "#4ADE80",
  },
  wild: {
    id: "wild",
    label: "Wild",
    labelRu: "Будка Wild",
    pays: [0, 0, 0],
    tier: "wild",
    frameColor: "#F59E0B",
    accentColor: "#FDE047",
  },
  bonus: {
    id: "bonus",
    label: "Bonus",
    labelRu: "Лапка Bonus",
    pays: [0, 0, 0],
    tier: "bonus",
    frameColor: "#E11D48",
    accentColor: "#FBBF24",
  },
};

export const DOG_SYMBOL_LIST = Object.values(DOG_SYMBOLS);

/** 20 фиксированных линий выплат (индексы строк 0..2 для 5 барабанов) */
export const DOG_PAYLINES: number[][] = [
  [1, 1, 1, 1, 1], // 1
  [0, 0, 0, 0, 0], // 2
  [2, 2, 2, 2, 2], // 3
  [0, 1, 2, 1, 0], // 4
  [2, 1, 0, 1, 2], // 5
  [0, 0, 1, 0, 0], // 6
  [2, 2, 1, 2, 2], // 7
  [1, 2, 2, 2, 1], // 8
  [1, 0, 0, 0, 1], // 9
  [0, 1, 1, 1, 0], // 10
  [2, 1, 1, 1, 2], // 11
  [0, 1, 0, 1, 0], // 12
  [2, 1, 2, 1, 2], // 13
  [1, 0, 1, 0, 1], // 14
  [1, 2, 1, 2, 1], // 15
  [1, 1, 0, 1, 1], // 16
  [1, 1, 2, 1, 1], // 17
  [0, 0, 2, 0, 0], // 18
  [2, 2, 0, 2, 2], // 19
  [0, 2, 2, 2, 0], // 20
];

export const PAYLINE_COLORS = [
  "#FACC15",
  "#38BDF8",
  "#FB7185",
  "#34D399",
  "#F472B6",
  "#A78BFA",
  "#FBBF24",
  "#2DD4BF",
  "#FB923C",
  "#60A5FA",
];

export const DOG_MAX_WIN_MULTIPLIER = 6750;
export const DOG_BUY_BONUS_COST = 100;

export interface DogCell {
  id: DogSymbolId;
  /** Множитель для wild (2 или 3) */
  multiplier?: 2 | 3;
}

export type DogGrid = DogCell[][]; // [reel][row] -> 5x3

export interface StickyWildMap {
  [key: string]: 2 | 3; // `${reel}-${row}` -> 2 | 3
}

export interface DogLineWin {
  lineIndex: number; // 0-based (line number = lineIndex + 1)
  symbolId: DogSymbolId;
  count: number;
  wildMultiplier: number; // 1 если без wild, иначе сумма множителей wild на линии
  payout: number;
  positions: { reel: number; row: number }[];
}

export interface DogSpinEvaluation {
  lineWins: DogLineWin[];
  bonusPositions: { reel: number; row: number }[];
  bonusTriggered: boolean;
  bonusPayout: number;
  totalPayout: number;
  totalMultiplier: number;
}

/** Веса символов по барабанам (0..4):
 * - wild падает только на барабанах 2, 3, 4 (индексы 1, 2, 3)
 * - bonus падает только на барабанах 1, 3, 5 (индексы 0, 2, 4)
 */
const REEL_WEIGHTS: Record<DogSymbolId, number>[] = [
  // Reel 1 (bonus allowed, no wild)
  {
    rottweiler: 7,
    yorkie: 8,
    pug: 10,
    dachshund: 12,
    collar: 14,
    bone: 15,
    a: 18,
    k: 18,
    q: 20,
    j: 20,
    t: 20,
    wild: 0,
    bonus: 9.8,
  },
  // Reel 2 (wild allowed, no bonus)
  {
    rottweiler: 7,
    yorkie: 8,
    pug: 10,
    dachshund: 12,
    collar: 14,
    bone: 15,
    a: 18,
    k: 18,
    q: 20,
    j: 20,
    t: 20,
    wild: 6.7,
    bonus: 0,
  },
  // Reel 3 (wild + bonus allowed)
  {
    rottweiler: 7,
    yorkie: 8,
    pug: 10,
    dachshund: 12,
    collar: 14,
    bone: 15,
    a: 18,
    k: 18,
    q: 20,
    j: 20,
    t: 20,
    wild: 6.7,
    bonus: 9.8,
  },
  // Reel 4 (wild allowed, no bonus)
  {
    rottweiler: 7,
    yorkie: 8,
    pug: 10,
    dachshund: 12,
    collar: 14,
    bone: 15,
    a: 18,
    k: 18,
    q: 20,
    j: 20,
    t: 20,
    wild: 6.7,
    bonus: 0,
  },
  // Reel 5 (bonus allowed, no wild)
  {
    rottweiler: 7,
    yorkie: 8,
    pug: 10,
    dachshund: 12,
    collar: 14,
    bone: 15,
    a: 18,
    k: 18,
    q: 20,
    j: 20,
    t: 20,
    wild: 0,
    bonus: 9.8,
  },
];

function rollCell(reel: number, excludeIds: Set<DogSymbolId>, isFreeSpin: boolean): DogCell {
  const weights = REEL_WEIGHTS[reel];
  let total = 0;
  for (const [id, baseW] of Object.entries(weights) as [DogSymbolId, number][]) {
    if (baseW <= 0) continue;
    if (excludeIds.has(id)) continue;
    if (isFreeSpin && id === "bonus") continue; // во фриспинах скаттеры не выпадают
    const w = isFreeSpin && id === "wild" ? 3.40 : baseW;
    total += w;
  }

  let r = randomFloat() * total;
  let picked: DogSymbolId = "t";
  for (const [id, baseW] of Object.entries(weights) as [DogSymbolId, number][]) {
    if (baseW <= 0) continue;
    if (excludeIds.has(id)) continue;
    if (isFreeSpin && id === "bonus") continue;
    const w = isFreeSpin && id === "wild" ? 3.40 : baseW;
    r -= w;
    if (r <= 0) {
      picked = id;
      break;
    }
  }

  if (picked === "wild") {
    return {
      id: "wild",
      multiplier: randomFloat() < 0.36 ? 3 : 2,
    };
  }
  return { id: picked };
}

export function spinDogHouseGrid(
  stickyWilds?: StickyWildMap,
  options?: { forceBonus?: boolean; isFreeSpin?: boolean },
): DogGrid {
  const grid: DogGrid = [];
  const isFreeSpin = Boolean(options?.isFreeSpin);

  for (let reel = 0; reel < 5; reel++) {
    const col: DogCell[] = [];
    const seenBonusOrWildInReel = new Set<DogSymbolId>();
    for (let row = 0; row < 3; row++) {
      const sticky = stickyWilds?.[`${reel}-${row}`];
      if (sticky) {
        col.push({ id: "wild", multiplier: sticky });
        continue;
      }
      const cell = rollCell(reel, seenBonusOrWildInReel, isFreeSpin);
      if (cell.id === "bonus") {
        // Не более 1 скаттера на барабан (как в оригинале)
        seenBonusOrWildInReel.add("bonus");
      }
      col.push(cell);
    }
    grid.push(col);
  }

  if (options?.forceBonus) {
    for (const r of [0, 2, 4]) {
      const hasBonus = grid[r].some((c) => c.id === "bonus");
      if (!hasBonus) {
        const row = randomInt(3);
        grid[r][row] = { id: "bonus" };
      }
    }
  }

  return grid;
}

export function evaluateDogHouseSpin(
  grid: DogGrid,
  totalBet: number,
): DogSpinEvaluation {
  const lineBet = totalBet / DOG_PAYLINES.length;
  const lineWins: DogLineWin[] = [];

  DOG_PAYLINES.forEach((rows, lineIndex) => {
    const seq = rows.map((row, reel) => grid[reel][row]);
    // Первый символ на барабане 0 не может быть wild (wild только 2,3,4),
    // если первый символ bonus — линия не платит
    const first = seq[0];
    if (!first || first.id === "bonus" || first.id === "wild") return;

    const targetId = first.id;
    let count = 1;
    let wildMultSum = 0;
    const positions: { reel: number; row: number }[] = [
      { reel: 0, row: rows[0] },
    ];

    for (let reel = 1; reel < 5; reel++) {
      const cell = seq[reel];
      if (cell.id === targetId) {
        count++;
        positions.push({ reel, row: rows[reel] });
      } else if (cell.id === "wild") {
        count++;
        wildMultSum += cell.multiplier ?? 2;
        positions.push({ reel, row: rows[reel] });
      } else {
        break;
      }
    }

    if (count < 3) return;
    const def = DOG_SYMBOLS[targetId];
    const baseLineMult = def.pays[count - 3] ?? 0;
    if (baseLineMult <= 0) return;

    const effectiveWildMult = wildMultSum > 0 ? wildMultSum : 1;
    const payout =
      Math.round(baseLineMult * lineBet * effectiveWildMult * 100) / 100;

    lineWins.push({
      lineIndex,
      symbolId: targetId,
      count,
      wildMultiplier: effectiveWildMult,
      payout,
      positions,
    });
  });

  // Скаттеры Bonus на барабанах 1, 3, 5
  const bonusPositions: { reel: number; row: number }[] = [];
  for (const reel of [0, 2, 4]) {
    for (let row = 0; row < 3; row++) {
      if (grid[reel][row].id === "bonus") {
        bonusPositions.push({ reel, row });
      }
    }
  }

  const bonusTriggered = bonusPositions.length >= 3;
  const bonusPayout = bonusTriggered ? Math.round(totalBet * 5 * 100) / 100 : 0;

  const rawTotal =
    lineWins.reduce((s, w) => s + w.payout, 0) + bonusPayout;
  const maxWin = totalBet * DOG_MAX_WIN_MULTIPLIER;
  const totalPayout = Math.min(maxWin, Math.round(rawTotal * 100) / 100);
  const totalMultiplier =
    totalBet > 0 ? Math.round((totalPayout / totalBet) * 100) / 100 : 0;

  return {
    lineWins,
    bonusPositions,
    bonusTriggered,
    bonusPayout,
    totalPayout,
    totalMultiplier,
  };
}

/** 3×3 сетка колеса фриспинов (каждая ячейка даёт 1, 2 или 3 спина → итого 9..27) */
export function rollBonusWheelGrid(): number[] {
  return Array.from({ length: 9 }, () => {
    const r = randomFloat();
    if (r < 0.48) return 1;
    if (r < 0.84) return 2;
    return 3;
  });
}

/** Начальная демонстрационная витрина для заставки (как на скриншоте) */
export const SPLASH_PREVIEW_GRID: DogGrid = [
  [{ id: "rottweiler" }, { id: "rottweiler" }, { id: "rottweiler" }],
  [
    { id: "wild", multiplier: 3 },
    { id: "wild", multiplier: 3 },
    { id: "wild", multiplier: 3 },
  ],
  [
    { id: "wild", multiplier: 3 },
    { id: "wild", multiplier: 3 },
    { id: "wild", multiplier: 3 },
  ],
  [
    { id: "wild", multiplier: 3 },
    { id: "wild", multiplier: 3 },
    { id: "wild", multiplier: 3 },
  ],
  [{ id: "rottweiler" }, { id: "rottweiler" }, { id: "rottweiler" }],
];

export const INITIAL_DEMO_GRID: DogGrid = [
  [{ id: "a" }, { id: "k" }, { id: "a" }],
  [{ id: "rottweiler" }, { id: "yorkie" }, { id: "rottweiler" }],
  [{ id: "wild", multiplier: 2 }, { id: "bonus" }, { id: "wild", multiplier: 3 }],
  [{ id: "rottweiler" }, { id: "yorkie" }, { id: "rottweiler" }],
  [{ id: "a" }, { id: "k" }, { id: "a" }],
];

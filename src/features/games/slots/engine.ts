import { randomFloat } from "@/lib/rng";
import type { SlotConfig, SlotSymbol } from "./config";

export type Grid = SlotSymbol[][];

function weightedSymbol(symbols: SlotSymbol[]): SlotSymbol {
  const total = symbols.reduce((a, s) => a + s.weight, 0);
  let roll = randomFloat() * total;
  for (const s of symbols) {
    roll -= s.weight;
    if (roll <= 0) return s;
  }
  return symbols[symbols.length - 1];
}

export function spinGrid(config: SlotConfig): Grid {
  const grid: Grid = [];
  for (let r = 0; r < config.reels; r++) {
    const column: SlotSymbol[] = [];
    for (let row = 0; row < config.rows; row++)
      column.push(weightedSymbol(config.symbols));
    grid.push(column);
  }
  return grid;
}

export interface LineWin {
  lineIndex: number;
  symbolId: string;
  count: number;
  payout: number;
  positions: { reel: number; row: number }[];
}

export interface SpinEvaluation {
  lineWins: LineWin[];
  scatterWin: {
    count: number;
    payout: number;
    positions: { reel: number; row: number }[];
  } | null;
  totalPayout: number;
  totalMultiplier: number;
}

/**
 * Оценка линий: слева направо, wild заменяет обычные символы.
 * Выплаты заданы в единицах ставки на линию.
 */
export function evaluateSpin(
  config: SlotConfig,
  grid: Grid,
  totalBet: number,
): SpinEvaluation {
  const lineBet = totalBet / config.lines.length;
  const wild = config.symbols.find((s) => s.kind === "wild");

  const lineWins: LineWin[] = [];

  config.lines.forEach((rows, lineIndex) => {
    const seq = rows.map((row, reel) => grid[reel][row]);
    // определить базовый символ: первый не-wild
    const base = seq.find((s) => s.kind !== "wild" && s.kind !== "scatter");
    if (!base) return; // только wild-ы → выплата по wild-символу
    const wildOnly = seq.every((s) => s.kind === "wild");
    const target = wildOnly ? wild : base;
    if (!target) return;

    let count = 0;
    const positions: { reel: number; row: number }[] = [];
    for (let i = 0; i < seq.length; i++) {
      const s = seq[i];
      const matches = s.id === target.id || s.kind === "wild";
      if (!matches) break;
      count++;
      positions.push({ reel: i, row: rows[i] });
    }
    if (count < 3) return;
    const pays = target.pays;
    const multiplier = pays[Math.min(pays.length - 1, count - 3)] ?? 0;
    const payout = multiplier * lineBet;
    if (payout > 0) {
      lineWins.push({
        lineIndex,
        symbolId: target.id,
        count,
        payout,
        positions,
      });
    }
  });

  // scatter: считается по всему полю, платит от общей ставки
  const scatter = config.symbols.find((s) => s.kind === "scatter");
  let scatterWin: SpinEvaluation["scatterWin"] = null;
  if (scatter) {
    const positions: { reel: number; row: number }[] = [];
    grid.forEach((col, reel) =>
      col.forEach((s, row) => {
        if (s.id === scatter.id) positions.push({ reel, row });
      }),
    );
    if (positions.length >= 3) {
      const idx = Math.min(scatter.pays.length - 1, positions.length - 3);
      const mult = scatter.pays[idx];
      scatterWin = {
        count: positions.length,
        payout: mult * totalBet,
        positions,
      };
    }
  }

  const rawPayout =
    lineWins.reduce((a, w) => a + w.payout, 0) + (scatterWin?.payout ?? 0);
  const cap = config.maxWinMultiplier * totalBet;
  const totalPayout = Math.min(rawPayout, cap);

  return {
    lineWins,
    scatterWin,
    totalPayout: Math.round(totalPayout * 100) / 100,
    totalMultiplier:
      totalBet > 0 ? Math.round((totalPayout / totalBet) * 100) / 100 : 0,
  };
}

export function linePath(
  config: SlotConfig,
  rows: number[],
  cellW: number,
  cellH: number,
) {
  return rows.map((row, i) => ({
    x: i * cellW + cellW / 2,
    y: row * cellH + cellH / 2,
  }));
}

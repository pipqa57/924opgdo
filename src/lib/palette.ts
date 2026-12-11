/**
 * Единая палитра для canvas/SVG/графиков.
 * Значения читаются из CSS-переменных, поэтому тема и токены — один источник
 * правды. В компонентах hex запрещён: здесь допустимы только fallback-значения
 * на случай SSR/первого кадра.
 */

export interface Palette {
  brand: string;
  brandSoft: string;
  win: string;
  loss: string;
  money: string;
  info: string;
  bg: string;
  surface: string;
  raised: string;
  line: string;
  text1: string;
  text2: string;
  text3: string;
}

const FALLBACK: Palette = {
  brand: "#6C5CFF",
  brandSoft: "rgba(108,92,255,0.35)",
  win: "#22D07A",
  loss: "#FF4D61",
  money: "#F5B83D",
  info: "#4CC3FF",
  bg: "#0B0E14",
  surface: "#121722",
  raised: "#181E2B",
  line: "#232A3A",
  text1: "#F2F4F8",
  text2: "#A7B0C3",
  text3: "#7C879C",
};

function readVar(name: string, fallback: string): string {
  if (typeof window === "undefined" || typeof document === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  return value || fallback;
}

function readRgb(name: string, fallbackHex: string): string {
  const triplet = readVar(name, "").replace(/\s+/g, " ");
  if (!triplet) return fallbackHex;
  return `rgb(${triplet})`;
}

function readRgbAlpha(name: string, alpha: number, fallback: string): string {
  const triplet = readVar(name, "").replace(/\s+/g, " ");
  if (!triplet) return fallback;
  return `rgb(${triplet} / ${alpha})`;
}

/** Актуальная палитра темы. Вызывать при монтировании canvas и при смене бренда. */
export function getPalette(): Palette {
  return {
    brand: readVar("--brand", FALLBACK.brand),
    brandSoft: readRgbAlpha("--brand-rgb", 0.35, FALLBACK.brandSoft),
    win: readVar("--win", FALLBACK.win),
    loss: readVar("--loss", FALLBACK.loss),
    money: readVar("--money", FALLBACK.money),
    info: readVar("--info", FALLBACK.info),
    bg: readVar("--bg-base", FALLBACK.bg),
    surface: readVar("--bg-surface", FALLBACK.surface),
    raised: readVar("--bg-raised", FALLBACK.raised),
    line: readVar("--line-subtle", FALLBACK.line),
    text1: readVar("--text-1", FALLBACK.text1),
    text2: readVar("--text-2", FALLBACK.text2),
    text3: readVar("--text-3", FALLBACK.text3),
  };
}

/** Полупрозрачный цвет роли: подходит для свечения и заливок. */
export function alpha(color: string, a: number): string {
  if (color.startsWith("#")) {
    const clean = color.replace("#", "");
    const full =
      clean.length === 3
        ? clean
            .split("")
            .map((c) => c + c)
            .join("")
        : clean;
    const r = Number.parseInt(full.slice(0, 2), 16);
    const g = Number.parseInt(full.slice(2, 4), 16);
    const b = Number.parseInt(full.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  }
  if (color.startsWith("rgb(")) {
    return color.replace("rgb(", "rgba(").replace(")", `, ${a})`);
  }
  return color;
}

export const paletteFallback = FALLBACK;

/**
 * Краски векторных иллюстраций (GameArt).
 * Иллюстрация — картинка, а не интерфейс: ей разрешены свои оттенки, но
 * они обязаны жить здесь, а не в JSX, чтобы тему можно было менять целиком.
 */
export const ART = {
  white: "#FFFFFF",
  paper: "#F3F8F6",
  cardPaper: "#E9F6F1",
  inkDeep: "#16211D",
  inkSoft: "#0A100E",
  well: "#0B1210",
  wellDark: "#0B1411",
  cardRed: "#B91C1C",
  cardTeal: "#0F766E",
  gold: "#F2CE74",
  goldDeep: "#C08A18",
  goldInk: "#2A1E08",
  green: "#00E58A",
  greenDeep: "#009D61",
  rose: "#FB7185",
  roseDeep: "#9F1239",
  roseSoft: "#FDA4AF",
  violet: "#A78BFA",
  violetDeep: "#7C3AED",
  cyan: "#38BDF8",
  lime: "#4ADE80",
  amber: "#FBBF24",
  fuchsia: "#C084FC",
  slate: "#2A3832",
  slateDeep: "#17211D",
  mint: "#EAFFF6",
  forest: "#007A4B",
  table: "#25352F",
  tableDeep: "#1B2A25",
  nearBlack: "#060908",
  shadow: "#000000",
} as const;

/** Список цветов для рядов статистики и легенды — только роли. */
export const ROLE_SERIES = [
  "rgb(var(--brand-rgb))",
  "rgb(var(--win-rgb))",
  "rgb(var(--info-rgb))",
  "rgb(var(--money-rgb))",
  "rgb(var(--loss-rgb))",
  "rgb(var(--text-2-rgb))",
] as const;

import type { AccentKey } from "@/types";

/**
 * Темы меняют ТОЛЬКО --brand. Победа/проигрыш/деньги остаются неизменными,
 * иначе выбранная «красная» тема сделала бы победу похожей на поражение.
 */
export interface BrandTheme {
  key: AccentKey;
  name: string;
  hex: string;
  hover: string;
  press: string;
  rgb: string;
}

export const BRANDS: Record<AccentKey, BrandTheme> = {
  indigo: {
    key: "indigo",
    name: "Индиго",
    hex: "#6C5CFF",
    hover: "#7D6EFF",
    press: "#5A4BEA",
    rgb: "108 92 255",
  },
  azure: {
    key: "azure",
    name: "Лазурь",
    hex: "#3AA0FF",
    hover: "#57B2FF",
    press: "#2A8BE0",
    rgb: "58 160 255",
  },
  fuchsia: {
    key: "fuchsia",
    name: "Фуксия",
    hex: "#C04CFF",
    hover: "#CD6BFF",
    press: "#A93BE6",
    rgb: "192 76 255",
  },
  lime: {
    key: "lime",
    name: "Лайм-неон",
    hex: "#8BE000",
    hover: "#9BF01A",
    press: "#77C200",
    rgb: "139 224 0",
  },
};

export const DEFAULT_BRAND: AccentKey = "indigo";

/** Старые значения (значения игр и сохранённые настройки) → новая тема. */
const LEGACY_MAP: Record<string, AccentKey> = {
  jade: "indigo",
  gold: "lime",
  orchid: "fuchsia",
  ruby: "fuchsia",
  sky: "azure",
};

export function normalizeBrand(value: unknown): AccentKey {
  if (typeof value === "string" && value in BRANDS) return value as AccentKey;
  if (typeof value === "string" && value in LEGACY_MAP) return LEGACY_MAP[value];
  return DEFAULT_BRAND;
}

/** Применяет тему: меняются только brand-переменные. */
export function applyAccent(key: AccentKey) {
  const brand = BRANDS[normalizeBrand(key)] ?? BRANDS[DEFAULT_BRAND];
  const root = document.documentElement;
  root.style.setProperty("--brand", brand.hex);
  root.style.setProperty("--brand-rgb", brand.rgb);
  root.style.setProperty("--brand-hover-rgb", hexToRgbTriplet(brand.hover));
  root.style.setProperty("--brand-press-rgb", hexToRgbTriplet(brand.press));
  root.dataset.brand = brand.key;
}

function hexToRgbTriplet(hex: string): string {
  const clean = hex.replace("#", "");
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
  return `${r} ${g} ${b}`;
}

export const ACCENT_LIST = Object.values(BRANDS);
/** Совместимость со старым кодом: {jade: …} больше нет, ключи новые. */
export const ACCENTS = BRANDS;

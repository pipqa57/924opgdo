import type { AccentKey } from "@/types";

export interface AccentTheme {
  key: AccentKey;
  name: string;
  hex: string;
  deep: string;
  rgb: string;
  soft: string;
  ink: string;
}

export const ACCENTS: Record<AccentKey, AccentTheme> = {
  jade: {
    key: "jade",
    name: "Изумруд",
    hex: "#10E88A",
    deep: "#009854",
    rgb: "16 232 138",
    soft: "#7AF5BD",
    ink: "#07140D",
  },
  gold: {
    key: "gold",
    name: "Золото",
    hex: "#FFA200",
    deep: "#E57200",
    rgb: "255 162 0",
    soft: "#FFC65C",
    ink: "#140D02",
  },
  orchid: {
    key: "orchid",
    name: "Орхидея",
    hex: "#9F88FF",
    deep: "#6242D6",
    rgb: "159 136 255",
    soft: "#C7B8FF",
    ink: "#0B0816",
  },
  ruby: {
    key: "ruby",
    name: "Рубин",
    hex: "#FF5C6C",
    deep: "#D4263B",
    rgb: "255 92 108",
    soft: "#FF99A3",
    ink: "#1A0609",
  },
  sky: {
    key: "sky",
    name: "Небо",
    hex: "#38C0FF",
    deep: "#0082C8",
    rgb: "56 192 255",
    soft: "#85D8FF",
    ink: "#05121A",
  },
};

export function applyAccent(key: AccentKey) {
  const a = ACCENTS[key] ?? ACCENTS.gold;
  const root = document.documentElement;
  root.style.setProperty("--accent", a.hex);
  root.style.setProperty("--accent-strong", a.hex);
  root.style.setProperty("--accent-deep", a.deep);
  root.style.setProperty("--accent-rgb", a.rgb);
  root.style.setProperty("--accent-ink", a.ink);
}

export const ACCENT_LIST = Object.values(ACCENTS);

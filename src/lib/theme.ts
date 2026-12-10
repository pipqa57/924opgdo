import type { AccentKey } from "@/types";

export interface AccentTheme {
  key: AccentKey;
  name: string;
  hex: string;
  deep: string;
  rgb: string;
  soft: string;
}

export const ACCENTS: Record<AccentKey, AccentTheme> = {
  jade: {
    key: "jade",
    name: "Изумруд",
    hex: "#1FE39B",
    deep: "#05A26D",
    rgb: "31 227 155",
    soft: "#7DF3C6",
  },
  gold: {
    key: "gold",
    name: "Золото",
    hex: "#EECB7A",
    deep: "#B98A32",
    rgb: "238 203 122",
    soft: "#FBEBBE",
  },
  orchid: {
    key: "orchid",
    name: "Орхидея",
    hex: "#8B7CF6",
    deep: "#7059E0",
    rgb: "139 124 246",
    soft: "#C3B8FD",
  },
  ruby: {
    key: "ruby",
    name: "Рубин",
    hex: "#FB7185",
    deep: "#E11D48",
    rgb: "251 113 133",
    soft: "#FDA4AF",
  },
  sky: {
    key: "sky",
    name: "Небо",
    hex: "#38BDF8",
    deep: "#0284C7",
    rgb: "56 189 248",
    soft: "#7DD3FC",
  },
};

export function applyAccent(key: AccentKey) {
  const a = ACCENTS[key] ?? ACCENTS.jade;
  const root = document.documentElement;
  root.style.setProperty("--accent", a.hex);
  root.style.setProperty("--accent-strong", a.hex);
  root.style.setProperty("--accent-deep", a.deep);
  root.style.setProperty("--accent-rgb", a.rgb);
}

export const ACCENT_LIST = Object.values(ACCENTS);

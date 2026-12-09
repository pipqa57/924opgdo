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
    hex: "#34D399",
    deep: "#059669",
    rgb: "52 211 153",
    soft: "#6EE7B7",
  },
  gold: {
    key: "gold",
    name: "Золото",
    hex: "#F2CE74",
    deep: "#C69333",
    rgb: "242 206 116",
    soft: "#F7DE9B",
  },
  orchid: {
    key: "orchid",
    name: "Орхидея",
    hex: "#A78BFA",
    deep: "#7C3AED",
    rgb: "167 139 250",
    soft: "#C4B5FD",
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

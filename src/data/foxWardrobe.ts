import type { FoxSlot } from "@/types";

export type FoxItemTier = "Базовый" | "Стильный" | "Люкс" | "Легендарный";

export interface FoxItem {
  id: string;
  slot: FoxSlot;
  name: string;
  description: string;
  price: number;
  cashbackPct: number;
  tier: FoxItemTier;
  swatch: string;
  accent: string;
}

export const FOX_SLOTS: { id: FoxSlot; label: string; hint: string }[] = [
  { id: "headwear", label: "Голова", hint: "Кепки, шляпы, короны" },
  { id: "eyewear", label: "Очки", hint: "Авиаторы, монокль, визор" },
  { id: "neckwear", label: "Одежда", hint: "Шарф, смокинг, цепь" },
  { id: "aura", label: "Эффект", hint: "Искры и сияние вокруг лисы" },
];

export const FOX_ITEMS: FoxItem[] = [
  // Голова (max +14%)
  {
    id: "cap-street",
    slot: "headwear",
    name: "Кепка LUMEN",
    description: "Фирменная чёрно-золотая бейсболка с эмблемой казино.",
    price: 500,
    cashbackPct: 2,
    tier: "Базовый",
    swatch: "#2B3042",
    accent: "#FFA200",
  },
  {
    id: "fedora-noir",
    slot: "headwear",
    name: "Шляпа крупье",
    description: "Бархатная тёмная федора с золотой атласной лентой.",
    price: 2500,
    cashbackPct: 4,
    tier: "Стильный",
    swatch: "#1D2030",
    accent: "#E5BF73",
  },
  {
    id: "crown-gold",
    slot: "headwear",
    name: "Золотая корона",
    description: "Королевская диадема из чистого золота с рубинами.",
    price: 10000,
    cashbackPct: 8,
    tier: "Люкс",
    swatch: "#F59E0B",
    accent: "#FB7185",
  },
  {
    id: "halo-diamond",
    slot: "headwear",
    name: "Бриллиантовый нимб",
    description: "Парящее хрустальное кольцо и огранённый бриллиант.",
    price: 30000,
    cashbackPct: 14,
    tier: "Легендарный",
    swatch: "#7DD3FC",
    accent: "#FFFFFF",
  },

  // Очки (max +10%)
  {
    id: "shades-aviator",
    slot: "eyewear",
    name: "Авиаторы Gold",
    description: "Тёмные глянцевые линзы в тонкой золотой оправе.",
    price: 800,
    cashbackPct: 2,
    tier: "Базовый",
    swatch: "#1E293B",
    accent: "#FBBF24",
  },
  {
    id: "monocle-gold",
    slot: "eyewear",
    name: "Золотой монокль",
    description: "Аристократический хрустальный монокль с цепочкой.",
    price: 4000,
    cashbackPct: 5,
    tier: "Стильный",
    swatch: "#E5BF73",
    accent: "#BAE6FD",
  },
  {
    id: "visor-neon",
    slot: "eyewear",
    name: "Кибер-визор",
    description: "Неоновый оптический визор хайроллера будущего.",
    price: 14000,
    cashbackPct: 10,
    tier: "Легендарный",
    swatch: "#06B6D4",
    accent: "#38BDF8",
  },

  // Одежда / Шея (max +12%)
  {
    id: "scarf-crimson",
    slot: "neckwear",
    name: "Бархатный шарф",
    description: "Мягкий рубиновый шарф из кашемира для уютной игры.",
    price: 1200,
    cashbackPct: 3,
    tier: "Базовый",
    swatch: "#BE123C",
    accent: "#FDA4AF",
  },
  {
    id: "bowtie-tux",
    slot: "neckwear",
    name: "Смокинг и бабочка",
    description: "Вечерний воротник крупье с алой шёлковой бабочкой.",
    price: 6000,
    cashbackPct: 7,
    tier: "Люкс",
    swatch: "#171A26",
    accent: "#E11D48",
  },
  {
    id: "chain-iced",
    slot: "neckwear",
    name: "Платиновая цепь",
    description: "Массивная золотая цепь и медальон с бриллиантом.",
    price: 18000,
    cashbackPct: 12,
    tier: "Легендарный",
    swatch: "#FBBF24",
    accent: "#7DD3FC",
  },

  // Аура (max +14%)
  {
    id: "aura-embers",
    slot: "aura",
    name: "Искры удачи",
    description: "Орбита из живых золотых искр, вращающихся вокруг лисы.",
    price: 3000,
    cashbackPct: 4,
    tier: "Стильный",
    swatch: "#F59E0B",
    accent: "#FDE68A",
  },
  {
    id: "aura-royale",
    slot: "aura",
    name: "Королевское сияние",
    description: "Кристаллы изумруда, сапфира и золота на орбите лисы.",
    price: 22000,
    cashbackPct: 14,
    tier: "Легендарный",
    swatch: "#10D981",
    accent: "#FFA200",
  },
];

export const FOX_ITEMS_BY_ID: Record<string, FoxItem> = Object.fromEntries(
  FOX_ITEMS.map((item) => [item.id, item]),
);

export interface FoxOutfitSet {
  id: string;
  name: string;
  description: string;
  items: string[];
  bonusPct: number;
  accent: string;
}

export const FOX_OUTFIT_SETS: FoxOutfitSet[] = [
  {
    id: "street-lumen",
    name: "Стрит-стайл",
    description: "Базовый городской образ для уверенного старта.",
    items: ["cap-street", "shades-aviator", "scarf-crimson"],
    bonusPct: 4,
    accent: "#FFA200",
  },
  {
    id: "noir-dealer",
    name: "Ночной крупье",
    description: "Классический шик VIP-столов блэкджека и рулетки.",
    items: ["fedora-noir", "monocle-gold", "bowtie-tux"],
    bonusPct: 6,
    accent: "#E5BF73",
  },
  {
    id: "emperor-lumen",
    name: "Император Люмен",
    description: "Легендарная экипировка высшего ранга казино.",
    items: ["halo-diamond", "visor-neon", "chain-iced", "aura-royale"],
    bonusPct: 10,
    accent: "#38BDF8",
  },
];

export const MAX_FOX_CASHBACK_PCT = 60;

export function activeFoxSet(
  equipped?: Partial<Record<FoxSlot, string>>,
): FoxOutfitSet | null {
  if (!equipped) return null;
  const equippedIds = new Set(
    (Object.values(equipped) as (string | undefined)[]).filter(
      (id): id is string => Boolean(id),
    ),
  );
  for (const set of FOX_OUTFIT_SETS) {
    if (set.items.every((id) => equippedIds.has(id))) {
      return set;
    }
  }
  return null;
}

export function foxCashbackBreakdown(
  equipped?: Partial<Record<FoxSlot, string>>,
): {
  itemsPct: number;
  setPct: number;
  totalPct: number;
  activeSet: FoxOutfitSet | null;
} {
  if (!equipped) {
    return { itemsPct: 0, setPct: 0, totalPct: 0, activeSet: null };
  }
  let itemsPct = 0;
  (Object.values(equipped) as (string | undefined)[]).forEach((id) => {
    if (!id) return;
    const item = FOX_ITEMS_BY_ID[id];
    if (item) itemsPct += item.cashbackPct;
  });
  const set = activeFoxSet(equipped);
  const setPct = set?.bonusPct ?? 0;
  const totalPct = Math.min(MAX_FOX_CASHBACK_PCT, itemsPct + setPct);
  return { itemsPct, setPct, totalPct, activeSet: set };
}

export function foxCashbackFromEquipped(
  equipped?: Partial<Record<FoxSlot, string>>,
): number {
  return foxCashbackBreakdown(equipped).totalPct;
}

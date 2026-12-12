import { randomInt } from "@/lib/rng";

export type Suit = "♠" | "♥" | "♦" | "♣";

export interface Card {
  id: string;
  rank: string;
  suit: Suit;
  value: number; // для блэкджека
  baccaratValue: number;
}

const RANKS: { rank: string; value: number; baccarat: number }[] = [
  { rank: "A", value: 11, baccarat: 1 },
  { rank: "2", value: 2, baccarat: 2 },
  { rank: "3", value: 3, baccarat: 3 },
  { rank: "4", value: 4, baccarat: 4 },
  { rank: "5", value: 5, baccarat: 5 },
  { rank: "6", value: 6, baccarat: 6 },
  { rank: "7", value: 7, baccarat: 7 },
  { rank: "8", value: 8, baccarat: 8 },
  { rank: "9", value: 9, baccarat: 9 },
  { rank: "10", value: 10, baccarat: 0 },
  { rank: "J", value: 10, baccarat: 0 },
  { rank: "Q", value: 10, baccarat: 0 },
  { rank: "K", value: 10, baccarat: 0 },
];

const SUITS: Suit[] = ["♠", "♥", "♦", "♣"];

let counter = 0;

/** Новая перетасованная колода (по умолчанию 6 колод), перемешивание Фишера–Йетса на CSPRNG. */
export function newShoe(decks = 6): Card[] {
  const cards: Card[] = [];
  for (let d = 0; d < decks; d++) {
    for (const suit of SUITS) {
      for (const r of RANKS) {
        cards.push({
          id: `c${counter++}_${r.rank}${suit}`,
          rank: r.rank,
          suit,
          value: r.value,
          baccaratValue: r.baccarat,
        });
      }
    }
  }
  for (let i = cards.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

export function handValue(cards: Card[]): { total: number; soft: boolean } {
  let total = cards.reduce((a, c) => a + c.value, 0);
  let aces = cards.filter((c) => c.rank === "A").length;
  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }
  return { total, soft: aces > 0 && total <= 21 };
}

export function baccaratTotal(cards: Card[]): number {
  return cards.reduce((a, c) => a + c.baccaratValue, 0) % 10;
}

export function isRed(suit: Suit) {
  return suit === "♥" || suit === "♦";
}

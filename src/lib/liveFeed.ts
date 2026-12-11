/**
 * «Живая» лента ставок.
 *
 * Источник — симуляция ботов: у платформы нет backend, поэтому для массовки
 * лента генерируется на клиенте. Реальные ставки игрока вклиниваются в неё
 * сверху, чтобы лента оставалась честной по отношению к своим же действиям.
 *
 * Генерация идёт детерминированно-накопительно в одном месте, поэтому все
 * подписчики (тикер в шапке, панель на главной) видят один и тот же поток.
 */

import { GAMES } from "@/data/games";
import { randomHex } from "./rng";

export type LiveFeedKind = "bot" | "you";

export interface LiveBet {
  id: string;
  player: string;
  avatar: string;
  gameId: string;
  gameName: string;
  multiplier: number;
  amount: number;
  payout: number;
  won: boolean;
  at: number;
  kind: LiveFeedKind;
}

const NAMES = [
  "NeonWolf",
  "Astra",
  "LuckyOrel",
  "Kryptos",
  "Максим",
  "V1rtuoso",
  "SilverFox",
  "Nika",
  "ZeroCool",
  "Aurum",
  "Сокол",
  "Jade",
  "Midnight",
  "Draco",
  "Каскад",
  "Pulse",
  "Echo",
  "Мята",
  "Rogue",
  "Лаки",
];

const AVATARS = ["🦊", "🐺", "🦁", "🐉", "🦉", "🐯", "🦅", "🐼", "🐸", "🦈", "🦄", "🐙"];

type Listener = (bets: LiveBet[]) => void;

class LiveFeed {
  private bets: LiveBet[] = [];
  private listeners = new Set<Listener>();
  private timer: number | null = null;
  private started = false;

  constructor() {
    this.bets = Array.from({ length: 18 }, (_, i) =>
      this.makeBot(Date.now() - (18 - i) * 2600),
    ).reverse();
  }

  private makeBot(at = Date.now()): LiveBet {
    const game = GAMES[Math.floor(Math.random() * GAMES.length)] ?? GAMES[0];
    const amount = Math.max(
      10,
      Math.round(
        [10, 25, 50, 100, 100, 250, 500, 750, 1000, 2500, 5000][
          Math.floor(Math.random() * 11)
        ] * (0.8 + Math.random() * 0.6),
      ),
    );
    const won = Math.random() < 0.47;
    const multiplier = won
      ? Math.round((1.05 + Math.pow(Math.random(), 2.4) * 24) * 100) / 100
      : 0;
    const payout = won ? Math.round(amount * multiplier) : 0;
    return {
      id: randomHex(6),
      player: NAMES[Math.floor(Math.random() * NAMES.length)],
      avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)],
      gameId: game.id,
      gameName: game.nameRu,
      multiplier,
      amount,
      payout,
      won,
      at,
      kind: "bot",
    };
  }

  private emit() {
    const snapshot = this.bets;
    this.listeners.forEach((l) => l(snapshot));
  }

  private push(bet: LiveBet) {
    this.bets = [bet, ...this.bets].slice(0, 60);
    this.emit();
  }

  subscribe(listener: Listener) {
    this.listeners.add(listener);
    listener(this.bets);
    this.ensureTicker();
    return () => {
      this.listeners.delete(listener);
      if (!this.listeners.size) this.stopTicker();
    };
  }

  /** Ставка самого игрока — попадает в ленту с пометкой «Вы». */
  reportUserBet(input: {
    gameId: string;
    amount: number;
    multiplier: number;
    payout: number;
    player: string;
    avatar: string;
  }) {
    const game = GAMES.find((g) => g.id === input.gameId);
    this.push({
      id: randomHex(6),
      player: input.player,
      avatar: input.avatar || "🦊",
      gameId: input.gameId,
      gameName: game?.nameRu ?? input.gameId,
      multiplier: Math.round((input.multiplier || 0) * 100) / 100,
      amount: Math.round(input.amount),
      payout: Math.round(input.payout),
      won: input.payout > input.amount,
      at: Date.now(),
      kind: "you",
    });
  }

  private ensureTicker() {
    if (this.started || typeof window === "undefined") return;
    this.started = true;
    const tick = () => {
      this.push(this.makeBot());
      this.timer = window.setTimeout(tick, 1600 + Math.random() * 2600);
    };
    this.timer = window.setTimeout(tick, 1800);
  }

  private stopTicker() {
    this.started = false;
    if (this.timer) window.clearTimeout(this.timer);
    this.timer = null;
  }

  get snapshot() {
    return this.bets;
  }
}

export const liveFeed = new LiveFeed();

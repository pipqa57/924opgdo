import { useParams } from "react-router-dom";
import { getGame, resolveGameId } from "@/data/games";
import { NotFoundPage } from "./NotFoundPage";
import { PlinkoGame } from "@/features/games/plinko/PlinkoGame";
import { RocketGame } from "@/features/games/rocket/RocketGame";
import { DiceGame } from "@/features/games/dice/DiceGame";
import { MinesGame } from "@/features/games/mines/MinesGame";
import { LimboGame } from "@/features/games/limbo/LimboGame";
import { KenoGame } from "@/features/games/keno/KenoGame";
import { RouletteGame } from "@/features/games/roulette/RouletteGame";
import { BaccaratGame } from "@/features/games/baccarat/BaccaratGame";
import { BlackjackGame } from "@/features/games/blackjack/BlackjackGame";
import { SlotGame } from "@/features/games/slots/SlotGame";

/**
 * Архитектура игр: каждый режим — самостоятельный компонент.
 * Чтобы добавить новую игру, достаточно описать её в data/games.ts,
 * создать компонент и добавить одну строку в REGISTRY.
 */
const REGISTRY: Record<string, () => JSX.Element> = {
  plinko: PlinkoGame,
  rocket: RocketGame,
  dice: DiceGame,
  mines: MinesGame,
  limbo: LimboGame,
  keno: KenoGame,
  roulette: RouletteGame,
  baccarat: BaccaratGame,
  blackjack: BlackjackGame,
};

/**
 * Маршрут игры. Прежние адреса (`/game/wheel`) разрешаются через таблицу
 * алиасов из `data/games.ts`, поэтому старые ссылки и история работают.
 */
export function GamePage() {
  const { gameId } = useParams();
  const canonical = resolveGameId(gameId);
  const meta = getGame(gameId);
  if (!meta) return <NotFoundPage />;
  if (meta.slotId) return <SlotGame slotId={meta.slotId} />;
  const Component = REGISTRY[meta.id];
  if (!Component) return <NotFoundPage />;
  return <Component />;
}

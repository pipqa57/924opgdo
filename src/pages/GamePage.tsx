import { useParams } from "react-router-dom";
import { GAMES_BY_ID } from "@/data/games";
import { NotFoundPage } from "./NotFoundPage";
import { PlinkoGame } from "@/features/games/plinko/PlinkoGame";
import { RocketGame } from "@/features/games/rocket/RocketGame";
import { DiceGame } from "@/features/games/dice/DiceGame";
import { MinesGame } from "@/features/games/mines/MinesGame";
import { LimboGame } from "@/features/games/limbo/LimboGame";
import { KenoGame } from "@/features/games/keno/KenoGame";
import { WheelGame } from "@/features/games/wheel/WheelGame";
import { HiLoGame } from "@/features/games/hilo/HiLoGame";
import { TowerGame } from "@/features/games/tower/TowerGame";
import { CoinFlipGame } from "@/features/games/coinflip/CoinFlipGame";
import { VaultGame } from "@/features/games/vault/VaultGame";
import { RouletteGame } from "@/features/games/roulette/RouletteGame";
import { BaccaratGame } from "@/features/games/baccarat/BaccaratGame";
import { BlackjackGame } from "@/features/games/blackjack/BlackjackGame";
import { SlotGame } from "@/features/games/slots/SlotGame";
import { DogHouseGame } from "@/features/games/doghouse/DogHouseGame";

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
  wheel: WheelGame,
  hilo: HiLoGame,
  tower: TowerGame,
  coinflip: CoinFlipGame,
  vault: VaultGame,
  roulette: RouletteGame,
  baccarat: BaccaratGame,
  blackjack: BlackjackGame,
  "dog-house": DogHouseGame,
};

export function GamePage() {
  const { gameId } = useParams();
  const meta = gameId ? GAMES_BY_ID[gameId] : undefined;
  if (!meta) return <NotFoundPage />;
  if (meta.slotId) return <SlotGame slotId={meta.slotId} />;
  const Component = REGISTRY[meta.id];
  if (!Component) return <NotFoundPage />;
  return <Component />;
}

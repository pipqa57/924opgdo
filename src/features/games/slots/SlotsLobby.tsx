import { Link } from "react-router-dom";
import { ArrowLeft, Flame, Heart, Play, Sparkles } from "lucide-react";
import { GAMES } from "@/data/games";
import { GameArt } from "@/components/GameArt";
import { useStore } from "@/store/store";
import { cn, formatCoins } from "@/lib/format";
import { sfx } from "@/lib/sound";
import type { GameMeta } from "@/types";

/**
 * Витрина слотов: шесть автоматов больше не выдаются за шесть разных игр.
 *
 * Механика у всех одна — барабаны и линии, поэтому в каталоге это ОДНА
 * категория «Слоты», а различия между автоматами (число барабанов, линий,
 * особые символы, лимиты и RTP) показаны здесь, на карточках выбора автомата.
 * Отдельные адреса `/game/slots-<id>` остаются рабочими, избранное и статистика
 * по каждому автомату сохраняются, ничего не мигрируется.
 */
export function SlotsLobby({ embedded = false }: { embedded?: boolean }) {
  const favorites = useStore((s) => s.favorites);
  const toggleFavorite = useStore((s) => s.toggleFavorite);
  const perGame = useStore((s) => s.stats.perGame);

  const machines = GAMES.filter((g) => g.family === "slots");
  const totalPlays = machines.reduce((sum, g) => sum + (perGame[g.id]?.plays ?? 0), 0);
  const bestRtp = machines.reduce((m, g) => Math.max(m, g.rtp), 0);

  const body = (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-h3 font-extrabold tracking-tight text-text-1">
            <Flame size={18} className="text-brand" /> Слоты
          </h2>
          <p className="mt-1 max-w-2xl text-body-sm text-text-3">
            Один игровой цикл — ставка на спин, результат по линиям. Автоматы
            отличаются барабанами, числом линий и особыми символами; выбирайте
            автомат ниже, а не отдельную «игру».
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 text-caption">
          <span className="rounded-md border border-line-strong bg-raised px-2 py-1 text-text-2">
            Автоматов: <span className="num text-text-1">{machines.length}</span>
          </span>
          <span className="rounded-md border border-line-strong bg-raised px-2 py-1 text-text-2">
            Макс. RTP: <span className="num text-win">{bestRtp}%</span>
          </span>
          <span className="rounded-md border border-line-strong bg-raised px-2 py-1 text-text-2">
            <span className="num text-text-1">{totalPlays}</span> спинов
          </span>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {machines.map((g) => (
          <SlotMachineCard
            key={g.id}
            game={g}
            plays={perGame[g.id]?.plays ?? 0}
            wins={perGame[g.id]?.wins ?? 0}
            isFav={favorites.includes(g.id)}
            onToggleFav={() => {
              sfx.click();
              toggleFavorite(g.id);
            }}
          />
        ))}
      </div>

      <p className="mt-4 rounded-md border border-line-strong bg-raised/60 px-3 py-2 text-caption text-text-3">
        Каждый автомат — локальная симуляция с честным CSPRNG: результат спина
        выбирается криптографическим генератором браузера, выплаты считаются по
        таблице линий. Это не серверная игра на реальные деньги, вывод средств
        недоступен.
      </p>
    </>
  );

  if (embedded) {
    return (
      <section
        aria-label="Витрина слотов"
        className="rounded-2xl border border-line-strong bg-surface/60 p-3 sm:p-4"
      >
        {body}
      </section>
    );
  }

  return (
    <div className="mx-auto max-w-[1500px] px-3 pb-10 sm:px-5">
      <div className="mt-3 flex items-center gap-2 sm:mt-4">
        <Link to="/games" className="btn-quiet py-1.5 text-body-sm">
          <ArrowLeft size={14} /> Каталог
        </Link>
      </div>
      <div className="mt-3">{body}</div>
    </div>
  );
}

function SlotMachineCard({
  game,
  plays,
  wins,
  isFav,
  onToggleFav,
}: {
  game: GameMeta;
  plays: number;
  wins: number;
  isFav: boolean;
  onToggleFav: () => void;
}) {
  return (
    <div className="group relative overflow-hidden rounded-xl border border-line-strong bg-surface/70">
      <Link
        to={`/game/${game.id}`}
        onClick={() => sfx.click()}
        className="block focus-visible:outline-none"
        aria-label={`Играть в ${game.nameRu}`}
      >
        <div className="relative aspect-[16/9] overflow-hidden">
          <GameArt
            kind={game.art}
            accent={game.accent}
            seed={game.id.length}
            className="h-full w-full transition-transform duration-700 group-hover:scale-[1.05]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/30 to-transparent" />
          <span className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-lg border border-line-strong bg-black/50 text-text-2 backdrop-blur">
            <Play size={13} className="ml-0.5" fill="currentColor" />
          </span>
        </div>
        <div className="p-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <p className="truncate font-display text-body font-bold text-text-1">
              {game.name}
            </p>
            <span className="num shrink-0 text-caption font-bold text-win">{game.rtp}%</span>
          </div>
          <p className="mt-0.5 text-caption text-text-2">{game.mechanics}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-caption text-text-3">
            <span className="rounded border border-line-subtle bg-raised px-1.5 py-0.5">
              от {formatCoins(game.minBet)}
            </span>
            <span className="rounded border border-line-subtle bg-raised px-1.5 py-0.5">
              {game.volatility}
            </span>
            {plays > 0 && (
              <span className="rounded border border-line-subtle bg-raised px-1.5 py-0.5">
                {plays} спинов
              </span>
            )}
            {wins > 0 && (
              <span className="num flex items-center gap-1 rounded border border-win/30 bg-win/10 px-1.5 py-0.5 text-win">
                <Sparkles size={10} /> {wins} в плюс
              </span>
            )}
          </div>
        </div>
      </Link>
      <button
        type="button"
        aria-label={isFav ? `Убрать ${game.nameRu} из избранного` : `Добавить ${game.nameRu} в избранное`}
        aria-pressed={isFav}
        onClick={onToggleFav}
        className={cn(
          "absolute left-2 top-2 grid h-8 w-8 place-items-center rounded-lg border backdrop-blur transition-colors",
          isFav
            ? "border-loss/40 bg-loss/20 text-loss"
            : "border-line-subtle bg-black/40 text-text-3 hover:text-text-1",
        )}
      >
        <Heart size={13} fill={isFav ? "currentColor" : "none"} />
      </button>
    </div>
  );
}

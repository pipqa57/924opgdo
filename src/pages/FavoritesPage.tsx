import { Link } from "react-router-dom";
import { Heart, Compass } from "lucide-react";
import { GAMES } from "@/data/games";
import { GameCard } from "@/components/GameCard";
import { useStore } from "@/store/store";

export function FavoritesPage() {
  const favorites = useStore((s) => s.favorites);
  const games = GAMES.filter((g) => favorites.includes(g.id));

  return (
    <div className="mx-auto max-w-[1500px] px-3 pb-10 sm:px-5">
      <div className="mt-4 flex items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            <Heart size={22} className="text-ruby-400" /> Избранное
          </h1>
          <p className="mt-1 text-[12.5px] text-white/35">
            {games.length
              ? `${games.length} игр в вашей коллекции`
              : "Добавляйте игры сердечком на карточке"}
          </p>
        </div>
        <Link to="/games" className="btn-ghost py-2">
          <Compass size={15} /> В каталог
        </Link>
      </div>

      {games.length === 0 ? (
        <div className="mt-10 flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.08] py-16 text-center">
          <Heart size={30} className="mb-3 text-white/15" />
          <p className="text-sm font-semibold text-white/60">
            В избранном пока пусто
          </p>
          <p className="mt-1 max-w-xs text-xs text-white/30">
            Нажмите на сердечко на любой карточке игры, чтобы быстро
            возвращаться к ней
          </p>
          <Link to="/games" className="btn-primary mt-4 py-2">
            Выбрать игры
          </Link>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 lg:gap-3">
          {games.map((g) => (
            <GameCard key={g.id} game={g} />
          ))}
        </div>
      )}
    </div>
  );
}

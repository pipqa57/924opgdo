import { Link } from "react-router-dom";
import { Heart, Compass } from "lucide-react";
import { GAMES } from "@/data/games";
import { GameCard } from "@/components/GameCard";
import { useStore } from "@/store/store";

export function FavoritesPage() {
  const favorites = useStore((s) => s.favorites);
  const games = GAMES.filter((g) => favorites.includes(g.id));

  return (
    <div className="mx-auto w-full max-w-[1500px] px-3 pb-10 sm:px-5">
      <div className="page-head mt-4">
        <div>
          <h1 className="page-title">
            <span className="grid h-8 w-8 place-items-center rounded-md bg-ruby-500/12 text-ruby-400 sm:h-9 sm:w-9">
              <Heart size={18} />
            </span>
            Избранное
          </h1>
          <p className="page-sub">
            {games.length
              ? `${games.length} игр в вашей коллекции`
              : "Добавляйте игры сердечком на карточке"}
          </p>
        </div>
        <Link to="/games" className="btn-ghost tap px-3.5 text-[12.5px]">
          <Compass size={15} /> В каталог
        </Link>
      </div>

      {games.length === 0 ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.1] bg-white/[0.015] px-6 py-14 text-center">
          <Heart size={30} className="mb-3 text-white/15" />
          <p className="text-sm font-semibold text-white/60">
            В избранном пока пусто
          </p>
          <p className="mt-1 max-w-xs text-xs text-white/30">
            Нажмите на сердечко на любой карточке игры, чтобы быстро
            возвращаться к ней
          </p>
          <Link to="/games" className="btn-primary tap mt-4 px-4 py-2.5">
            Выбрать игры
          </Link>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 xl:grid-cols-5">
          {games.map((g) => (
            <GameCard key={g.id} game={g} />
          ))}
        </div>
      )}
    </div>
  );
}

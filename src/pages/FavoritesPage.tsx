import { Link } from "react-router-dom";
import { Heart, Compass } from "lucide-react";
import { GAMES } from "@/data/games";
import { GameCard } from "@/components/GameCard";
import { useStore } from "@/store/store";

export function FavoritesPage() {
  const favorites = useStore((s) => s.favorites);
  const games = GAMES.filter((g) => favorites.includes(g.id));

  return (
    <div className="mx-auto max-w-[1460px] px-3 pb-12 sm:px-6 lg:px-8">
      <div className="mt-5 flex items-end justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div>
          <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.2em] text-[#FFA200]">
            Личный зал
          </p>
          <h1 className="mt-1 flex items-center gap-2.5 font-display text-2xl font-extrabold tracking-tight text-[#F5F7FC] sm:text-3xl">
            <Heart size={22} className="text-ruby-400" /> Избранное
          </h1>
          <p className="mt-0.5 text-[12px] text-[#8F96B2]">
            {games.length
              ? `${games.length} игр в вашей коллекции`
              : "Добавляйте игры сердечком на карточке"}
          </p>
        </div>
        <Link to="/games" className="btn-ghost tap py-2">
          <Compass size={15} /> В каталог
        </Link>
      </div>

      {games.length === 0 ? (
        <div className="mt-10 flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#1B1E2B]/70 py-16 text-center">
          <Heart size={30} className="mb-3 text-[#8F96B2]/45" />
          <p className="text-sm font-semibold text-[#F5F7FC]">
            В избранном пока пусто
          </p>
          <p className="mt-1 max-w-xs text-xs text-[#8F96B2]">
            Нажмите на сердечко на любой карточке игры, чтобы быстро
            возвращаться к ней
          </p>
          <Link to="/games" className="btn-primary tap mt-4 py-2">
            Выбрать игры
          </Link>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {games.map((g) => (
            <GameCard key={g.id} game={g} />
          ))}
        </div>
      )}
    </div>
  );
}

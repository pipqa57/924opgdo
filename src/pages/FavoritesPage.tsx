import { Link } from "react-router-dom";
import { Heart, Compass } from "lucide-react";
import { CATALOG_BY_ID, CATALOG_GAMES, GAMES, SLOT_GAMES } from "@/data/games";
import { GameCard } from "@/components/GameCard";
import { useStore } from "@/store/store";

export function FavoritesPage() {
  const favorites = useStore((s) => s.favorites);
  const slotFavs = SLOT_GAMES.filter((g) => favorites.includes(g.id));
  // Избранные автоматы собираются в один пункт «Слоты»; сами игровые id при
  // этом не теряются — их видно списком под карточкой группы.
  const games = [...GAMES.filter((g) => favorites.includes(g.id) && g.family !== "slots")];
  if (slotFavs.length > 0 && CATALOG_BY_ID.slots) games.unshift(CATALOG_BY_ID.slots);
  void CATALOG_GAMES;

  return (
    <div className="mx-auto max-w-[1500px] px-3 pb-10 sm:px-5">
      <div className="mt-4 flex items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight text-text-1 sm:text-3xl">
            <Heart size={22} className="text-loss" /> Избранное
          </h1>
          <p className="mt-1 text-body-sm text-text-3">
            {games.length
              ? `${games.length} игр в вашей коллекции`
              : "Добавляйте игры сердечком на карточке"}
          {slotFavs.length > 0 && (
            <>
              {" · "}
              автоматы в избранном: {slotFavs.map((g) => g.name).join(", ")}
            </>
          )}
          </p>
        </div>
        <Link to="/games" className="btn-line py-2">
          <Compass size={15} /> В каталог
        </Link>
      </div>

      {games.length === 0 ? (
        <div className="mt-10 flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong py-16 text-center">
          <Heart size={30} className="mb-3 text-text-3" />
          <p className="text-sm font-semibold text-text-2">
            В избранном пока пусто
          </p>
          <p className="mt-1 max-w-xs text-xs text-text-3">
            Нажмите на сердечко на любой карточке игры, чтобы быстро
            возвращаться к ней
          </p>
          <Link to="/games" className="btn-brand mt-4 py-2">
            Выбрать игры
          </Link>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 lg:gap-3">
          {games.map((g) => (
            <GameCard key={g.id} game={g} to={g.id === "slots" ? "/slots" : undefined} />
          ))}
        </div>
      )}
    </div>
  );
}

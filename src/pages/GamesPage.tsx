import { useMemo, useState } from "react";
import { Search, SlidersHorizontal, LayoutGrid, Heart, X } from "lucide-react";
import { GAMES, CATEGORY_LABELS } from "@/data/games";
import { GameCard } from "@/components/GameCard";
import { useStore } from "@/store/store";
import { cn } from "@/lib/format";
import type { GameCategory } from "@/types";

type Sort = "popular" | "name" | "rtp" | "new";

export function GamesPage() {
  const favorites = useStore((s) => s.favorites);
  const stats = useStore((s) => s.stats.perGame);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<GameCategory | "all" | "favorites">(
    "all",
  );
  const [sort, setSort] = useState<Sort>("popular");
  const [onlyFav, setOnlyFav] = useState(false);

  const filtered = useMemo(() => {
    let list = [...GAMES];
    if (onlyFav) list = list.filter((g) => favorites.includes(g.id));
    if (category === "favorites")
      list = list.filter((g) => favorites.includes(g.id));
    else if (category !== "all")
      list = list.filter((g) => g.category === category);
    const q = query.trim().toLowerCase();
    if (q)
      list = list.filter(
        (g) =>
          g.name.toLowerCase().includes(q) ||
          g.nameRu.toLowerCase().includes(q) ||
          g.tagline.toLowerCase().includes(q) ||
          g.description.toLowerCase().includes(q),
      );
    switch (sort) {
      case "name":
        list.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "rtp":
        list.sort((a, b) => b.rtp - a.rtp);
        break;
      case "new":
        list.sort(
          (a, b) =>
            (b.badge === "Новое" ? 1 : 0) - (a.badge === "Новое" ? 1 : 0),
        );
        break;
      default:
        list.sort(
          (a, b) => (stats[b.id]?.plays ?? 0) - (stats[a.id]?.plays ?? 0),
        );
    }
    return list;
  }, [query, category, sort, onlyFav, favorites, stats]);

  const categories: {
    key: GameCategory | "all" | "favorites";
    count: number;
  }[] = [
    { key: "all", count: GAMES.length },
    {
      key: "originals",
      count: GAMES.filter((g) => g.category === "originals").length,
    },
    { key: "slots", count: GAMES.filter((g) => g.category === "slots").length },
    { key: "table", count: GAMES.filter((g) => g.category === "table").length },
    { key: "favorites", count: favorites.length },
  ];

  return (
    <div className="mx-auto max-w-[1500px] px-3 pb-10 sm:px-5">
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3 sm:mt-4">
        <div>
          <h1 className="flex items-center gap-2 font-display text-h3 font-extrabold tracking-tight text-text-1 sm:text-3xl">
            <LayoutGrid size={20} className="text-brand sm:hidden" />
            <LayoutGrid size={22} className="hidden text-brand sm:block" /> Каталог игр
          </h1>
          <p className="mt-0.5 text-body-sm text-text-3 sm:mt-1 sm:text-body-sm">
            {GAMES.length} рабочих режимов · ничего не заблокировано
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-text-3"
          />
          <input
            type="search"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            aria-label="Поиск игр"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск игр…"
            className="input pl-9"
          />
          {query && (
            <button
              type="button"
              aria-label="Очистить"
              onClick={() => setQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-text-3 hover:text-text-1"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:mt-4 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="scrollbar-none -mx-3 flex gap-1.5 overflow-x-auto px-3 pb-1">
          {categories.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => {
                setCategory(c.key);
                setOnlyFav(false);
              }}
              className={cn(
                "tap flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2.5 text-body font-semibold transition-all active:scale-[0.98] sm:py-1.5 sm:text-body-sm",
                category === c.key
                  ? "border-brand/40 bg-brand/10 text-brand"
                  : "border-line-strong bg-overlay text-text-2 hover:border-line-strong hover:text-text-1",
              )}
            >
              {CATEGORY_LABELS[c.key]}
              <span className="num rounded bg-black/30 px-1 text-caption opacity-70">
                {c.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 sm:ml-auto">
          <button
            type="button"
            onClick={() => setOnlyFav((v) => !v)}
            className={cn(
              "tap flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 text-body font-semibold transition-all sm:h-auto sm:flex-none sm:px-2.5 sm:py-1.5 sm:text-body-sm",
              onlyFav
                ? "border-loss/40 bg-loss/10 text-loss"
                : "border-line-strong bg-overlay text-text-2 hover:text-text-1",
            )}
          >
            <Heart size={13} fill={onlyFav ? "currentColor" : "none"} />{" "}
            Избранное
          </button>
          <div className="relative flex h-11 flex-1 items-center gap-1.5 rounded-lg border border-line-strong bg-overlay px-2.5 sm:h-auto sm:flex-none sm:px-2">
            <SlidersHorizontal size={13} className="shrink-0 text-text-3" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="w-full cursor-pointer bg-transparent py-1.5 text-body font-semibold text-text-2 outline-none sm:w-auto sm:text-body-sm"
              aria-label="Сортировка"
            >
              <option className="bg-surface" value="popular">
                По популярности
              </option>
              <option className="bg-surface" value="name">
                По названию
              </option>
              <option className="bg-surface" value="rtp">
                По RTP
              </option>
              <option className="bg-surface" value="new">
                Новинки
              </option>
            </select>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10 flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong py-16 text-center">
          <LayoutGrid size={28} className="mb-3 text-text-3" />
          <p className="text-sm font-semibold text-text-2">
            Ничего не найдено
          </p>
          <p className="mt-1 text-xs text-text-3">
            Попробуйте изменить фильтры или поисковый запрос
          </p>
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:mt-4 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 xl:grid-cols-5">
          {filtered.map((g) => (
            <GameCard key={g.id} game={g} />
          ))}
        </div>
      )}
    </div>
  );
}

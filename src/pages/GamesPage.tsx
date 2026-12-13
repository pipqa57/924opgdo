import { useMemo, useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Search,
  SlidersHorizontal,
  LayoutGrid,
  Heart,
  X,
  Shuffle,
} from "lucide-react";
import { GAMES, CATEGORY_LABELS } from "@/data/games";
import { GameCard } from "@/components/GameCard";
import { useStore } from "@/store/store";
import { cn } from "@/lib/format";
import { sfx } from "@/lib/sound";
import { pick } from "@/lib/rng";
import type { GameCategory } from "@/types";

type Sort = "popular" | "name" | "rtp" | "new";

export function GamesPage() {
  const navigate = useNavigate();
  const favorites = useStore((s) => s.favorites);
  const stats = useStore((s) => s.stats.perGame);
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCat = searchParams.get("category");
  const validCat =
    initialCat === "originals" ||
    initialCat === "slots" ||
    initialCat === "table" ||
    initialCat === "favorites"
      ? initialCat
      : "all";

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<GameCategory | "all" | "favorites">(
    validCat,
  );
  const [sort, setSort] = useState<Sort>("popular");
  const [onlyFav, setOnlyFav] = useState(false);

  useEffect(() => {
    if (
      initialCat === "originals" ||
      initialCat === "slots" ||
      initialCat === "table" ||
      initialCat === "favorites"
    ) {
      setCategory(initialCat);
    }
  }, [initialCat]);

  const selectCategory = (next: GameCategory | "all" | "favorites") => {
    setCategory(next);
    setOnlyFav(false);
    if (next === "all") {
      searchParams.delete("category");
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ category: next }, { replace: true });
    }
  };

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

  const openRandomGame = () => {
    const pool = filtered.length > 0 ? filtered : GAMES;
    const pickGame = pick(pool);
    sfx.coin();
    navigate(`/game/${pickGame.id}`);
  };

  return (
    <div className="mx-auto max-w-[1460px] px-3 pb-12 sm:px-6 lg:px-8">
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-b border-[#F1F5FF]/10 pb-4">
        <div>
          <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.2em] text-[#FFA200]">
            Лобби казино
          </p>
          <h1 className="mt-1 flex items-center gap-2.5 font-display text-[24px] font-extrabold tracking-tight text-[#F1F5FF] sm:text-3xl">
            <LayoutGrid size={22} style={{ color: "var(--accent)" }} /> Каталог
            игр
          </h1>
          <p className="mt-0.5 text-[12px] text-[#F1F5FF]/55">
            {GAMES.length} авторских режимов · честная математика CSPRNG
          </p>
        </div>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          <button
            type="button"
            onClick={openRandomGame}
            className="btn-fox tap hidden h-10 shrink-0 px-3.5 text-[12.5px] sm:inline-flex"
          >
            <Shuffle size={14} /> Случайная
          </button>
          <div className="relative w-full sm:w-72">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#F1F5FF]/45"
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
                className="tap absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#F1F5FF]/45 hover:text-white"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="scrollbar-none -mx-3 flex gap-1.5 overflow-x-auto px-3 pb-1 sm:mx-0 sm:px-0">
          {categories.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => selectCategory(c.key)}
              className={cn(
                "tap flex h-10 shrink-0 items-center gap-2 rounded-xl border px-3.5 text-[13px] font-semibold transition-all sm:h-9 sm:text-[12.5px]",
                category === c.key
                  ? "border-transparent bg-[var(--accent)] text-[#140D02] shadow-[0_6px_18px_rgba(var(--accent-rgb),0.32)]"
                  : "border-white/10 bg-[#1B1E2B] text-[#C5CCE2] hover:border-white/25 hover:text-white",
              )}
            >
              {CATEGORY_LABELS[c.key]}
              <span className="num font-mono text-[11px] font-bold opacity-75">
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
              "tap flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3 text-[13px] font-semibold transition-all sm:h-9 sm:text-[12px]",
              onlyFav
                ? "border-ruby-400/60 bg-ruby-500/15 text-ruby-400"
                : "border-white/10 bg-[#1B1E2B] text-[#C5CCE2] hover:border-white/25 hover:text-white",
            )}
          >
            <Heart size={13} fill={onlyFav ? "currentColor" : "none"} />{" "}
            Избранное
          </button>
          <div className="relative flex h-10 min-w-0 flex-1 items-center gap-1.5 rounded-xl border border-white/10 bg-[#1B1E2B] px-2.5 sm:h-9 sm:flex-none sm:px-2.5">
            <SlidersHorizontal
              size={13}
              className="shrink-0 text-[#8F96B2]"
            />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="w-full cursor-pointer bg-transparent py-1 text-[13px] font-semibold text-white/90 outline-none sm:w-auto sm:text-[12px]"
              aria-label="Сортировка"
            >
              <option className="bg-[#1B1E2B]" value="popular">
                По популярности
              </option>
              <option className="bg-[#1B1E2B]" value="name">
                По названию
              </option>
              <option className="bg-[#1B1E2B]" value="rtp">
                По RTP
              </option>
              <option className="bg-[#1B1E2B]" value="new">
                Новинки
              </option>
            </select>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10 flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#1B1E2B]/70 py-16 text-center">
          <LayoutGrid size={28} className="mb-3 text-[#F1F5FF]/30" />
          <p className="text-sm font-semibold text-[#F1F5FF]/80">
            Ничего не найдено
          </p>
          <p className="mt-1 text-xs text-[#F1F5FF]/45">
            Попробуйте изменить фильтры или поисковый запрос
          </p>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {filtered.map((g) => (
            <GameCard key={g.id} game={g} />
          ))}
        </div>
      )}
    </div>
  );
}

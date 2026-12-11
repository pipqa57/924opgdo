import { Link } from "react-router-dom";
import { Heart, TrendingUp, Play } from "lucide-react";
import type { GameMeta } from "@/types";
import { GameArt } from "./GameArt";
import { cn, formatMultiplier } from "@/lib/format";
import { useStore } from "@/store/store";
import { sfx } from "@/lib/sound";
import { ACCENTS } from "@/lib/theme";

export function GameCard({
  game,
  size = "md",
  to,
}: {
  game: GameMeta;
  size?: "sm" | "md" | "lg";
  /** Переопределение ссылки: карточка группы «Слоты» ведёт на витрину. */
  to?: string;
}) {
  const favorites = useStore((s) => s.favorites);
  const compact = useStore((s) => s.settings.compact);
  const toggleFavorite = useStore((s) => s.toggleFavorite);
  const stats = useStore((s) => s.stats.perGame[game.id]);
  const isFav = favorites.includes(game.id);
  const accent = ACCENTS[game.accent];

  return (
    <div className="group relative">
      <Link
        to={to ?? `/game/${game.id}`}
        onClick={() => sfx.click()}
        className="card-hover block overflow-hidden rounded-2xl border border-line-strong bg-surface/60"
      >
        <div
          className={cn(
            "relative overflow-hidden",
            compact
              ? "aspect-[16/9]"
              : size === "sm"
                ? "aspect-[16/10]"
                : "aspect-[16/11]",
          )}
        >
          <GameArt
            kind={game.art}
            accent={game.accent}
            seed={game.id.length}
            className="h-full w-full transition-transform duration-700 group-hover:scale-[1.06]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/20 to-transparent opacity-80" />

          <div className="absolute inset-x-0 top-0 flex items-start justify-between p-2.5">
            <div className="flex gap-1.5">
              {game.badge && (
                <span
                  className="rounded-md px-1.5 py-0.5 text-caption sm:text-caption font-black uppercase tracking-wider text-[color:var(--bg-base)]"
                  style={{ background: accent.hex }}
                >
                  {game.badge}
                </span>
              )}
              {stats && stats.plays > 0 && (
                <span className="rounded-md bg-black/60 px-1.5 py-0.5 text-caption sm:text-caption font-bold text-text-2 backdrop-blur">
                  {stats.plays} игр
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            aria-label={isFav ? "Убрать из избранного" : "В избранное"}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              sfx.click();
              toggleFavorite(game.id);
            }}
            className={cn(
              "absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-lg border backdrop-blur transition-all",
              isFav
                ? "border-loss/40 bg-loss/20 text-loss"
                : "border-line-subtle bg-black/40 text-text-3 opacity-0 hover:text-text-1 group-hover:opacity-100",
            )}
          >
            <Heart size={13} fill={isFav ? "currentColor" : "none"} />
          </button>

          <div className="absolute inset-0 grid place-items-center opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            <span className="grid h-12 w-12 place-items-center rounded-full border border-line-strong bg-black/50 backdrop-blur">
              <Play
                size={18}
                className="ml-0.5 text-text-1"
                fill="currentColor"
              />
            </span>
          </div>

          <div className="absolute inset-x-0 bottom-0 p-2.5">
            <div className="flex items-end justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-display text-body font-bold text-text-1">
                  {game.name}
                </p>
                <p className="mt-0.5 truncate text-caption text-text-3">
                  {game.tagline}
                </p>
              </div>
              <span className="num shrink-0 rounded-md border border-line-subtle bg-black/50 px-1.5 py-0.5 text-caption sm:text-caption font-bold text-win">
                {game.rtp}%
              </span>
            </div>
          </div>
        </div>
      </Link>
    </div>
  );
}

export function GameRow({ game, rank }: { game: GameMeta; rank?: number }) {
  const accent = ACCENTS[game.accent];
  return (
    <Link
      data-mobile-action
      to={`/game/${game.id}`}
      onClick={() => sfx.click()}
      className="group flex items-center gap-3 rounded-xl border border-transparent px-2 py-2 transition-all hover:border-line-strong hover:bg-overlay"
    >
      {rank !== undefined && (
        <span className="num w-5 shrink-0 text-center font-display text-body-sm font-extrabold text-text-3 group-hover:text-text-2">
          {rank}
        </span>
      )}
      <span className="relative h-10 w-14 shrink-0 overflow-hidden rounded-lg border border-line-strong">
        <GameArt
          kind={game.art}
          accent={game.accent}
          seed={game.id.length + 2}
          className="h-full w-full"
        />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-body-sm font-semibold text-text-1 group-hover:text-text-1">
          {game.name}
        </span>
        <span className="block truncate text-caption text-text-3">
          {game.volatility} волатильность
        </span>
      </span>
      <span
        className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-line-strong bg-overlay text-text-3 transition-all group-hover:border-transparent group-hover:text-[color:var(--bg-base)]"
        style={{}}
      >
        <span
          className="absolute h-7 w-7 rounded-lg opacity-0 transition-opacity group-hover:opacity-100"
          style={{ background: accent.hex }}
        />
        <TrendingUp size={13} className="relative z-10" />
      </span>
    </Link>
  );
}

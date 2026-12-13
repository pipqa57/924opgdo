import { Link } from "react-router-dom";
import { ArrowUpRight, Heart, Play } from "lucide-react";
import type { AccentKey, GameMeta } from "@/types";
import { GameArt } from "./GameArt";
import { cn } from "@/lib/format";
import { useStore } from "@/store/store";
import { sfx } from "@/lib/sound";

const CATEGORY_TAG: Record<GameMeta["category"], string> = {
  originals: "Originals",
  table: "Live & Table",
  slots: "Slots",
};

const ACCENT_BORDER: Record<AccentKey, string> = {
  jade: "hover:border-jade-400/60",
  gold: "hover:border-[#FFA200]/70",
  orchid: "hover:border-orchid-400/60",
  ruby: "hover:border-ruby-400/60",
  sky: "hover:border-sky-400/60",
};

const BADGE_TONE: Record<string, string> = {
  Хит: "bg-gradient-to-r from-[#FFB830] to-[#EE7A00] text-[#140D02]",
  Топ: "bg-gradient-to-r from-[#10D981] to-[#07A35F] text-[#03170D]",
  Новое: "bg-gradient-to-r from-[#9F88FF] to-[#6B4FE0] text-white",
  Эксклюзив: "bg-gradient-to-r from-[#FFE28A] to-[#FFA200] text-[#140D02]",
};

export function GameCard({
  game,
  size = "md",
}: {
  game: GameMeta;
  size?: "sm" | "md" | "lg";
}) {
  const favorites = useStore((s) => s.favorites);
  const compact = useStore((s) => s.settings.compact);
  const toggleFavorite = useStore((s) => s.toggleFavorite);
  const stats = useStore((s) => s.stats.perGame[game.id]);
  const isFav = favorites.includes(game.id);

  return (
    <div className="group relative">
      <Link
        to={`/game/${game.id}`}
        onClick={() => sfx.click()}
        className={cn(
          "card-hover block overflow-hidden rounded-2xl border border-white/[0.08] bg-[#1B1E2B] shadow-[0_14px_28px_-16px_rgba(0,0,0,0.8)]",
          ACCENT_BORDER[game.accent],
        )}
      >
        {/* ИГРОВАЯ ОБЛОЖКА */}
        <div
          className={cn(
            "relative overflow-hidden bg-[#13151F]",
            compact
              ? "aspect-[16/9]"
              : size === "sm"
                ? "aspect-[16/10]"
                : "aspect-[4/3]",
          )}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent opacity-60 transition-opacity group-hover:via-[#FFA200]/80 group-hover:opacity-100"
          />
          <GameArt
            kind={game.art}
            accent={game.accent}
            seed={game.id.length}
            className="h-full w-full transition-transform duration-300 group-hover:scale-[1.06]"
          />

          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#1B1E2B] via-[#1B1E2B]/50 to-transparent" />

          <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between p-2.5">
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-extrabold uppercase tracking-[0.1em]">
              {game.badge && (
                <span
                  className={cn(
                    "rounded-md px-2 py-0.5 shadow-sm",
                    BADGE_TONE[game.badge] ?? "bg-white text-[#13151F]",
                  )}
                >
                  {game.badge}
                </span>
              )}
              {stats && stats.plays > 0 && (
                <span className="rounded-md border border-white/15 bg-[#13151F]/85 px-1.5 py-0.5 text-white/90 backdrop-blur-sm">
                  {stats.plays}×
                </span>
              )}
            </div>
          </div>

          <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center bg-[#13151F]/65 opacity-0 backdrop-blur-[2px] transition-opacity duration-150 group-hover:opacity-100">
            <span className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-display text-[12.5px] font-extrabold shadow-[0_10px_28px_rgba(255,162,0,0.45)]">
              <Play size={13} fill="currentColor" /> Играть
            </span>
          </div>
        </div>

        {/* КАРТОЧКА РЕЖИМА */}
        <div className="border-t border-white/[0.06] bg-[#1B1E2B] py-2.5 pl-3.5 pr-12">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate font-display text-[14.5px] font-extrabold tracking-tight text-white group-hover:text-[#FFA200]">
              {game.name}
            </p>
            <span className="num shrink-0 rounded-md bg-[#FFA200]/12 px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#FFA200]">
              {game.rtp}%
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between gap-2">
            <p className="truncate text-[11.5px] text-[#8F96B2]">
              {game.nameRu}
            </p>
            <span className="shrink-0 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8F96B2]/75">
              {CATEGORY_TAG[game.category]}
            </span>
          </div>
        </div>
      </Link>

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
          "tap absolute bottom-2.5 right-2.5 z-10 grid h-9 w-9 place-items-center rounded-xl border transition-all",
          isFav
            ? "border-ruby-400/50 bg-ruby-500/15 text-ruby-400"
            : "border-white/12 bg-[#232738] text-[#8F96B2] opacity-85 hover:text-white sm:opacity-0 sm:group-hover:opacity-100",
        )}
      >
        <Heart size={14} fill={isFav ? "currentColor" : "none"} />
      </button>
    </div>
  );
}

export function GameRow({ game, rank }: { game: GameMeta; rank?: number }) {
  return (
    <Link
      data-mobile-action
      to={`/game/${game.id}`}
      onClick={() => sfx.click()}
      className="group flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-white/[0.05]"
    >
      {rank !== undefined && (
        <span className="num w-6 shrink-0 text-center font-mono text-[12px] font-bold text-[#8F96B2] group-hover:text-[#FFA200]">
          0{rank}
        </span>
      )}
      <span className="relative h-10 w-14 shrink-0 overflow-hidden rounded-lg border border-white/12">
        <GameArt
          kind={game.art}
          accent={game.accent}
          seed={game.id.length + 2}
          className="h-full w-full"
        />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-display text-[13.5px] font-bold text-white group-hover:text-[#FFA200]">
          {game.name}
        </span>
        <span className="block truncate font-mono text-[10.5px] text-[#8F96B2]">
          {game.volatility} · RTP {game.rtp}%
        </span>
      </span>
      <ArrowUpRight
        size={15}
        className="shrink-0 text-[#8F96B2]/70 transition-colors group-hover:text-[#FFA200]"
      />
    </Link>
  );
}

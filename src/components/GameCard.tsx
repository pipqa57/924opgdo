import { Link } from "react-router-dom";
import { Heart, Play, TrendingUp } from "lucide-react";
import type { GameMeta } from "@/types";
import { GameArt } from "./GameArt";
import { cn } from "@/lib/format";
import { useStore } from "@/store/store";
import { sfx } from "@/lib/sound";

const CATEGORY_TAG: Record<GameMeta["category"], string> = {
  originals: "Originals",
  table: "Table VIP",
  slots: "Слот-зал",
};

const ACCENT_RING: Record<GameMeta["accent"], string> = {
  jade: "group-hover:border-jade-400/50",
  gold: "group-hover:border-gold-400/50",
  orchid: "group-hover:border-orchid-400/50",
  ruby: "group-hover:border-ruby-400/50",
  sky: "group-hover:border-sky-400/50",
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
          "card-hover block overflow-hidden rounded-2xl border border-white/[0.08] bg-[#12151F] shadow-card",
          ACCENT_RING[game.accent],
        )}
      >
        {/* STUDIO ART COVER */}
        <div
          className={cn(
            "relative overflow-hidden bg-[#0A0C12]",
            compact
              ? "aspect-[16/9]"
              : size === "sm"
                ? "aspect-[16/10]"
                : "aspect-[4/3]",
          )}
        >
          <GameArt
            kind={game.art}
            accent={game.accent}
            seed={game.id.length}
            className="h-full w-full transition-transform duration-500 group-hover:scale-[1.06]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#12151F]/70 via-transparent to-black/25" />

          {/* Top status markers */}
          <div className="absolute inset-x-0 top-0 flex items-start justify-between p-2.5">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em]">
              {game.badge && (
                <span className="rounded-md bg-gold-grad px-2 py-0.5 text-[#171004] shadow-sm">
                  {game.badge}
                </span>
              )}
              {stats && stats.plays > 0 && (
                <span className="rounded-md bg-black/60 px-1.5 py-0.5 text-gold-200/90 backdrop-blur-sm">
                  {stats.plays}×
                </span>
              )}
            </div>
          </div>

          {/* Hover Play Reveal */}
          <div className="pointer-events-none absolute inset-0 grid place-items-center bg-black/25 opacity-0 backdrop-blur-[1px] transition-opacity duration-200 group-hover:opacity-100">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-gold-grad px-4 py-2 text-[12px] font-extrabold text-[#171004] shadow-goldglow">
              <Play size={13} fill="currentColor" /> Играть
            </span>
          </div>
        </div>

        {/* CLEAN EDITORIAL METADATA FOOTER */}
        <div className="border-t border-white/[0.06] bg-[#12151F] px-3.5 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate font-display text-[14.5px] font-extrabold tracking-tight text-white group-hover:text-gold-100">
              {game.name}
            </p>
            <span className="num shrink-0 text-[11px] font-bold text-jade-300">
              {game.rtp}%
            </span>
          </div>
          <div className="mt-0.5 flex items-center justify-between gap-2">
            <p className="truncate text-[11px] text-white/45">{game.nameRu}</p>
            <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-gold-300/60">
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
          "tap absolute right-2 top-2 z-10 grid h-9 w-9 place-items-center rounded-xl border backdrop-blur-md transition-all",
          isFav
            ? "border-ruby-400/50 bg-ruby-500/20 text-ruby-400"
            : "border-white/10 bg-black/55 text-white/55 opacity-0 hover:border-gold-400/40 hover:text-gold-200 group-hover:opacity-100",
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
      className="group flex items-center gap-3 border-b border-white/[0.05] px-2 py-2.5 transition-colors last:border-0 hover:bg-white/[0.03]"
    >
      {rank !== undefined && (
        <span className="num w-5 shrink-0 text-center font-serif text-[14px] font-bold italic text-gold-300/55 group-hover:text-gold-200">
          {rank}
        </span>
      )}
      <span className="relative h-10 w-14 shrink-0 overflow-hidden rounded-lg border border-white/[0.08]">
        <GameArt
          kind={game.art}
          accent={game.accent}
          seed={game.id.length + 2}
          className="h-full w-full"
        />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-semibold text-gold-100 group-hover:text-white">
          {game.name}
        </span>
        <span className="block truncate text-[10.5px] text-white/40">
          {game.volatility} волатильность · RTP {game.rtp}%
        </span>
      </span>
      <TrendingUp
        size={14}
        className="shrink-0 text-white/25 transition-colors group-hover:text-gold-300"
      />
    </Link>
  );
}

import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Heart, Play, TrendingUp } from "lucide-react";
import type { GameMeta } from "@/types";
import { GameArt } from "./GameArt";
import { cn, formatMultiplier } from "@/lib/format";
import { useStore } from "@/store/store";
import { sfx } from "@/lib/sound";
import { ACCENTS } from "@/lib/theme";

/**
 * AGENT 3 · Карточка игры.
 * Иерархия: графика → название → подпись → метрика. Один тап-таргет,
 * отдельная кнопка «в избранное» с собственной зоной 44×44 на мобильном.
 */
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
  const accent = ACCENTS[game.accent];

  const ratio = compact
    ? "aspect-[16/9]"
    : size === "sm"
      ? "aspect-[16/10]"
      : size === "lg"
        ? "aspect-[16/12]"
        : "aspect-[16/11]";

  return (
    <motion.div
      className="group relative"
      whileTap={{ scale: 0.975 }}
      transition={{ type: "spring", stiffness: 500, damping: 32 }}
    >
      <Link
        to={`/game/${game.id}`}
        onClick={() => sfx.click()}
        className="card-hover shine block overflow-hidden rounded-xl border border-white/[0.07] bg-ink-800/70 shadow-e2"
        aria-label={`Играть в ${game.nameRu}`}
      >
        <div className={cn("relative overflow-hidden", ratio)}>
          <GameArt
            kind={game.art}
            accent={game.accent}
            seed={game.id.length}
            className="h-full w-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.07]"
          />

          {/* затемнение снизу для читаемости названия */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#05070c] via-[#05070c]/25 to-transparent opacity-90" />
          {/* тонкая кромка сверху */}
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />

          {/* бейдж / счётчик игр */}
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-1.5 p-2">
            <div className="flex min-w-0 gap-1">
              {game.badge && (
                <span
                  className="rounded-md px-1.5 py-[3px] text-[9px] font-black uppercase tracking-[0.1em] text-[#04120c] shadow-sm"
                  style={{ background: accent.hex }}
                >
                  {game.badge}
                </span>
              )}
              {stats && stats.plays > 0 && (
                <span className="num rounded-md bg-black/55 px-1.5 py-[3px] text-[9px] font-bold text-white/70 backdrop-blur-sm">
                  {stats.plays} игр
                </span>
              )}
            </div>
          </div>

          {/* избранное: настоящая кнопка с зоной 44×44, визуально компактная */}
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
              "absolute right-0 top-0 grid h-11 w-11 place-items-center pr-1.5 pt-1.5",
              isFav ? "text-ruby-400" : "text-white/55",
            )}
          >
            <span
              className={cn(
                "grid h-7 w-7 place-items-center rounded-md border transition-all",
                isFav
                  ? "border-ruby-400/40 bg-ruby-500/22 backdrop-blur-sm"
                  : "border-white/12 bg-black/40 backdrop-blur-sm md:opacity-0 md:group-hover:opacity-100",
              )}
            >
              <Heart size={12.5} fill={isFav ? "currentColor" : "none"} />
            </span>
          </button>

          {/* play-оверлей (только устройства с курсором) */}
          <div className="absolute inset-0 hidden place-items-center opacity-0 transition-opacity duration-300 group-hover:opacity-100 lg:grid">
            <span className="grid h-12 w-12 place-items-center rounded-full border border-white/25 bg-black/55 shadow-lg backdrop-blur">
              <Play size={17} className="ml-0.5 text-white" fill="currentColor" />
            </span>
          </div>

          {/* название и метрика */}
          <div className="absolute inset-x-0 bottom-0 p-2.5">
            <div className="flex items-end justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-display text-[13px] font-extrabold leading-tight tracking-tight text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)] sm:text-[13.5px]">
                  {game.name}
                </p>
                <p className="mt-0.5 truncate text-[10px] leading-tight text-white/45">
                  {size === "sm" ? game.volatility : game.tagline}
                </p>
              </div>
              <span
                className="num shrink-0 rounded-md border px-1.5 py-[2px] text-[9.5px] font-bold"
                style={{
                  borderColor: `${accent.hex}33`,
                  background: `${accent.hex}1a`,
                  color: accent.soft,
                }}
              >
                {game.rtp}%
              </span>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export function GameRow({ game, rank }: { game: GameMeta; rank?: number }) {
  const accent = ACCENTS[game.accent];
  const stats = useStore((s) => s.stats.perGame[game.id]);
  return (
    <Link
      data-mobile-action
      to={`/game/${game.id}`}
      onClick={() => sfx.click()}
      className="group flex min-h-[56px] items-center gap-3 rounded-lg border border-transparent px-2 py-2 transition-all hover:border-white/[0.08] hover:bg-white/[0.03]"
    >
      {rank !== undefined && (
        <span className="num w-5 shrink-0 text-center font-display text-[12px] font-extrabold text-white/25 group-hover:text-white/50">
          {rank}
        </span>
      )}
      <span className="relative h-10 w-14 shrink-0 overflow-hidden rounded-md border border-white/[0.09]">
        <GameArt
          kind={game.art}
          accent={game.accent}
          seed={game.id.length + 2}
          className="h-full w-full"
        />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12.5px] font-semibold text-white/85 group-hover:text-white">
          {game.name}
        </span>
        <span className="block truncate text-[10.5px] text-white/30">
          {stats && stats.plays > 0
            ? `${stats.plays} игр · ${formatMultiplier(
                stats.wagered > 0 ? stats.won / stats.wagered : 0,
              )}`
            : `${game.volatility} волатильность`}
        </span>
      </span>
      <span
        className="relative grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-md border border-white/[0.08] bg-white/[0.03] text-white/35 transition-all group-hover:border-transparent group-hover:text-[#04120c]"
        style={{}}
      >
        <span
          className="absolute inset-0 opacity-0 transition-opacity group-hover:opacity-100"
          style={{ background: accent.hex }}
        />
        <TrendingUp size={13} className="relative z-10" />
      </span>
    </Link>
  );
}

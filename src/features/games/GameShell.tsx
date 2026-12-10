import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Heart,
  History,
  Info,
  Maximize,
  Volume2,
  VolumeX,
  ShieldCheck,
  MoreHorizontal,
  Star,
} from "lucide-react";
import type { GameMeta } from "@/types";
import { GameArt } from "@/components/GameArt";
import { useStore } from "@/store/store";
import { cn, formatCoins, formatDate, formatMultiplier } from "@/lib/format";
import { sfx } from "@/lib/sound";
import { Modal } from "@/components/ui";

export function GameShell({
  game,
  children,
  side,
  history,
  info,
}: {
  game: GameMeta;
  children: ReactNode;
  side: ReactNode;
  history?: ReactNode;
  info?: ReactNode;
}) {
  const navigate = useNavigate();
  const favorites = useStore((s) => s.favorites);
  const toggleFavorite = useStore((s) => s.toggleFavorite);
  const settings = useStore((s) => s.settings);
  const updateSettings = useStore((s) => s.updateSettings);
  const pushRecent = useStore((s) => s.pushRecent);
  const bets = useStore((s) => s.bets);
  const containerRef = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const isFav = favorites.includes(game.id);
  const gameBets = bets.filter((b) => b.gameId === game.id).slice(0, 40);

  useEffect(() => {
    pushRecent(game.id);
    document.title = `${game.name} · LUMEN`;
    return () => {
      document.title = "LUMEN · Виртуальное казино";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.id]);

  useEffect(() => {
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const toggleFs = async () => {
    sfx.click();
    try {
      if (!document.fullscreenElement) {
        await containerRef.current?.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      setFullscreen((v) => !v);
    }
  };

  return (
    <div
      ref={containerRef}
      className={cn(
        "mx-auto w-full max-w-[1500px] px-3 pb-10 sm:px-5",
        fullscreen && "overflow-auto bg-ink-950 p-3",
      )}
    >
      {/* МОБИЛЬНЫЙ ТОП-БАР: назад, название, история, правила, ещё */}
      <div className="mb-2 flex items-center gap-1.5 sm:mb-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="tap grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/[0.07] bg-white/[0.04] text-white/70 active:bg-white/[0.08]"
          aria-label="Назад"
        >
          <ArrowLeft size={18} />
        </button>

        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-[15px] font-extrabold leading-tight text-white">
            {game.nameRu}
          </h1>
          <p className="num truncate text-[10.5px] text-white/35">
            RTP {game.rtp}% · {game.volatility} волатильность
          </p>
        </div>

        <button
          type="button"
          onClick={() => setHistoryOpen(true)}
          className="tap grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/[0.07] bg-white/[0.04] text-white/60 active:bg-white/[0.08]"
          aria-label="История раундов"
        >
          <History size={17} />
        </button>
        <button
          type="button"
          onClick={() => setInfoOpen(true)}
          className="tap grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/[0.07] bg-white/[0.04] text-white/60 active:bg-white/[0.08]"
          aria-label="Правила и выплаты"
        >
          <Info size={17} />
        </button>
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className="tap grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/[0.07] bg-white/[0.04] text-white/60 active:bg-white/[0.08]"
          aria-label="Ещё"
        >
          <MoreHorizontal size={17} />
        </button>
      </div>

      {/* ДЕСКТОПНЫЙ ТОП-БАР (без изменений) */}
      <div className="mb-3 hidden flex-wrap items-center gap-2 sm:mb-4 lg:flex" aria-hidden="true">
        <Link
          to="/games"
          className="flex min-w-0 items-center gap-1.5 text-[12px] text-white/30"
          aria-label="К каталогу игр"
        >
          <ChevronRight size={12} />
          <span className="truncate font-semibold text-white/70">
            {game.nameRu}
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-1.5">
          <span className="chip hidden sm:inline-flex">
            <ShieldCheck size={11} className="text-jade-400" /> RTP {game.rtp}%
          </span>
          <span className="chip hidden md:inline-flex">
            Волатильность: {game.volatility}
          </span>
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="grid h-9 w-9 place-items-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-white/45 hover:text-white"
            aria-label="История раундов"
            title="История раундов"
          >
            <History size={15} />
          </button>
          <button
            type="button"
            onClick={() => setInfoOpen(true)}
            className="grid h-9 w-9 place-items-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-white/45 hover:text-white"
            aria-label="Правила и выплаты"
            title="Правила и выплаты"
          >
            <Info size={15} />
          </button>
          <button
            type="button"
            onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
            className="grid h-9 w-9 place-items-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-white/45 hover:text-white"
            aria-label="Звук"
            title="Звук"
          >
            {settings.soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
          <button
            type="button"
            onClick={() => {
              sfx.click();
              toggleFavorite(game.id);
            }}
            className={cn(
              "grid h-9 w-9 place-items-center rounded-lg border transition-colors",
              isFav
                ? "border-ruby-400/40 bg-ruby-500/10 text-ruby-400"
                : "border-white/[0.07] bg-white/[0.03] text-white/45 hover:text-white",
            )}
            aria-label={isFav ? "Убрать из избранного" : "В избранное"}
            title={isFav ? "Убрать из избранного" : "В избранное"}
          >
            <Heart size={15} fill={isFav ? "currentColor" : "none"} />
          </button>
          <button
            type="button"
            onClick={toggleFs}
            className="grid h-9 w-9 place-items-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-white/45 hover:text-white"
            aria-label="Полный экран"
            title="Полный экран"
          >
            {fullscreen ? <Minimize2 size={15} /> : <Maximize size={15} />}
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 lg:grid lg:grid-cols-[minmax(0,1fr)_352px] lg:gap-4">
        <div className="order-1 lg:col-start-1 lg:row-start-1">
          <div className="relative overflow-hidden rounded-2xl border border-white/[0.07] bg-ink-850/60">
            <div className="pointer-events-none absolute inset-0 opacity-[0.5]">
              <GameArt
                kind={game.art}
                accent={game.accent}
                seed={11}
                className="h-full w-full"
              />
            </div>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-ink-950/40 via-ink-950/10 to-ink-950/85" />
            <div className="relative p-2 sm:p-5">
              <div className="game-stage rounded-xl">{children}</div>
            </div>
          </div>

        </div>

        {/* история раундов — после контролов на мобильном */}
        <div className="order-3 space-y-3 lg:col-start-1 lg:row-start-2 lg:space-y-4">
          {history && (
            <div className="surface overflow-hidden">
              <div className="flex items-center justify-between border-b border-white/[0.05] px-4 py-2.5">
                <h3 className="flex items-center gap-2 font-display text-[11.5px] font-bold uppercase tracking-[0.14em] text-white/45">
                  <History size={13} /> Последние результаты
                </h3>
                <button
                  type="button"
                  onClick={() => setHistoryOpen(true)}
                  className="tap -mr-1 rounded-lg px-2 py-2 text-[11.5px] font-semibold text-white/40 active:text-white"
                >
                  Все раунды
                </button>
              </div>
              <div className="p-3">{history}</div>
            </div>
          )}

          <div className="surface hidden p-4 lg:block">
            <h3 className="mb-2 font-display text-[12px] font-bold uppercase tracking-[0.14em] text-white/45">
              Об игре
            </h3>
            <p className="text-[13px] leading-relaxed text-white/50">
              {game.description}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                ["RTP", `${game.rtp}%`],
                ["Мин. ставка", formatCoins(game.minBet)],
                ["Макс. ставка", formatCoins(game.maxBet)],
                ["Волатильность", game.volatility],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="rounded-lg border border-white/[0.05] bg-white/[0.02] px-2.5 py-2"
                >
                  <p className="text-[10px] uppercase tracking-wider text-white/30">
                    {k}
                  </p>
                  <p className="num text-[12.5px] font-bold text-white/80">
                    {v}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* панель ставки: сразу под игрой на мобильном, справа на десктопе */}
        <aside className="order-2 space-y-2.5 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:space-y-4">
          {side}
        </aside>

      </div>

      <Modal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title="История раундов"
        subtitle={`${game.nameRu} · последние ${gameBets.length}`}
      >
        {gameBets.length === 0 ? (
          <p className="py-8 text-center text-sm text-white/35">
            Пока нет сыгранных раундов
          </p>
        ) : (
          <div className="-mx-2 divide-y divide-white/[0.04]">
            {gameBets.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between px-2 py-2.5 text-[12.5px]"
              >
                <div>
                  <p
                    className={cn(
                      "font-semibold",
                      b.won ? "text-jade-300" : "text-white/60",
                    )}
                  >
                    {formatMultiplier(b.multiplier)} · {formatCoins(b.payout)}
                  </p>
                  <p className="text-[10.5px] text-white/30">
                    Ставка {formatCoins(b.stake)} ·{" "}
                    {formatDate(b.createdAt, { time: true })}
                  </p>
                </div>
                <span
                  className={cn(
                    "num rounded-md px-2 py-1 text-[11px] font-bold",
                    b.payout > b.stake
                      ? "bg-jade-500/15 text-jade-300"
                      : "bg-white/[0.05] text-white/40",
                  )}
                >
                  {b.payout > b.stake
                    ? `+${formatCoins(b.payout - b.stake)}`
                    : `−${formatCoins(b.stake)}`}
                </span>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <Modal
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        title={game.nameRu}
        subtitle="Настройки стола и информация"
      >
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                updateSettings({ soundEnabled: !settings.soundEnabled });
                sfx.click();
              }}
              className="tap flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-3 text-[13px] font-semibold text-white/80"
            >
              <span className="flex items-center gap-2">
                {settings.soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                Звук
              </span>
              <span className={cn("text-[11px]", settings.soundEnabled ? "text-accent" : "text-white/35")}>
                {settings.soundEnabled ? "Вкл" : "Выкл"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                sfx.click();
                toggleFavorite(game.id);
              }}
              className={cn(
                "tap flex items-center justify-between rounded-xl border px-3 py-3 text-[13px] font-semibold",
                isFav
                  ? "border-ruby-400/40 bg-ruby-500/10 text-ruby-300"
                  : "border-white/[0.07] bg-white/[0.03] text-white/80",
              )}
            >
              <span className="flex items-center gap-2">
                <Heart size={16} fill={isFav ? "currentColor" : "none"} /> Избранное
              </span>
              <span className="text-[11px] text-white/35">{isFav ? "Есть" : "Нет"}</span>
            </button>
            <button
              type="button"
              onClick={toggleFs}
              className="tap flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-3 text-[13px] font-semibold text-white/80"
            >
              {fullscreen ? <Minimize2 size={16} /> : <Maximize size={16} />}
              {fullscreen ? "Свернуть" : "Во весь экран"}
            </button>
            <button
              type="button"
              onClick={() => {
                setMoreOpen(false);
                setInfoOpen(true);
              }}
              className="tap flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-3 text-[13px] font-semibold text-white/80"
            >
              <Info size={16} /> Правила
            </button>
          </div>

          <Link
            to="/games"
            className="tap flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-3 text-[13px] font-semibold text-white/70"
          >
            <span className="flex items-center gap-2">
              <Star size={16} className="text-accent" /> Другие игры
            </span>
            <ChevronRight size={16} />
          </Link>

          <div className="rounded-xl border border-white/[0.06] bg-black/25 p-3">
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-white/35">
              Об игре
            </p>
            <p className="text-[12.5px] leading-relaxed text-white/55">{game.description}</p>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {[
                ["RTP", `${game.rtp}%`],
                ["Мин. ставка", formatCoins(game.minBet)],
                ["Макс. ставка", formatCoins(game.maxBet)],
                ["Волатильность", game.volatility],
              ].map(([k, v]) => (
                <div key={k} className="rounded-lg bg-white/[0.03] px-2.5 py-2">
                  <p className="text-[10px] uppercase tracking-wider text-white/30">{k}</p>
                  <p className="num text-[12.5px] font-bold text-white/80">{v}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        open={infoOpen}
        onClose={() => setInfoOpen(false)}
        title="Правила и выплаты"
        subtitle={game.name}
        maxWidth="max-w-xl"
      >
        <div className="space-y-4 text-[13px] leading-relaxed text-white/55">
          {info ?? (
            <>
              <p>{game.description}</p>
              <p>
                Все результаты генерируются криптографически стойким генератором
                случайных чисел (CSPRNG) в вашем браузере. Множители
                соответствуют опубликованным правилам и RTP.
              </p>
            </>
          )}
          <div className="rounded-xl border border-white/[0.07] bg-black/25 p-3">
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-white/35">
              Прозрачность
            </p>
            <ul className="space-y-1 text-[12px] text-white/45">
              <li>
                • Ставка списывается один раз — защита от двойного списания
              </li>
              <li>• Каждый завершённый раунд сохраняется в истории</li>
              <li>• RTP игры: {game.rtp}%</li>
              <li>• Виртуальная валюта, реальные деньги не используются</li>
            </ul>
          </div>
        </div>
      </Modal>
    </div>
  );
}

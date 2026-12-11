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
        fullscreen && "overflow-auto bg-surface p-3",
      )}
    >
      {/* МОБИЛЬНЫЙ ТОП-БАР: назад, название, история, правила, ещё */}
      <div className="mb-2 flex items-center gap-1.5 sm:mb-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="tap grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line-strong bg-overlay text-text-2 active:bg-overlay"
          aria-label="Назад"
        >
          <ArrowLeft size={18} />
        </button>

        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-body font-extrabold leading-tight text-text-1">
            {game.nameRu}
          </h1>
          <p className="num truncate text-caption text-text-3">
            RTP {game.rtp}% · {game.volatility} волатильность
          </p>
        </div>

        <button
          type="button"
          onClick={() => setHistoryOpen(true)}
          className="tap grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line-strong bg-overlay text-text-2 active:bg-overlay"
          aria-label="История раундов"
        >
          <History size={17} />
        </button>
        <button
          type="button"
          onClick={() => setInfoOpen(true)}
          className="tap grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line-strong bg-overlay text-text-2 active:bg-overlay"
          aria-label="Правила и выплаты"
        >
          <Info size={17} />
        </button>
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className="tap grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line-strong bg-overlay text-text-2 active:bg-overlay"
          aria-label="Ещё"
        >
          <MoreHorizontal size={17} />
        </button>
      </div>

      {/* ДЕСКТОПНЫЙ ТОП-БАР (без изменений) */}
      <div className="mb-3 hidden flex-wrap items-center gap-2 sm:mb-4 lg:flex" aria-hidden="true">
        <Link
          to="/games"
          className="flex min-w-0 items-center gap-1.5 text-body-sm text-text-3"
          aria-label="К каталогу игр"
        >
          <ChevronRight size={12} />
          <span className="truncate font-semibold text-text-2">
            {game.nameRu}
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-1.5">
          <span className="chip hidden sm:inline-flex">
            <ShieldCheck size={11} className="text-win" /> RTP {game.rtp}%
          </span>
          <span className="chip hidden md:inline-flex">
            Волатильность: {game.volatility}
          </span>
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="grid h-9 w-9 place-items-center rounded-lg border border-line-strong bg-overlay text-text-2 hover:text-text-1"
            aria-label="История раундов"
            title="История раундов"
          >
            <History size={15} />
          </button>
          <button
            type="button"
            onClick={() => setInfoOpen(true)}
            className="grid h-9 w-9 place-items-center rounded-lg border border-line-strong bg-overlay text-text-2 hover:text-text-1"
            aria-label="Правила и выплаты"
            title="Правила и выплаты"
          >
            <Info size={15} />
          </button>
          <button
            type="button"
            onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
            className="grid h-9 w-9 place-items-center rounded-lg border border-line-strong bg-overlay text-text-2 hover:text-text-1"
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
                ? "border-loss/40 bg-loss/10 text-loss"
                : "border-line-strong bg-overlay text-text-2 hover:text-text-1",
            )}
            aria-label={isFav ? "Убрать из избранного" : "В избранное"}
            title={isFav ? "Убрать из избранного" : "В избранное"}
          >
            <Heart size={15} fill={isFav ? "currentColor" : "none"} />
          </button>
          <button
            type="button"
            onClick={toggleFs}
            className="grid h-9 w-9 place-items-center rounded-lg border border-line-strong bg-overlay text-text-2 hover:text-text-1"
            aria-label="Полный экран"
            title="Полный экран"
          >
            {fullscreen ? <Minimize2 size={15} /> : <Maximize size={15} />}
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 lg:grid lg:grid-cols-[minmax(0,1fr)_352px] lg:gap-4">
        <div className="order-1 lg:col-start-1 lg:row-start-1">
          <div className="relative overflow-hidden rounded-2xl border border-line-strong bg-surface/60">
            <div className="pointer-events-none absolute inset-0 opacity-[0.5]">
              <GameArt
                kind={game.art}
                accent={game.accent}
                seed={11}
                className="h-full w-full"
              />
            </div>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-surface/40 via-surface/10 to-surface/85" />
            <div className="relative p-2 sm:p-5">
              <div className="game-stage rounded-xl">{children}</div>
            </div>
          </div>

        </div>

        {/* история раундов — после контролов на мобильном */}
        <div className="order-3 space-y-3 lg:col-start-1 lg:row-start-2 lg:space-y-4">
          {history && (
            <div className="surface overflow-hidden">
              <div className="flex items-center justify-between border-b border-line-strong px-4 py-2.5">
                <h3 className="flex items-center gap-2 font-display text-body-sm font-bold uppercase tracking-[0.14em] text-text-2">
                  <History size={13} /> Последние результаты
                </h3>
                <button
                  type="button"
                  onClick={() => setHistoryOpen(true)}
                  className="tap -mr-1 rounded-lg px-2 py-2 text-body-sm font-semibold text-text-3 active:text-text-1"
                >
                  Все раунды
                </button>
              </div>
              <div className="p-3">{history}</div>
            </div>
          )}

          <div className="surface hidden p-4 lg:block">
            <h3 className="mb-2 font-display text-body-sm font-bold uppercase tracking-[0.14em] text-text-2">
              Об игре
            </h3>
            <p className="text-body leading-relaxed text-text-2">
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
                  className="rounded-lg border border-line-strong bg-overlay px-2.5 py-2"
                >
                  <p className="text-caption uppercase tracking-wider text-text-3">
                    {k}
                  </p>
                  <p className="num text-body-sm font-bold text-text-1">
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
          <p className="py-8 text-center text-sm text-text-3">
            Пока нет сыгранных раундов
          </p>
        ) : (
          <div className="-mx-2 divide-y divide-white/[0.04]">
            {gameBets.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between px-2 py-2.5 text-body-sm"
              >
                <div>
                  <p
                    className={cn(
                      "font-semibold",
                      b.won ? "text-win" : "text-text-2",
                    )}
                  >
                    {formatMultiplier(b.multiplier)} · {formatCoins(b.payout)}
                  </p>
                  <p className="text-caption text-text-3">
                    Ставка {formatCoins(b.stake)} ·{" "}
                    {formatDate(b.createdAt, { time: true })}
                  </p>
                </div>
                <span
                  className={cn(
                    "num rounded-md px-2 py-1 text-caption font-bold",
                    b.payout > b.stake
                      ? "bg-win/15 text-win"
                      : "bg-overlay text-text-3",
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
              className="tap flex items-center justify-between rounded-xl border border-line-strong bg-overlay px-3 py-3 text-body font-semibold text-text-1"
            >
              <span className="flex items-center gap-2">
                {settings.soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                Звук
              </span>
              <span className={cn("text-caption", settings.soundEnabled ? "text-brand" : "text-text-3")}>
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
                "tap flex items-center justify-between rounded-xl border px-3 py-3 text-body font-semibold",
                isFav
                  ? "border-loss/40 bg-loss/10 text-loss"
                  : "border-line-strong bg-overlay text-text-1",
              )}
            >
              <span className="flex items-center gap-2">
                <Heart size={16} fill={isFav ? "currentColor" : "none"} /> Избранное
              </span>
              <span className="text-caption text-text-3">{isFav ? "Есть" : "Нет"}</span>
            </button>
            <button
              type="button"
              onClick={toggleFs}
              className="tap flex items-center gap-2 rounded-xl border border-line-strong bg-overlay px-3 py-3 text-body font-semibold text-text-1"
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
              className="tap flex items-center gap-2 rounded-xl border border-line-strong bg-overlay px-3 py-3 text-body font-semibold text-text-1"
            >
              <Info size={16} /> Правила
            </button>
          </div>

          <Link
            to="/games"
            className="tap flex items-center justify-between rounded-xl border border-line-strong bg-overlay px-3 py-3 text-body font-semibold text-text-2"
          >
            <span className="flex items-center gap-2">
              <Star size={16} className="text-brand" /> Другие игры
            </span>
            <ChevronRight size={16} />
          </Link>

          <div className="rounded-xl border border-line-strong bg-black/25 p-3">
            <p className="mb-1.5 text-caption font-bold uppercase tracking-wider text-text-3">
              Об игре
            </p>
            <p className="text-body-sm leading-relaxed text-text-2">{game.description}</p>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {[
                ["RTP", `${game.rtp}%`],
                ["Мин. ставка", formatCoins(game.minBet)],
                ["Макс. ставка", formatCoins(game.maxBet)],
                ["Волатильность", game.volatility],
              ].map(([k, v]) => (
                <div key={k} className="rounded-lg bg-overlay px-2.5 py-2">
                  <p className="text-caption uppercase tracking-wider text-text-3">{k}</p>
                  <p className="num text-body-sm font-bold text-text-1">{v}</p>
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
        <div className="space-y-4 text-body leading-relaxed text-text-2">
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
          <div className="rounded-xl border border-line-strong bg-black/25 p-3">
            <p className="mb-1.5 text-caption font-bold uppercase tracking-wider text-text-3">
              Прозрачность
            </p>
            <ul className="space-y-1 text-body-sm text-text-2">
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

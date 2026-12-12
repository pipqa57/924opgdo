import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ChevronRight,
  Heart,
  History,
  Info,
  Maximize,
  Minimize2,
  MoreHorizontal,
  RefreshCw,
  ShieldCheck,
  Star,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { GameMeta } from "@/types";
import { GAMES } from "@/data/games";
import { useStore } from "@/store/store";
import { cn, formatCoins, formatDate, formatMultiplier } from "@/lib/format";
import { randomFloat, randomHex } from "@/lib/rng";
import { sfx } from "@/lib/sound";
import { Modal } from "@/components/ui";
import { GameArt } from "@/components/GameArt";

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
  const [fairOpen, setFairOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [fairSeed, setFairSeed] = useState(() => ({
    hash: randomHex(12),
    roll: randomFloat(),
  }));

  const isFav = favorites.includes(game.id);
  const gameBets = bets.filter((b) => b.gameId === game.id).slice(0, 40);

  const relatedGames = useMemo(
    () =>
      GAMES.filter((g) => g.id !== game.id)
        .sort((a, b) =>
          a.category === game.category && b.category !== game.category ? -1 : 0,
        )
        .slice(0, 5),
    [game.id, game.category],
  );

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
        "mx-auto w-full max-w-[1600px] px-3 pb-10 pt-3 sm:px-6 lg:px-8",
        fullscreen && "overflow-auto bg-[#090A0F] p-4",
      )}
    >
      {/* МОБИЛЬНЫЙ ТОП-БАР */}
      <div className="mb-2.5 flex items-center gap-1.5 sm:mb-4 lg:hidden">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="tap grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/[0.08] bg-[#12151F] text-gold-100 active:bg-white/[0.08]"
          aria-label="Назад"
        >
          <ArrowLeft size={18} />
        </button>

        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-[15px] font-extrabold leading-tight text-gold-100">
            {game.nameRu}{" "}
            <span className="text-[12px] font-semibold text-gold-300/60">
              · {game.name}
            </span>
          </h1>
          <p className="num truncate text-[10.5px] text-white/45">
            RTP {game.rtp}% · {game.volatility} волатильность
          </p>
        </div>

        <button
          type="button"
          onClick={() => setHistoryOpen(true)}
          className="tap grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/[0.08] bg-[#12151F] text-white/70 active:bg-white/[0.08]"
          aria-label="История раундов"
        >
          <History size={17} />
        </button>
        <button
          type="button"
          onClick={() => setInfoOpen(true)}
          className="tap grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/[0.08] bg-[#12151F] text-white/70 active:bg-white/[0.08]"
          aria-label="Правила и выплаты"
        >
          <Info size={17} />
        </button>
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className="tap grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/[0.08] bg-[#12151F] text-white/70 active:bg-white/[0.08]"
          aria-label="Ещё"
        >
          <MoreHorizontal size={17} />
        </button>
      </div>

      {/* ДЕСКТОПНЫЙ ТОП-БАР СТУДИИ */}
      <div className="mb-4 hidden flex-wrap items-center gap-3 border-b border-white/[0.07] pb-3 lg:flex">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="grid h-9 w-9 place-items-center rounded-xl border border-white/[0.08] bg-[#12151F] text-white/65 transition-colors hover:border-gold-400/40 hover:text-gold-100"
          aria-label="Назад"
        >
          <ArrowLeft size={16} />
        </button>
        <Link
          to="/games"
          className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-white/45 transition-colors hover:text-gold-100"
          aria-label="К каталогу игр"
        >
          <span>Игровой зал</span>
          <ChevronRight size={12} />
          <span className="truncate font-display text-[18px] font-extrabold tracking-tight text-white">
            {game.nameRu}
          </span>
          <span className="text-[12.5px] font-semibold text-gold-300/70">
            · {game.name}
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setFairOpen(true)}
            className="flex h-9 items-center gap-1.5 rounded-xl border border-jade-400/25 bg-jade-500/10 px-3 text-[11.5px] font-bold text-jade-300 transition-colors hover:border-jade-400/45"
          >
            <ShieldCheck size={14} /> CSPRNG {game.rtp}%
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="grid h-9 w-9 place-items-center rounded-xl border border-white/[0.08] bg-[#12151F] text-white/60 transition-colors hover:border-gold-400/40 hover:text-gold-100"
              aria-label="История раундов"
              title="История раундов"
            >
              <History size={15} />
            </button>
            <button
              type="button"
              onClick={() => setInfoOpen(true)}
              className="grid h-9 w-9 place-items-center rounded-xl border border-white/[0.08] bg-[#12151F] text-white/60 transition-colors hover:border-gold-400/40 hover:text-gold-100"
              aria-label="Правила и выплаты"
              title="Правила и выплаты"
            >
              <Info size={15} />
            </button>
            <button
              type="button"
              onClick={() =>
                updateSettings({ soundEnabled: !settings.soundEnabled })
              }
              className="grid h-9 w-9 place-items-center rounded-xl border border-white/[0.08] bg-[#12151F] text-white/60 transition-colors hover:border-gold-400/40 hover:text-gold-100"
              aria-label="Звук"
              title="Звук"
            >
              {settings.soundEnabled ? (
                <Volume2 size={15} />
              ) : (
                <VolumeX size={15} />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                sfx.click();
                toggleFavorite(game.id);
              }}
              className={cn(
                "grid h-9 w-9 place-items-center rounded-xl border transition-colors",
                isFav
                  ? "border-ruby-400/50 bg-ruby-500/15 text-ruby-400"
                  : "border-white/[0.08] bg-[#12151F] text-white/60 hover:border-gold-400/40 hover:text-gold-100",
              )}
              aria-label={isFav ? "Убрать из избранного" : "В избранное"}
              title={isFav ? "Убрать из избранного" : "В избранное"}
            >
              <Heart size={15} fill={isFav ? "currentColor" : "none"} />
            </button>
            <button
              type="button"
              onClick={toggleFs}
              className="grid h-9 w-9 place-items-center rounded-xl border border-white/[0.08] bg-[#12151F] text-white/60 transition-colors hover:border-gold-400/40 hover:text-gold-100"
              aria-label="Полный экран"
              title="Полный экран"
            >
              {fullscreen ? <Minimize2 size={15} /> : <Maximize size={15} />}
            </button>
          </div>
        </div>
      </div>

      {/* СТУДИЯ ИГРЫ + ПАНЕЛЬ СТАВКИ */}
      <div className="flex flex-col gap-2.5 lg:grid lg:grid-cols-[minmax(0,1fr)_372px] lg:gap-5">
        <div className="order-1 lg:col-start-1 lg:row-start-1">
          <div className="relative overflow-hidden rounded-2xl border border-white/[0.09] bg-[#0B0D14] shadow-card">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold-400/45 to-transparent" />
            <div className="relative p-2.5 sm:p-4">
              <div className="game-stage rounded-xl">{children}</div>
            </div>
          </div>
        </div>

        {/* История, описание и быстрый переход к другим режимам */}
        <div className="order-3 space-y-4 lg:col-start-1 lg:row-start-2">
          {history && (
            <div className="surface p-4">
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-display text-[11.5px] font-bold uppercase tracking-[0.16em] text-gold-200/80">
                  <History size={13} /> Последние результаты
                </h3>
                <button
                  type="button"
                  onClick={() => setHistoryOpen(true)}
                  className="tap h-9 rounded-lg px-2 text-[11.5px] font-semibold text-gold-300/75 hover:text-gold-100"
                >
                  Все раунды
                </button>
              </div>
              <div>{history}</div>
            </div>
          )}

          <div className="hidden surface p-5 lg:block">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-2xl">
                <h3 className="font-display text-[11.5px] font-bold uppercase tracking-[0.16em] text-gold-300/75">
                  Об игре · {game.name}
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-white/60">
                  {game.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFairOpen(true)}
                className="btn-ghost px-3.5 py-2 text-[12px]"
              >
                <ShieldCheck size={14} className="text-jade-300" /> Проверка
                CSPRNG
              </button>
            </div>
            <div className="mt-4 grid grid-cols-4 divide-x divide-white/[0.07] border-t border-white/[0.07] pt-3">
              {[
                ["RTP", `${game.rtp}%`],
                ["Мин. ставка", formatCoins(game.minBet)],
                ["Макс. ставка", formatCoins(game.maxBet)],
                ["Волатильность", game.volatility],
              ].map(([k, v], i) => (
                <div key={k} className={i > 0 ? "pl-4" : "pr-3"}>
                  <p className="text-[10px] uppercase tracking-[0.14em] text-white/40">
                    {k}
                  </p>
                  <p className="num mt-0.5 text-[13px] font-bold text-gold-100">
                    {v}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* ПОХОЖИЕ ИГРЫ ДЛЯ БЫСТРОГО ПЕРЕКЛЮЧЕНИЯ */}
          <div className="hidden surface p-4 lg:block">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-display text-[11.5px] font-bold uppercase tracking-[0.16em] text-white/55">
                Другие игры зала
              </p>
              <Link
                to="/games"
                className="text-[12px] font-semibold text-gold-300 hover:text-gold-100"
              >
                Все {GAMES.length} игр
              </Link>
            </div>
            <div className="grid grid-cols-5 gap-2.5">
              {relatedGames.map((rg) => (
                <Link
                  key={rg.id}
                  to={`/game/${rg.id}`}
                  onClick={() => sfx.click()}
                  className="group overflow-hidden rounded-xl border border-white/[0.07] bg-[#0C0E14] transition-colors hover:border-gold-400/40"
                >
                  <div className="aspect-[16/10] overflow-hidden">
                    <GameArt
                      kind={rg.art}
                      accent={rg.accent}
                      seed={rg.id.length}
                      className="h-full w-full transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex items-center justify-between px-2.5 py-2">
                    <span className="truncate text-[12px] font-bold text-white/85 group-hover:text-gold-100">
                      {rg.name}
                    </span>
                    <span className="num text-[10.5px] font-bold text-jade-300">
                      {rg.rtp}%
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Правая панель управления ставкой */}
        <aside className="order-2 space-y-3 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:space-y-4">
          {side}
        </aside>
      </div>

      {/* МОДАЛКА ПРОВЕРКИ ЧЕСТНОСТИ */}
      <Modal
        open={fairOpen}
        onClose={() => setFairOpen(false)}
        title="Честность раундов (CSPRNG)"
        subtitle={`${game.nameRu} · математика без сервера`}
      >
        <div className="space-y-4 text-[13px] text-white/65">
          <p className="leading-relaxed">
            Каждый исход вычисляется локально через криптографически стойкий
            генератор <span className="font-mono text-gold-200">crypto.getRandomValues</span>{" "}
            на 53 битах энтропии. Скрытых подкруток нет.
          </p>
          <div className="surface-2 space-y-2 p-3.5">
            <div className="flex items-center justify-between text-[11.5px]">
              <span className="text-white/45">Случайный Seed Hex</span>
              <span className="font-mono font-bold text-gold-200">
                {fairSeed.hash}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11.5px]">
              <span className="text-white/45">53-bit Uniform Float</span>
              <span className="num font-mono font-bold text-jade-300">
                {fairSeed.roll.toFixed(10)}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sfx.click();
              setFairSeed({ hash: randomHex(12), roll: randomFloat() });
            }}
            className="btn-ghost tap w-full py-2.5 text-[12.5px]"
          >
            <RefreshCw size={14} className="text-gold-300" /> Сгенерировать
            новую пробу
          </button>
        </div>
      </Modal>

      <Modal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title="История раундов"
        subtitle={`${game.nameRu} · последние ${gameBets.length}`}
      >
        {gameBets.length === 0 ? (
          <p className="py-8 text-center text-sm text-white/40">
            Пока нет сыгранных раундов
          </p>
        ) : (
          <div className="-mx-2 divide-y divide-white/[0.05]">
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
                  <p className="text-[10.5px] text-white/35">
                    Ставка {formatCoins(b.stake)} ·{" "}
                    {formatDate(b.createdAt, { time: true })}
                  </p>
                </div>
                <span
                  className={cn(
                    "num text-[12px] font-bold",
                    b.payout > b.stake ? "text-jade-300" : "text-white/40",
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
              className="tap flex items-center justify-between rounded-xl border border-gold-400/20 bg-white/[0.03] px-3 py-3 text-[13px] font-semibold text-white/85"
            >
              <span className="flex items-center gap-2">
                {settings.soundEnabled ? (
                  <Volume2 size={16} />
                ) : (
                  <VolumeX size={16} />
                )}
                Звук
              </span>
              <span
                className={cn(
                  "text-[11px]",
                  settings.soundEnabled ? "text-gold-300" : "text-white/35",
                )}
              >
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
                  : "border-gold-400/20 bg-white/[0.03] text-white/85",
              )}
            >
              <span className="flex items-center gap-2">
                <Heart size={16} fill={isFav ? "currentColor" : "none"} />{" "}
                Избранное
              </span>
              <span className="text-[11px] text-white/40">
                {isFav ? "Есть" : "Нет"}
              </span>
            </button>
            <button
              type="button"
              onClick={toggleFs}
              className="tap flex items-center gap-2 rounded-xl border border-gold-400/20 bg-white/[0.03] px-3 py-3 text-[13px] font-semibold text-white/85"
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
              className="tap flex items-center gap-2 rounded-xl border border-gold-400/20 bg-white/[0.03] px-3 py-3 text-[13px] font-semibold text-white/85"
            >
              <Info size={16} /> Правила
            </button>
          </div>

          <Link
            to="/games"
            className="tap flex items-center justify-between rounded-xl border border-gold-400/20 bg-white/[0.03] px-3 py-3 text-[13px] font-semibold text-gold-100"
          >
            <span className="flex items-center gap-2">
              <Star size={16} className="text-gold-300" /> Другие игры
            </span>
            <ChevronRight size={16} />
          </Link>

          <div className="border-t border-gold-400/15 pt-3">
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-gold-300/60">
              Об игре
            </p>
            <p className="text-[12.5px] leading-relaxed text-white/60">
              {game.description}
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {[
                ["RTP", `${game.rtp}%`],
                ["Мин. ставка", formatCoins(game.minBet)],
                ["Макс. ставка", formatCoins(game.maxBet)],
                ["Волатильность", game.volatility],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="border-t border-white/[0.06] pt-2"
                >
                  <p className="text-[10px] uppercase tracking-wider text-white/35">
                    {k}
                  </p>
                  <p className="num text-[12.5px] font-bold text-gold-100">
                    {v}
                  </p>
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
        <div className="space-y-4 text-[13px] leading-relaxed text-white/60">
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
          <div className="border-t border-gold-400/15 pt-3">
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-gold-300/65">
              Прозрачность
            </p>
            <ul className="space-y-1 text-[12px] text-white/50">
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

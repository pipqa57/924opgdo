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
  Sparkles,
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
    document.title = `${game.name} · LUMEN CASINO`;
    return () => {
      document.title = "LUMEN CASINO · Онлайн-казино";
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
        "mx-auto w-full max-w-[1460px] px-4 pb-10 pt-3 sm:px-6 lg:px-8",
        fullscreen && "overflow-auto bg-[#13151F] p-4",
      )}
    >
      {/* Мобильный верхний бар студии */}
      <div className="mb-2.5 flex items-center gap-1.5 rounded-2xl border border-white/10 bg-[#1B1E2B]/95 px-2.5 py-2 sm:mb-4 lg:hidden">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="tap grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#F1F5FF]/12 bg-[#141B2D] text-[#F1F5FF] active:bg-[#192338]"
          aria-label="Назад"
        >
          <ArrowLeft size={17} />
        </button>

        <div className="min-w-0 flex-1 px-1">
          <h1 className="truncate font-display text-[15px] font-bold leading-tight text-[#F1F5FF]">
            {game.nameRu}{" "}
            <span className="font-mono text-[11px] font-medium text-[#F1F5FF]/45">
              · {game.name}
            </span>
          </h1>
          <p className="num truncate font-mono text-[10px] uppercase tracking-[0.12em] text-[#F1F5FF]/50">
            RTP {game.rtp}% · {game.volatility}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setHistoryOpen(true)}
          className="tap grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#F1F5FF]/12 bg-[#141B2D] text-[#F1F5FF]/75 active:bg-[#192338]"
          aria-label="История раундов"
        >
          <History size={16} />
        </button>
        <button
          type="button"
          onClick={() => setInfoOpen(true)}
          className="tap grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#F1F5FF]/12 bg-[#141B2D] text-[#F1F5FF]/75 active:bg-[#192338]"
          aria-label="Правила и выплаты"
        >
          <Info size={16} />
        </button>
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className="tap grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#F1F5FF]/12 bg-[#141B2D] text-[#F1F5FF]/75 active:bg-[#192338]"
          aria-label="Ещё"
        >
          <MoreHorizontal size={16} />
        </button>
      </div>

      {/* Десктопный верхний бар казино */}
      <div className="mb-4 hidden flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-[#1B1E2B]/95 px-4 py-2.5 lg:flex">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="grid h-9 w-9 place-items-center rounded-xl border border-white/12 bg-[#232738] text-[#C5CCE2] transition-colors hover:border-white/30 hover:text-white"
          aria-label="Назад"
        >
          <ArrowLeft size={15} />
        </button>
        <Link
          to="/games"
          className="flex min-w-0 items-center gap-2 text-[12px] text-[#8F96B2] transition-colors hover:text-white"
          aria-label="К каталогу игр"
        >
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#FFA200]">
            Казино
          </span>
          <ChevronRight size={12} className="text-white/30" />
          <span className="truncate font-display text-[19px] font-bold tracking-tight text-white">
            {game.nameRu}
          </span>
          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#F1F5FF]/45">
            · {game.name}
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFairOpen(true)}
            className="flex h-9 items-center gap-1.5 rounded-xl border px-3.5 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] transition-colors"
            style={{
              borderColor: "rgba(var(--accent-rgb), 0.38)",
              backgroundColor: "rgba(var(--accent-rgb), 0.1)",
              color: "var(--accent)",
            }}
          >
            <ShieldCheck size={14} /> CSPRNG {game.rtp}%
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="grid h-9 w-9 place-items-center rounded-xl border border-[#F1F5FF]/12 bg-[#141B2D] text-[#F1F5FF]/70 transition-colors hover:border-[#F1F5FF]/30 hover:text-white"
              aria-label="История раундов"
              title="История раундов"
            >
              <History size={15} />
            </button>
            <button
              type="button"
              onClick={() => setInfoOpen(true)}
              className="grid h-9 w-9 place-items-center rounded-xl border border-[#F1F5FF]/12 bg-[#141B2D] text-[#F1F5FF]/70 transition-colors hover:border-[#F1F5FF]/30 hover:text-white"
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
              className="grid h-9 w-9 place-items-center rounded-xl border border-[#F1F5FF]/12 bg-[#141B2D] text-[#F1F5FF]/70 transition-colors hover:border-[#F1F5FF]/30 hover:text-white"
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
                  : "border-[#F1F5FF]/12 bg-[#141B2D] text-[#F1F5FF]/70 hover:border-[#F1F5FF]/30 hover:text-white",
              )}
              aria-label={isFav ? "Убрать из избранного" : "В избранное"}
              title={isFav ? "Убрать из избранного" : "В избранное"}
            >
              <Heart size={15} fill={isFav ? "currentColor" : "none"} />
            </button>
            <button
              type="button"
              onClick={toggleFs}
              className="grid h-9 w-9 place-items-center rounded-xl border border-[#F1F5FF]/12 bg-[#141B2D] text-[#F1F5FF]/70 transition-colors hover:border-[#F1F5FF]/30 hover:text-white"
              aria-label="Полный экран"
              title="Полный экран"
            >
              {fullscreen ? <Minimize2 size={15} /> : <Maximize size={15} />}
            </button>
          </div>
        </div>
      </div>

      {/* Сетка стола казино: сцена + панель ставок */}
      <div className="flex flex-col gap-2.5 lg:grid lg:grid-cols-[minmax(0,1fr)_368px] lg:gap-5">
        <div className="order-1 lg:col-start-1 lg:row-start-1">
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#151824] shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-32 opacity-35"
              style={{
                background: `radial-gradient(65% 100% at 50% 0%, ${game.accent}44, transparent 70%)`,
              }}
            />
            <div
              className="pointer-events-none h-[2px] w-full"
              style={{
                background: `linear-gradient(90deg, transparent, ${game.accent}, rgba(255,162,0,0.85), transparent)`,
              }}
            />
            <div className="relative p-3 sm:p-5">
              <div className="game-stage">{children}</div>
            </div>
          </div>
        </div>

        {/* История, паспорт игры и быстрый переход на другие режимы */}
        <div className="order-3 space-y-4 lg:col-start-1 lg:row-start-2">
          {history && (
            <div className="surface p-4">
              <div className="mb-3 flex items-center justify-between border-b border-[#F1F5FF]/10 pb-2.5">
                <h3 className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F1F5FF]/70">
                  <History size={13} style={{ color: "var(--accent)" }} />{" "}
                  Последние результаты
                </h3>
                <button
                  type="button"
                  onClick={() => setHistoryOpen(true)}
                  className="tap h-9 rounded-lg px-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#F1F5FF]/60 hover:bg-[#141B2D] hover:text-white"
                >
                  Все раунды
                </button>
              </div>
              <div>{history}</div>
            </div>
          )}

          <div className="surface hidden p-5 lg:block">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-2xl">
                <h3 className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#FF6B2B]">
                  <Sparkles size={12} /> Об игре · {game.name}
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#F1F5FF]/75">
                  {game.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFairOpen(true)}
                className="btn-ghost h-9 px-3.5 text-[12px]"
              >
                <ShieldCheck size={14} style={{ color: "var(--accent)" }} />{" "}
                Проверка CSPRNG
              </button>
            </div>
            <div className="mt-4 grid grid-cols-4 divide-x divide-[#F1F5FF]/10 border-t border-[#F1F5FF]/10 pt-3">
              {[
                ["RTP", `${game.rtp}%`],
                ["Мин. ставка", formatCoins(game.minBet)],
                ["Макс. ставка", formatCoins(game.maxBet)],
                ["Волатильность", game.volatility],
              ].map(([k, v], i) => (
                <div key={k} className={i > 0 ? "pl-4" : "pr-3"}>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#F1F5FF]/45">
                    {k}
                  </p>
                  <p className="num mt-0.5 text-[13.5px] font-semibold text-[#F1F5FF]">
                    {v}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="surface hidden p-4 lg:block">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F1F5FF]/60">
                Другие игры зала
              </p>
              <Link
                to="/games"
                className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#F1F5FF]/65 hover:text-white"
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
                  className="group overflow-hidden rounded-xl border border-[#F1F5FF]/10 bg-[#090D18] transition-all hover:-translate-y-0.5 hover:border-[#F1F5FF]/30"
                >
                  <div className="aspect-[16/10] overflow-hidden">
                    <GameArt
                      kind={rg.art}
                      accent={rg.accent}
                      seed={rg.id.length}
                      className="h-full w-full transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex items-center justify-between border-t border-[#F1F5FF]/10 px-2.5 py-2">
                    <span className="truncate text-[12px] font-semibold text-[#F1F5FF]/90">
                      {rg.name}
                    </span>
                    <span
                      className="num font-mono text-[10.5px] font-semibold"
                      style={{ color: "var(--accent)" }}
                    >
                      {rg.rtp}%
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Панель управления ставкой */}
        <aside className="order-2 space-y-3 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:space-y-4">
          {side}
        </aside>
      </div>

      {/* Модалка CSPRNG */}
      <Modal
        open={fairOpen}
        onClose={() => setFairOpen(false)}
        title="Честность раундов (CSPRNG)"
        subtitle={`${game.nameRu} · математика без сервера`}
      >
        <div className="space-y-4 text-[13px] text-[#F1F5FF]/75">
          <p className="leading-relaxed">
            Каждый исход вычисляется локально через криптографически стойкий
            генератор{" "}
            <span
              className="font-mono font-semibold"
              style={{ color: "var(--accent)" }}
            >
              crypto.getRandomValues
            </span>{" "}
            на 53 битах энтропии. Скрытых подкруток нет.
          </p>
          <div className="surface-2 space-y-2 p-3.5">
            <div className="flex items-center justify-between text-[11.5px]">
              <span className="text-[#F1F5FF]/55">Случайный Seed Hex</span>
              <span className="font-mono font-semibold text-[#F1F5FF]">
                {fairSeed.hash}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11.5px]">
              <span className="text-[#F1F5FF]/55">53-bit Uniform Float</span>
              <span
                className="num font-mono font-semibold"
                style={{ color: "var(--accent)" }}
              >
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
            <RefreshCw size={14} style={{ color: "var(--accent)" }} />{" "}
            Сгенерировать новую пробу
          </button>
        </div>
      </Modal>

      {/* Модалка истории раундов */}
      <Modal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title="История раундов"
        subtitle={`${game.nameRu} · последние ${gameBets.length}`}
      >
        {gameBets.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#F1F5FF]/45">
            Пока нет сыгранных раундов
          </p>
        ) : (
          <div className="-mx-2 divide-y divide-[#F1F5FF]/10">
            {gameBets.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between px-2 py-2.5 text-[12.5px]"
              >
                <div>
                  <p
                    className={cn(
                      "font-semibold",
                      b.won ? "text-[#10E88A]" : "text-[#F1F5FF]/70",
                    )}
                  >
                    {formatMultiplier(b.multiplier)} · {formatCoins(b.payout)}
                  </p>
                  <p className="font-mono text-[10.5px] text-[#F1F5FF]/45">
                    Ставка {formatCoins(b.stake)} ·{" "}
                    {formatDate(b.createdAt, { time: true })}
                  </p>
                </div>
                <span
                  className={cn(
                    "num font-mono text-[12px] font-semibold",
                    b.payout > b.stake
                      ? "text-[#10E88A]"
                      : "text-[#F1F5FF]/45",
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

      {/* Модалка "Ещё" для мобильного */}
      <Modal
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        title={game.nameRu}
        subtitle="Настройки стола и информация"
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                updateSettings({ soundEnabled: !settings.soundEnabled });
                sfx.click();
              }}
              className="tap flex items-center justify-between rounded-xl border border-[#F1F5FF]/12 bg-[#141B2D] px-3 py-3 text-[13px] font-semibold text-[#F1F5FF]"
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
                  "font-mono text-[11px] uppercase",
                  settings.soundEnabled ? "" : "text-[#F1F5FF]/40",
                )}
                style={settings.soundEnabled ? { color: "var(--accent)" } : {}}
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
                  ? "border-ruby-400/50 bg-ruby-500/15 text-ruby-400"
                  : "border-[#F1F5FF]/12 bg-[#141B2D] text-[#F1F5FF]",
              )}
            >
              <span className="flex items-center gap-2">
                <Heart size={16} fill={isFav ? "currentColor" : "none"} />{" "}
                Избранное
              </span>
              <span className="font-mono text-[11px] text-[#F1F5FF]/50">
                {isFav ? "Есть" : "Нет"}
              </span>
            </button>
            <button
              type="button"
              onClick={toggleFs}
              className="tap flex items-center gap-2 rounded-xl border border-[#F1F5FF]/12 bg-[#141B2D] px-3 py-3 text-[13px] font-semibold text-[#F1F5FF]"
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
              className="tap flex items-center gap-2 rounded-xl border border-[#F1F5FF]/12 bg-[#141B2D] px-3 py-3 text-[13px] font-semibold text-[#F1F5FF]"
            >
              <Info size={16} /> Правила
            </button>
          </div>

          <Link
            to="/games"
            className="tap flex items-center justify-between rounded-xl border border-[#F1F5FF]/12 bg-[#141B2D] px-3 py-3 text-[13px] font-semibold text-[#F1F5FF]"
          >
            <span className="flex items-center gap-2">
              <Star size={16} style={{ color: "var(--accent)" }} /> Другие игры
            </span>
            <ChevronRight size={16} className="text-[#F1F5FF]/50" />
          </Link>

          <div className="border-t border-[#F1F5FF]/10 pt-3">
            <p className="mb-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#F1F5FF]/55">
              Об игре
            </p>
            <p className="text-[12.5px] leading-relaxed text-[#F1F5FF]/70">
              {game.description}
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {[
                ["RTP", `${game.rtp}%`],
                ["Мин. ставка", formatCoins(game.minBet)],
                ["Макс. ставка", formatCoins(game.maxBet)],
                ["Волатильность", game.volatility],
              ].map(([k, v]) => (
                <div key={k} className="border-t border-[#F1F5FF]/10 pt-2">
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#F1F5FF]/45">
                    {k}
                  </p>
                  <p className="num text-[12.5px] font-semibold text-[#F1F5FF]">
                    {v}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Modal>

      {/* Модалка правил */}
      <Modal
        open={infoOpen}
        onClose={() => setInfoOpen(false)}
        title="Правила и выплаты"
        subtitle={game.name}
        maxWidth="max-w-xl"
      >
        <div className="space-y-4 text-[13px] leading-relaxed text-[#F1F5FF]/75">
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
          <div className="border-t border-[#F1F5FF]/10 pt-3">
            <p className="mb-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#F1F5FF]/60">
              Прозрачность
            </p>
            <ul className="space-y-1 text-[12px] text-[#F1F5FF]/60">
              <li>
                — Ставка списывается один раз — защита от двойного списания
              </li>
              <li>— Каждый завершённый раунд сохраняется в истории</li>
              <li>— RTP игры: {game.rtp}%</li>
              <li>— Виртуальная валюта, реальные деньги не используются</li>
            </ul>
          </div>
        </div>
      </Modal>
    </div>
  );
}

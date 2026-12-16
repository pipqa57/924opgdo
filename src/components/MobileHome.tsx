import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronRight,
  Coins,
  Crown,
  Dices,
  Eye,
  EyeOff,
  Flame,
  Gift,
  Heart,
  History,
  Play,
  RefreshCw,
  ShieldCheck,
  Shirt,
  Sparkles,
  Trophy,
  Wallet,
} from "lucide-react";
import { GAMES, GAMES_BY_ID } from "@/data/games";
import { GameCard } from "@/components/GameCard";
import { GameArt } from "@/components/GameArt";
import {
  DailyQuestsPreviewCard,
  HallJackpotBar,
  LuckyGamePicker,
} from "@/components/ArenaFeatures";
import {
  FeaturedSlotsShowcase,
  HeroPromoCarousel,
} from "@/components/SlotsShowcaseBanner";
import { foxCashbackFromEquipped, MAX_FOX_CASHBACK_PCT } from "@/data/foxWardrobe";
import { AnimatedCoins } from "@/components/ui";
import { useStore } from "@/store/store";
import { cn, formatCoins, formatMultiplier, timeAgo } from "@/lib/format";
import { sfx } from "@/lib/sound";
import {
  ACHIEVEMENTS,
  levelFromXp,
  vipTierForLevel,
} from "@/data/achievements";
import { crashPoint, limboPoint, randomHex, randomInt } from "@/lib/rng";

type MobileLobbyTab = "all" | "originals" | "table" | "slots" | "favorites";

export function MobileHome() {
  const balance = useStore((s) => s.balance);
  const hideBalance = useStore((s) => s.settings.hideBalance);
  const updateSettings = useStore((s) => s.updateSettings);
  const stats = useStore((s) => s.stats);
  const xp = useStore((s) => s.xp);
  const favorites = useStore((s) => s.favorites);
  const bets = useStore((s) => s.bets);
  const daily = useStore((s) => s.daily);
  const canClaim = useStore((s) => s.canClaimDaily());
  const claimDaily = useStore((s) => s.claimDaily);
  const dailyReward = useStore((s) => s.dailyReward());
  const claimableRakeback = useStore((s) => s.claimableRakeback());
  const claimRakeback = useStore((s) => s.claimRakeback);
  const achievements = useStore((s) => s.achievements);
  const foxEquipped = useStore((s) => s.foxWardrobe?.equipped);
  const foxCashbackPct = useMemo(
    () => foxCashbackFromEquipped(foxEquipped),
    [foxEquipped],
  );

  const [lobbyTab, setLobbyTab] = useState<MobileLobbyTab>("all");
  const [sample, setSample] = useState(() => ({
    seed: randomHex(4),
    crash: crashPoint(0.03),
    limbo: limboPoint(0.01),
    roulette: randomInt(37),
  }));

  const level = useMemo(() => levelFromXp(xp), [xp]);
  const tier = useMemo(() => vipTierForLevel(level.level), [level.level]);
  const spotlightGame = GAMES_BY_ID["dog-house"] ?? GAMES_BY_ID.rocket ?? GAMES[0];

  const filteredGames = useMemo(() => {
    const base = [...GAMES].sort((a, b) => {
      const sa =
        (stats.perGame[a.id]?.plays ?? 0) +
        (a.badge === "Хит" ? 40 : a.badge === "Топ" ? 25 : 0);
      const sb =
        (stats.perGame[b.id]?.plays ?? 0) +
        (b.badge === "Хит" ? 40 : b.badge === "Топ" ? 25 : 0);
      return sb - sa;
    });

    if (lobbyTab === "originals") {
      return base.filter((g) => g.category === "originals");
    }
    if (lobbyTab === "table") {
      return base.filter((g) => g.category === "table");
    }
    if (lobbyTab === "slots") {
      return base.filter((g) => g.category === "slots");
    }
    if (lobbyTab === "favorites") {
      return base.filter((g) => favorites.includes(g.id));
    }
    return base;
  }, [lobbyTab, favorites, stats.perGame]);

  const lastBets = bets.slice(0, 4);

  const tabs: { id: MobileLobbyTab; label: string; count: number }[] = [
    { id: "all", label: "Все", count: GAMES.length },
    {
      id: "originals",
      label: "Originals",
      count: GAMES.filter((g) => g.category === "originals").length,
    },
    {
      id: "table",
      label: "Столы",
      count: GAMES.filter((g) => g.category === "table").length,
    },
    {
      id: "slots",
      label: "Слоты",
      count: GAMES.filter((g) => g.category === "slots").length,
    },
    { id: "favorites", label: "Избранное", count: favorites.length },
  ];

  return (
    <div className="space-y-3 px-3 pb-5 pt-3">
      {/* 0. ПРОМО-БАННЕР И ВИТРИНА «СЛОТЫ» КАК НА СКРИНШОТЕ 1 */}
      <HeroPromoCarousel compact />
      <FeaturedSlotsShowcase compact />

      {/* 1. КАССА, БАЛАНС И ВИП-СТАТУС КАЗИНО */}
      <section className="surface-gold p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#FFA200]">
              <Crown size={11} /> {tier.name} · Касса LUMEN
            </p>
            <p className="num mt-1.5 flex items-center gap-1.5 font-mono text-[26px] font-extrabold leading-none tracking-tight text-white">
              <span className="truncate">
                {hideBalance ? "••••••" : <AnimatedCoins value={balance} />}
              </span>
              <span className="shrink-0 text-[13px] font-bold text-[#FFA200]">
                L
              </span>
            </p>
            <button
              type="button"
              onClick={() => updateSettings({ hideBalance: !hideBalance })}
              className="tap -ml-1 mt-1.5 flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#8F96B2]"
              aria-label={hideBalance ? "Показать баланс" : "Скрыть баланс"}
            >
              {hideBalance ? <EyeOff size={12} /> : <Eye size={12} />}
              {hideBalance ? "Показать" : "Скрыть"}
            </button>
          </div>

          <Link
            to="/wallet"
            onClick={() => sfx.click()}
            className="btn-ghost tap shrink-0 border-[#FFA200]/35 px-3.5 text-[12.5px]"
          >
            <Wallet size={15} className="text-[#FFA200]" />
            Кошелёк
          </Link>
        </div>

        <div className="mt-2.5 flex items-center gap-2.5 border-t border-white/[0.08] pt-2.5">
          <Trophy size={14} className="shrink-0 text-[#FFA200]" />
          <span className="font-mono text-[12px] font-bold text-white">
            Ур. {level.level}
          </span>
          <span className="num font-mono text-[11px] text-[#8F96B2]">
            {Math.round(level.progress * 100)}% XP
          </span>
          {claimableRakeback >= 1 ? (
            <button
              type="button"
              onClick={() => {
                const r = claimRakeback();
                if (r.ok) sfx.jackpot();
              }}
              className="tap ml-auto flex items-center gap-1 rounded-xl border border-[#FFA200]/50 bg-[#FFA200]/15 px-2.5 py-1 font-mono text-[11px] font-bold text-[#FFA200]"
            >
              <Coins size={11} /> +{formatCoins(claimableRakeback)}
            </button>
          ) : (
            <Link
              to="/bonuses"
              className="ml-auto flex items-center gap-0.5 text-[12px] font-bold text-[#FFA200]"
            >
              VIP клуб <ChevronRight size={13} />
            </Link>
          )}
        </div>
      </section>

      {/* 2. БОНУС ДНЯ */}
      <button
        type="button"
        disabled={!canClaim}
        onClick={() => {
          const r = claimDaily();
          if (r.ok) sfx.jackpot();
        }}
        className={cn(
          "tap flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition-colors",
          canClaim
            ? "border-[#FFA200]/50 bg-gradient-to-r from-[#282019] to-[#1B1E2B]"
            : "border-white/10 bg-[#1B1E2B]",
        )}
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#FFA200]/35 bg-[#FFA200]/14">
          <Gift size={18} className="text-[#FFA200]" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-[13.5px] font-bold text-white">
            {canClaim ? "Ежедневный бонус" : "Бонус получен"}
          </span>
          <span className="block truncate font-mono text-[11px] text-[#8F96B2]">
            {canClaim
              ? `${formatCoins(dailyReward)} L · серия ${daily.streak + 1} дн.`
              : `Серия ${daily.streak} дн. · завтра`}
          </span>
        </span>
        <span
          className={cn(
            "shrink-0 rounded-xl px-3 py-2 text-[12px] font-extrabold",
            canClaim
              ? "bg-[#FFA200] text-[#140D02]"
              : "bg-white/[0.06] text-[#8F96B2]",
          )}
        >
          {canClaim ? "Забрать" : "Завтра"}
        </span>
      </button>

      {/* 3. БЫСТРЫЕ ПЕРЕХОДЫ */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { to: "/games", label: "Все игры", icon: Sparkles },
          { to: "/wallet", label: "Кошелёк", icon: Wallet },
          { to: "/history", label: "История", icon: History },
        ].map((a) => (
          <Link
            key={a.to}
            to={a.to}
            className="tap flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-white/10 bg-[#1B1E2B] py-2.5 text-[11.5px] font-bold text-white"
          >
            <a.icon size={16} className="text-[#FFA200]" />
            {a.label}
          </Link>
        ))}
      </div>

      {/* 3.5 МАГАЗИН ЛИСЫ И ТУРНИР + ПРОМО КАССЫ */}
      <div className="grid grid-cols-2 gap-2">
        <Link
          to="/fox-shop"
          onClick={() => sfx.click()}
          className="tap flex items-center gap-2.5 rounded-2xl border border-[#FFA200]/35 bg-[#1B1E2B] px-3 py-3"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#FFA200]/16 text-[#FFA200]">
            <Shirt size={17} />
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-[12.5px] font-bold text-white">
              Магазин лисы
            </p>
            <p className="num truncate font-mono text-[10.5px] font-bold text-[#10D981]">
              {foxCashbackPct > 0 ? `Кешбек +${foxCashbackPct}%` : `До +${MAX_FOX_CASHBACK_PCT}%`}
            </p>
          </div>
        </Link>

        <Link
          to="/tournaments"
          onClick={() => sfx.click()}
          className="tap flex items-center gap-2.5 rounded-2xl border border-white/10 bg-[#1B1E2B] px-3 py-3"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#10D981]/14 text-[#10D981]">
            <Trophy size={17} />
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-[12.5px] font-bold text-white">
              Турнир 15M L
            </p>
            <p className="truncate font-mono text-[10.5px] text-[#8F96B2]">
              Гонка лидеров
            </p>
          </div>
        </Link>
      </div>

      <HallJackpotBar compact />

      <Link
        to="/wallet"
        onClick={() => sfx.click()}
        className="tap relative flex w-full items-center justify-between overflow-hidden rounded-2xl border border-[#FFA200]/35 bg-gradient-to-br from-[#1B1D29] via-[#281F18] to-[#522806] p-4 text-left shadow-[0_12px_28px_-14px_rgba(255,140,0,0.5)]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-5 -right-3 grid h-24 w-24 rotate-12 place-items-center rounded-full border-[4px] border-[#FFB830]/55 bg-[#FFA200]/20"
        >
          <span className="font-display text-3xl font-black text-[#FFD675]/80">
            L
          </span>
        </div>
        <div className="relative z-10 max-w-[82%]">
          <p className="font-mono text-[9.5px] font-extrabold uppercase tracking-[0.16em] text-[#FFC65C]">
            LUMEN CASINO · КАССА
          </p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-display text-[28px] font-black leading-none text-[#FFA200]">
              +{5 + MAX_FOX_CASHBACK_PCT}%
            </span>
            <span className="font-display text-[13.5px] font-extrabold uppercase leading-tight text-white">
              крипто + наряд лисы
            </span>
          </div>
          <span className="mt-2 inline-block rounded-md bg-[#13151F]/80 px-2 py-0.5 text-[10.5px] font-medium text-[#D6DDF0]">
            +5% за крипто и до +{MAX_FOX_CASHBACK_PCT}% от магазина лисы
          </span>
        </div>
      </Link>

      {/* 4. КОЛЕСО ФОРТУНЫ КАЗИНО */}
      <LuckyGamePicker compact />

      {/* 5. ИГРА ВЕЧЕРА */}
      <Link
        to={`/game/${spotlightGame.id}`}
        onClick={() => sfx.click()}
        className="tap relative block overflow-hidden rounded-2xl border border-white/12 bg-[#1B1E2B] shadow-card"
      >
        <div className="relative aspect-[16/8] overflow-hidden">
          <GameArt
            kind={spotlightGame.art}
            accent={spotlightGame.accent}
            seed={11}
            className="h-full w-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#13151F] via-[#13151F]/50 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-3.5">
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#FFA200]">
                Игра вечера · RTP {spotlightGame.rtp}%
              </p>
              <p className="mt-0.5 truncate font-display text-[19px] font-extrabold text-white">
                {spotlightGame.name}
              </p>
            </div>
            <span className="btn-primary shrink-0 px-3.5 py-2 text-[12px]">
              <Play size={13} fill="currentColor" /> Старт
            </span>
          </div>
        </div>
      </Link>

      {/* 6. ИГРОВОЙ ЗАЛ */}
      <section className="pt-2">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
          <h2 className="flex items-center gap-1.5 font-display text-[16px] font-extrabold text-white">
            <Dices size={16} className="text-[#FFA200]" />
            Игровой зал
          </h2>
          <Link
            to="/games"
            className="flex items-center gap-0.5 font-mono text-[11.5px] font-bold text-[#FFA200]"
          >
            Каталог <ChevronRight size={14} />
          </Link>
        </div>

        <div
          role="tablist"
          aria-label="Категории игр"
          className="scrollbar-none mt-2.5 flex gap-1.5 overflow-x-auto pb-1"
        >
          {tabs.map((t) => {
            const active = lobbyTab === t.id;
            return (
              <button
                key={t.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  sfx.click();
                  setLobbyTab(t.id);
                }}
                className={cn(
                  "tap inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-[12px] font-bold transition-colors",
                  active
                    ? "border-[#FFA200] bg-[#FFA200] text-[#140D02]"
                    : "border-white/10 bg-[#1B1E2B] text-[#8F96B2]",
                )}
              >
                {t.id === "favorites" && (
                  <Heart
                    size={12}
                    className={active ? "text-[#140D02]" : "text-[#8F96B2]"}
                  />
                )}
                <span>{t.label}</span>
                <span className="num font-mono text-[10.5px] opacity-80">
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>

        {filteredGames.length === 0 ? (
          <div className="surface mt-2.5 px-4 py-7 text-center">
            <p className="font-display text-[14px] font-bold text-white">
              В избранном пока нет игр
            </p>
            <p className="mt-1 text-[11.5px] text-[#8F96B2]">
              Нажмите на сердце на карточке любого режима.
            </p>
            <button
              type="button"
              onClick={() => setLobbyTab("all")}
              className="btn-ghost tap mt-3 px-4 py-2 text-[12px]"
            >
              Показать все {GAMES.length}
            </button>
          </div>
        ) : (
          <div className="mt-2.5 grid grid-cols-2 gap-2.5">
            {filteredGames.map((g) => (
              <GameCard key={g.id} game={g} size="sm" />
            ))}
          </div>
        )}
      </section>

      {/* 7. ЗАДАНИЯ И БОНУСЫ */}
      <DailyQuestsPreviewCard />

      {/* 8. ГЕНЕРАТОР ЧЕСТНОСТИ CSPRNG */}
      <section className="surface-gold p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#FFA200]">
              <ShieldCheck size={12} /> Честный CSPRNG
            </p>
            <p className="mt-0.5 font-display text-[14px] font-bold text-white">
              Тест энтропии браузера
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              sfx.click();
              setSample({
                seed: randomHex(4),
                crash: crashPoint(0.03),
                limbo: limboPoint(0.01),
                roulette: randomInt(37),
              });
            }}
            className="btn-ghost tap shrink-0 px-3 py-2 text-[11.5px]"
          >
            <RefreshCw size={12} className="text-[#FFA200]" /> Бросок
          </button>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="surface-2 px-3 py-2">
            <p className="font-mono text-[10px] text-[#8F96B2]">
              Seed · Roulette
            </p>
            <p className="num mt-0.5 truncate font-mono text-[12px] font-bold text-white">
              {sample.seed} · № {sample.roulette}
            </p>
          </div>
          <div className="surface-2 px-3 py-2">
            <p className="font-mono text-[10px] text-[#8F96B2]">
              Rocket · Limbo
            </p>
            <p className="num mt-0.5 font-mono text-[12px] font-extrabold text-[#FFA200]">
              {formatMultiplier(sample.crash)} ·{" "}
              {formatMultiplier(sample.limbo)}
            </p>
          </div>
        </div>
      </section>

      {/* 9. ПОСЛЕДНИЕ РАУНДЫ */}
      {lastBets.length > 0 && (
        <section>
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-1.5">
            <h2 className="flex items-center gap-1.5 font-display text-[14px] font-bold text-white">
              <History size={14} className="text-[#FFA200]" />
              Последние раунды
            </h2>
            <Link
              to="/history"
              className="flex items-center gap-0.5 font-mono text-[11.5px] font-bold text-[#FFA200]"
            >
              Все <ChevronRight size={14} />
            </Link>
          </div>
          <div className="surface mt-2 divide-y divide-white/[0.06]">
            {lastBets.map((b) => {
              const game = GAMES_BY_ID[b.gameId];
              return (
                <Link
                  key={b.id}
                  to={`/game/${b.gameId}`}
                  className="flex min-h-[52px] items-center gap-3 px-3"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/12 bg-[#232738] font-mono text-[12px] font-bold text-[#FFA200]">
                    {game ? game.name.slice(0, 1) : "•"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-bold text-white">
                      {game?.nameRu ?? b.gameId}
                    </span>
                    <span className="block font-mono text-[10.5px] text-[#8F96B2]">
                      {timeAgo(b.createdAt)}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "num shrink-0 font-mono text-[12.5px] font-bold",
                      b.payout > b.stake
                        ? "text-[#10D981]"
                        : "text-[#8F96B2]/75",
                    )}
                  >
                    {b.payout > b.stake
                      ? `+${formatCoins(b.payout - b.stake)}`
                      : `−${formatCoins(b.stake)}`}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* 10. ДОСТИЖЕНИЯ И СТАТИСТИКА */}
      <div className="grid grid-cols-2 gap-2.5">
        <Link
          to="/achievements"
          className="surface tap flex items-center gap-2.5 px-3 py-3"
        >
          <Trophy size={16} className="shrink-0 text-[#FFA200]" />
          <div className="min-w-0">
            <p className="truncate font-display text-[12.5px] font-bold text-white">
              Награды
            </p>
            <p className="num truncate font-mono text-[10.5px] text-[#8F96B2]">
              {Object.keys(achievements).length} / {ACHIEVEMENTS.length}
            </p>
          </div>
        </Link>

        <Link
          to="/stats"
          className="surface tap flex items-center gap-2.5 px-3 py-3"
        >
          <Flame size={16} className="shrink-0 text-[#FFA200]" />
          <div className="min-w-0">
            <p className="truncate font-display text-[12.5px] font-bold text-white">
              Статистика
            </p>
            <p className="num truncate font-mono text-[10.5px] text-[#8F96B2]">
              {formatCoins(stats.gamesPlayed, { compact: true })} игр ·{" "}
              {formatMultiplier(stats.biggestMultiplier)}
            </p>
          </div>
        </Link>
      </div>

      <p className="px-1 pt-2 text-center font-mono text-[10px] leading-relaxed text-[#8F96B2]/70">
        Виртуальное казино без реальных денег · вывод отсутствует · 18+
      </p>
    </div>
  );
}

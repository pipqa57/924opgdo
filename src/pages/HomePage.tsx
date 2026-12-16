import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Coins,
  Crown,
  Flame,
  Gift,
  Heart,
  History,
  Play,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import { CASINO_ART } from "@/assets";
import { GAMES, GAMES_BY_ID } from "@/data/games";
import { GameCard, GameRow } from "@/components/GameCard";
import { MobileHome } from "@/components/MobileHome";
import { GameArt } from "@/components/GameArt";
import {
  ArenaLiveTicker,
  DailyQuestsPreviewCard,
  HallJackpotBar,
  LuckyGamePicker,
} from "@/components/ArenaFeatures";
import {
  FeaturedSlotsShowcase,
  HeroPromoCarousel,
} from "@/components/SlotsShowcaseBanner";
import { MAX_FOX_CASHBACK_PCT } from "@/data/foxWardrobe";
import { AnimatedCoins } from "@/components/ui";
import { useStore } from "@/store/store";
import { cn, formatCoins, formatMultiplier, timeAgo } from "@/lib/format";
import {
  crashPoint,
  limboPoint,
  pick,
  randomFloat,
  randomHex,
  randomInt,
} from "@/lib/rng";
import {
  ACHIEVEMENTS,
  levelFromXp,
  vipTierForLevel,
} from "@/data/achievements";
import { sfx } from "@/lib/sound";

const PLAYERS = [
  "Volkov",
  "Astra",
  "Orlov",
  "Kryptos",
  "Maxim_V",
  "Virtuoso",
  "SilverFox",
  "Nika",
  "ZeroCool",
  "Aurum",
  "Sokol",
  "Jade",
];

const PROMO_SLIDES = [
  {
    id: "main",
    badge: `LUMEN CASINO · ${GAMES.length} ИГР · LIVE`,
    headlinePrefix: "Играйте в казино",
    headlineAccent: "LUMEN",
    sub: "Онлайн-казино нового поколения на виртуальные монеты: краш Ракета, физический Плинко, 6 слотов, рулетка и столы CSPRNG.",
    art: CASINO_ART.heroStage,
    ctaLabel: "Открыть зал игр",
    ctaHref: "#lobby",
    highlight: "+100% БОНУС",
  },
  {
    id: "cashbox",
    badge: "АКЦИЯ КАССЫ · КЕШБЕК ЛИСЫ",
    headlinePrefix: `До +${5 + MAX_FOX_CASHBACK_PCT}%`,
    headlineAccent: "В КАССЕ",
    sub: `Крипто-симулятор даёт +5%, а наряды 3D-лисы добавляют до +${MAX_FOX_CASHBACK_PCT}% бонусом на баланс.`,
    art: CASINO_ART.slotsBanner,
    ctaLabel: "Перейти в кошелёк",
    ctaTo: "/wallet",
    highlight: "БЕЗ ВЕЙДЖЕРА",
  },
  {
    id: "vip",
    badge: "VIP КЛУБ · КЭШБЭК И СУНДУК",
    headlinePrefix: "До 10% рейкбек",
    headlineAccent: "КАЖДЫЙ ДЕНЬ",
    sub: "Повышайте VIP-лигу за каждый спин, забирайте ежедневную серию наград и открывайте Сундук Лисы на удачу.",
    art: CASINO_ART.vipTrophyVault,
    ctaLabel: "К бонусам дня",
    ctaTo: "/bonuses",
    highlight: "VIP СТАТУС",
  },
];

type LobbyTab = "all" | "originals" | "table" | "slots" | "favorites" | "recent";
type LobbySort = "popular" | "rtp" | "max";
type FeedTab = "all" | "high" | "mine";

interface LiveWin {
  id: number;
  player: string;
  initials: string;
  gameId: string;
  stake: number;
  multiplier: number;
  payout: number;
  secondsAgo: number;
}

interface RngSample {
  seed: string;
  crash: number;
  limbo: number;
  roulette: number;
  float: number;
}

function makeWin(id: number): LiveWin {
  const game = pick(GAMES);
  const player = pick(PLAYERS);
  const multiplier =
    randomFloat() < 0.74
      ? Number((randomFloat() * 3.4 + 1.15).toFixed(2))
      : Number((randomFloat() * 48 + 5.2).toFixed(2));
  const stake = pick([100, 250, 500, 1000, 2500, 5000]);
  return {
    id,
    player,
    initials: player.slice(0, 2).toUpperCase(),
    gameId: game.id,
    stake,
    multiplier,
    payout: Math.round(stake * multiplier),
    secondsAgo: randomInt(55) + 2,
  };
}

function sampleRng(): RngSample {
  return {
    seed: randomHex(6),
    crash: crashPoint(0.03),
    limbo: limboPoint(0.01),
    roulette: randomInt(37),
    float: randomFloat(),
  };
}

function useLiveWins(count = 8) {
  const [wins, setWins] = useState<LiveWin[]>(() =>
    Array.from({ length: count }).map((_, i) => makeWin(i + 1)),
  );

  useEffect(() => {
    const t = window.setInterval(() => {
      setWins((prev) => [makeWin(Date.now()), ...prev].slice(0, count));
    }, 4200);
    return () => window.clearInterval(t);
  }, [count]);

  return wins;
}

export function HomePage() {
  const xp = useStore((s) => s.xp);
  const favorites = useStore((s) => s.favorites);
  const recent = useStore((s) => s.recent);
  const stats = useStore((s) => s.stats);
  const bets = useStore((s) => s.bets);
  const daily = useStore((s) => s.daily);
  const canClaim = useStore((s) => s.canClaimDaily());
  const claimDaily = useStore((s) => s.claimDaily);
  const dailyReward = useStore((s) => s.dailyReward());
  const claimableRakeback = useStore((s) => s.claimableRakeback());
  const claimRakeback = useStore((s) => s.claimRakeback);
  const achievements = useStore((s) => s.achievements);

  const liveWins = useLiveWins(8);

  const [slideIdx, setSlideIdx] = useState(0);
  const [spotlightId, setSpotlightId] = useState<string>("dog-house");
  const [lobbyTab, setLobbyTab] = useState<LobbyTab>("all");
  const [lobbySort, setLobbySort] = useState<LobbySort>("popular");
  const [search, setSearch] = useState("");
  const [feedTab, setFeedTab] = useState<FeedTab>("all");
  const [rngSample, setRngSample] = useState<RngSample>(() => sampleRng());

  useEffect(() => {
    const t = window.setInterval(() => {
      setSlideIdx((i) => (i + 1) % PROMO_SLIDES.length);
    }, 7500);
    return () => window.clearInterval(t);
  }, []);

  const currentSlide = PROMO_SLIDES[slideIdx];
  const level = useMemo(() => levelFromXp(xp), [xp]);
  const tier = useMemo(() => vipTierForLevel(level.level), [level.level]);

  const spotlightPool = useMemo(
    () =>
      ["dog-house", "rocket", "roulette", "slots-classic"]
        .map((id) => GAMES_BY_ID[id])
        .filter(Boolean),
    [],
  );
  const spotlightGame = GAMES_BY_ID[spotlightId] ?? spotlightPool[0] ?? GAMES[0];

  const recentGames = useMemo(
    () => recent.map((id) => GAMES_BY_ID[id]).filter(Boolean),
    [recent],
  );

  const lobbyGames = useMemo(() => {
    let list = [...GAMES];

    if (lobbyTab === "originals") {
      list = list.filter((g) => g.category === "originals");
    } else if (lobbyTab === "table") {
      list = list.filter((g) => g.category === "table");
    } else if (lobbyTab === "slots") {
      list = list.filter((g) => g.category === "slots");
    } else if (lobbyTab === "favorites") {
      list = list.filter((g) => favorites.includes(g.id));
    } else if (lobbyTab === "recent") {
      list = recentGames;
    }

    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (g) =>
          g.name.toLowerCase().includes(q) ||
          g.nameRu.toLowerCase().includes(q) ||
          g.tagline.toLowerCase().includes(q),
      );
    }

    if (lobbySort === "rtp") {
      list.sort((a, b) => b.rtp - a.rtp);
    } else if (lobbySort === "max") {
      list.sort((a, b) => b.maxBet - a.maxBet);
    } else {
      list.sort((a, b) => {
        const sa =
          (stats.perGame[a.id]?.plays ?? 0) +
          (a.badge === "Хит" ? 40 : a.badge === "Топ" ? 25 : 0);
        const sb =
          (stats.perGame[b.id]?.plays ?? 0) +
          (b.badge === "Хит" ? 40 : b.badge === "Топ" ? 25 : 0);
        return sb - sa;
      });
    }

    return list;
  }, [lobbyTab, lobbySort, search, favorites, recentGames, stats.perGame]);

  const personalTop = useMemo(
    () =>
      [...GAMES]
        .map((g) => ({ g, plays: stats.perGame[g.id]?.plays ?? 0 }))
        .filter((x) => x.plays > 0)
        .sort((a, b) => b.plays - a.plays)
        .slice(0, 4),
    [stats.perGame],
  );

  const nextAchievements = useMemo(
    () => ACHIEVEMENTS.filter((a) => !achievements[a.id]).slice(0, 3),
    [achievements],
  );

  const unlockedCount = Object.keys(achievements).length;

  const displayedLiveWins = useMemo(() => {
    if (feedTab === "high") {
      const highs = liveWins.filter((w) => w.multiplier >= 5);
      return highs.length > 0 ? highs : liveWins.slice(0, 4);
    }
    return liveWins;
  }, [feedTab, liveWins]);

  const tickerItems = useMemo(
    () =>
      liveWins
        .map((w) => {
          const g = GAMES_BY_ID[w.gameId];
          if (!g) return null;
          return {
            id: w.id,
            player: w.player,
            game: g,
            multiplier: w.multiplier,
            payout: w.payout,
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x)),
    [liveWins],
  );

  const lobbyTabs: { id: LobbyTab; label: string; count: number }[] = [
    { id: "all", label: "Все игры", count: GAMES.length },
    {
      id: "originals",
      label: "Originals",
      count: GAMES.filter((g) => g.category === "originals").length,
    },
    {
      id: "table",
      label: "Настольные",
      count: GAMES.filter((g) => g.category === "table").length,
    },
    {
      id: "slots",
      label: "Слоты",
      count: GAMES.filter((g) => g.category === "slots").length,
    },
    { id: "favorites", label: "Избранное", count: favorites.length },
    { id: "recent", label: "Недавние", count: recentGames.length },
  ];

  const desktop = (
    <div className="mx-auto max-w-[1440px] space-y-5 px-5 pb-16 pt-4 xl:px-6">
      {/* 1. БЕГУЩАЯ ЛЕНТА ЗАНОСОВ КАЗИНО */}
      <ArenaLiveTicker items={tickerItems} />

      {/* 2. ПРОМО-БАННЕР КАЗИНО + ВИТРИНА ИГРЫ ДНЯ */}
      <section className="grid gap-4 lg:grid-cols-12">
        {/* Левый баннер-карусель */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#FFA200]/30 bg-[#1B1E2B] p-6 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.08)] lg:col-span-7 xl:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px bg-gradient-to-r from-transparent via-[#FFC65C]/65 to-transparent"
          />
          <img
            src={currentSlide.art}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30 transition-opacity duration-500"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#13151F]/95 via-[#181B27]/85 to-[#2D1B09]/70"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#FFA200]/22 blur-3xl"
          />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 rounded-xl border border-[#FFA200]/40 bg-[#FFA200]/15 px-3 py-1.5 font-mono text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#FFC65C]">
              <Flame size={13} className="text-[#FFA200]" />{" "}
              {currentSlide.badge}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Предыдущий баннер"
                onClick={() => {
                  sfx.click();
                  setSlideIdx(
                    (i) => (i - 1 + PROMO_SLIDES.length) % PROMO_SLIDES.length,
                  );
                }}
                className="grid h-8 w-8 place-items-center rounded-lg border border-white/12 bg-[#1B1E2B]/85 text-[#C5CCE2] hover:border-[#FFA200] hover:text-white"
              >
                <ChevronLeft size={15} />
              </button>
              <button
                type="button"
                aria-label="Следующий баннер"
                onClick={() => {
                  sfx.click();
                  setSlideIdx((i) => (i + 1) % PROMO_SLIDES.length);
                }}
                className="grid h-8 w-8 place-items-center rounded-lg border border-white/12 bg-[#1B1E2B]/85 text-[#C5CCE2] hover:border-[#FFA200] hover:text-white"
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>

          <div className="relative z-10 mt-5">
            <span className="inline-block rounded-lg bg-[#FFA200] px-2.5 py-0.5 font-mono text-[10.5px] font-black uppercase tracking-wider text-[#140D02]">
              {currentSlide.highlight}
            </span>

            <h1 className="mt-2.5 max-w-xl font-display text-[34px] font-black leading-[1.06] tracking-tight text-white xl:text-[44px]">
              {currentSlide.headlinePrefix}{" "}
              <span className="text-gradient-gold">
                {currentSlide.headlineAccent}
              </span>
            </h1>

            <p className="mt-3 max-w-lg text-[14px] leading-relaxed text-[#D6DDF0]/85">
              {currentSlide.sub}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              {currentSlide.ctaTo ? (
                <Link
                  to={currentSlide.ctaTo}
                  onClick={() => sfx.click()}
                  className="btn-primary tap px-6 py-3 text-[13.5px]"
                >
                  <Gift size={15} /> {currentSlide.ctaLabel}
                </Link>
              ) : (
                <a
                  href={currentSlide.ctaHref}
                  onClick={() => sfx.click()}
                  className="btn-primary tap px-6 py-3 text-[13.5px]"
                >
                  <Play size={15} fill="currentColor" />{" "}
                  {currentSlide.ctaLabel}
                </a>
              )}
              <Link
                to={currentSlide.ctaTo === "/bonuses" ? "/games" : "/bonuses"}
                onClick={() => sfx.click()}
                className="btn-ghost tap px-5 py-3 text-[13.5px]"
              >
                <Crown size={15} className="text-[#FFA200]" />
                {currentSlide.ctaTo === "/bonuses"
                  ? "Каталог игр"
                  : "VIP и бонусы"}
              </Link>
            </div>
          </div>

          <div className="relative z-10 mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
            <div className="grid flex-1 grid-cols-3 gap-2.5">
              {[
                { icon: ShieldCheck, label: "Генератор", value: "53-bit CSPRNG" },
                { icon: Sparkles, label: "Возврат RTP", value: "до 99.5%" },
                {
                  icon: Zap,
                  label: "VIP Лига",
                  value: `${tier.name} · ${(tier.rakebackPct * 100).toFixed(1)}%`,
                },
              ].map((s) => (
                <div
                  key={s.label}
                  className="rounded-xl border border-white/[0.08] bg-[#13151F]/80 px-3 py-2"
                >
                  <div className="flex items-center gap-1.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.12em] text-[#8F96B2]">
                    <s.icon size={11} className="text-[#FFA200]" />
                    {s.label}
                  </div>
                  <p className="mt-0.5 truncate font-display text-[13px] font-extrabold text-white">
                    {s.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              {PROMO_SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Слайд ${idx + 1}`}
                  onClick={() => setSlideIdx(idx)}
                  className={cn(
                    "h-2 rounded-full transition-all",
                    idx === slideIdx
                      ? "w-6 bg-[#FFA200]"
                      : "w-2 bg-white/25 hover:bg-white/45",
                  )}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Правая колонка: Игра дня + VIP / Кэшбэк / Бонус */}
        <div className="flex flex-col gap-4 lg:col-span-5">
          {/* Игра дня */}
          <div className="surface-gold flex flex-1 flex-col justify-between overflow-hidden p-5">
            <div className="flex items-center gap-4">
              <div className="h-24 w-32 shrink-0 overflow-hidden rounded-xl border border-white/15 shadow-md">
                <GameArt
                  kind={spotlightGame.art}
                  accent={spotlightGame.accent}
                  seed={spotlightGame.id.length + 3}
                  className="h-full w-full"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#FFA200]">
                  <Flame size={12} /> Игра дня · RTP {spotlightGame.rtp}%
                </p>
                <h2 className="mt-1 truncate font-display text-[22px] font-extrabold text-white">
                  {spotlightGame.name}
                </h2>
                <p className="mt-0.5 truncate text-[12.5px] text-[#8F96B2]">
                  {spotlightGame.tagline}
                </p>
                <div className="mt-3 flex items-center gap-3">
                  <Link
                    to={`/game/${spotlightGame.id}`}
                    onClick={() => sfx.click()}
                    className="btn-primary tap h-9 px-4 text-[12.5px]"
                  >
                    <Play size={13} fill="currentColor" /> Играть
                  </Link>
                  <span className="num font-mono text-[11px] font-semibold text-[#8F96B2]">
                    до {formatCoins(spotlightGame.maxBet, { compact: true })} L
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-4 gap-2">
              {spotlightPool.map((g) => {
                const active = g.id === spotlightGame.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      sfx.click();
                      setSpotlightId(g.id);
                    }}
                    className={cn(
                      "tap rounded-xl border px-2.5 py-2 text-left transition-all",
                      active
                        ? "border-[#FFA200] bg-[#FFA200]/16 text-white shadow-[0_0_16px_-6px_rgba(255,162,0,0.65)]"
                        : "border-white/10 bg-[#151824] text-[#8F96B2] hover:border-white/25 hover:text-white",
                    )}
                  >
                    <p className="truncate font-display text-[11.5px] font-bold">
                      {g.name}
                    </p>
                    <p
                      className={cn(
                        "num font-mono text-[10px]",
                        active ? "text-[#FFA200]" : "text-[#8F96B2]/75",
                      )}
                    >
                      {g.rtp}%
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* VIP статус, Рейкбек и Бонус дня */}
          <div className="surface p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Crown size={16} className="text-[#FFA200]" />
                <span className="font-display text-[15px] font-extrabold text-white">
                  {tier.name}
                </span>
                <span className="num rounded-md bg-white/[0.06] px-2 py-0.5 font-mono text-[11px] font-bold text-[#C5CCE2]">
                  Ур. {level.level}
                </span>
              </div>
              <Link
                to="/bonuses"
                className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#FFA200] hover:underline"
              >
                VIP клуб →
              </Link>
            </div>

            <div className="mt-3 flex items-center justify-between font-mono text-[11px] text-[#8F96B2]">
              <span>Прогресс XP</span>
              <span className="num font-bold text-white">
                {formatCoins(level.current)} / {formatCoins(level.needed)}
              </span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-[#FFA200] transition-all duration-300"
                style={{ width: `${Math.max(4, level.progress * 100)}%` }}
              />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#151824] px-3 py-2.5">
                <div className="min-w-0">
                  <p className="flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-[#8F96B2]">
                    <Coins size={11} className="text-[#10D981]" /> Рейкбек
                  </p>
                  <p className="num mt-0.5 truncate font-mono text-[13.5px] font-bold text-white">
                    <AnimatedCoins value={claimableRakeback} /> L
                  </p>
                </div>
                <button
                  type="button"
                  disabled={claimableRakeback < 1}
                  onClick={() => {
                    const r = claimRakeback();
                    if (r.ok) sfx.jackpot();
                  }}
                  className="btn-ghost tap shrink-0 px-2.5 py-1.5 text-[11px]"
                >
                  Забрать
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#151824] px-3 py-2.5">
                <div className="min-w-0">
                  <p className="flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-[#8F96B2]">
                    <Gift size={11} className="text-[#FFA200]" /> День{" "}
                    {daily.streak}/7
                  </p>
                  <p className="num mt-0.5 truncate font-mono text-[13.5px] font-bold text-[#FFA200]">
                    {canClaim ? `+${formatCoins(dailyReward)}` : "Получено"}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!canClaim}
                  onClick={() => {
                    const r = claimDaily();
                    if (r.ok) sfx.jackpot();
                  }}
                  className="btn-gold tap shrink-0 px-2.5 py-1.5 text-[11px]"
                >
                  {canClaim ? "Забрать" : "Готово"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2.5 ПРОМО-БАННЕР И ВИТРИНА «СЛОТЫ» */}
      <section className="grid items-stretch gap-4 lg:grid-cols-12">
        <div className="flex flex-col justify-center lg:col-span-5">
          <HeroPromoCarousel />
        </div>
        <div className="lg:col-span-7">
          <FeaturedSlotsShowcase />
        </div>
      </section>

      {/* 3. ИГРОВЫЕ ФИШКИ КАЗИНО: КОЛЕСО ФОРТУНЫ + ДЖЕКПОТ + ПРЕВЬЮ БОНУСОВ */}
      <section className="space-y-4">
        <LuckyGamePicker />
        <div className="grid gap-4 lg:grid-cols-2">
          <HallJackpotBar />
          <DailyQuestsPreviewCard />
        </div>
      </section>

      {/* 4. ИГРОВОЙ ЗАЛ КАЗИНО */}
      <section id="lobby" className="scroll-mt-24 pt-2">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div>
            <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.2em] text-[#FFA200]">
              Казино LUMEN · {GAMES.length} режимов
            </p>
            <h2 className="mt-1 font-display text-[26px] font-extrabold tracking-tight text-white">
              Игровой зал
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8F96B2]"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Найти игру…"
                aria-label="Поиск игры в зале"
                className="input h-10 w-48 pl-9 pr-3 text-[13px]"
              />
            </div>

            <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#181B27] p-1">
              {(
                [
                  { id: "popular", label: "Хит" },
                  { id: "rtp", label: "RTP" },
                  { id: "max", label: "Макс. ставка" },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    sfx.click();
                    setLobbySort(s.id);
                  }}
                  className={cn(
                    "tap whitespace-nowrap rounded-lg px-3 py-1.5 text-[11.5px] font-bold transition-colors",
                    lobbySort === s.id
                      ? "bg-[#FFA200] text-[#140D02]"
                      : "text-[#8F96B2] hover:text-white",
                  )}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Категории */}
        <div
          role="tablist"
          aria-label="Категории игрового зала"
          className="mt-4 flex flex-wrap items-center gap-2"
        >
          {lobbyTabs.map((t) => {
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
                  "tap inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-[12.5px] font-bold transition-all",
                  active
                    ? "border-[#FFA200] bg-[#FFA200] text-[#140D02] shadow-[0_6px_18px_-6px_rgba(255,162,0,0.65)]"
                    : "border-white/10 bg-[#1B1E2B] text-[#C5CCE2] hover:border-white/25 hover:text-white",
                )}
              >
                {t.id === "favorites" && (
                  <Heart
                    size={12}
                    className={active ? "text-[#140D02]" : "text-[#8F96B2]"}
                  />
                )}
                {t.id === "recent" && <History size={12} />}
                <span>{t.label}</span>
                <span className="num font-mono text-[11px] opacity-80">
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>

        {lobbyGames.length === 0 ? (
          <div className="surface mt-6 px-6 py-12 text-center">
            <p className="font-display text-[17px] font-bold text-white">
              {lobbyTab === "favorites"
                ? "В избранном пока пусто"
                : lobbyTab === "recent"
                  ? "Вы ещё не запускали игры"
                  : "По вашему запросу игр не найдено"}
            </p>
            <p className="mt-1 text-[13px] text-[#8F96B2]">
              {lobbyTab === "favorites"
                ? "Нажмите на сердце на любой карточке, чтобы закрепить её здесь."
                : "Сбросьте фильтр или откройте любой режим из общего списка."}
            </p>
            <button
              type="button"
              onClick={() => {
                setLobbyTab("all");
                setSearch("");
              }}
              className="btn-ghost tap mt-4 px-5 py-2 text-[12.5px]"
            >
              Показать все {GAMES.length} игр
            </button>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {lobbyGames.map((g) => (
              <GameCard key={g.id} game={g} />
            ))}
          </div>
        )}
      </section>

      {/* 5. ЛЕНТА ВЫИГРЫШЕЙ */}
      <section className="surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#FFA200]/15 text-[#FFA200]">
              <Activity size={18} />
            </span>
            <div>
              <h3 className="font-display text-[18px] font-extrabold text-white">
                Лента выигрышей
              </h3>
              <p className="text-[12px] text-[#8F96B2]">
                Клик по строке сразу запускает игру
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#151824] p-1">
            {(
              [
                { id: "all", label: "Все ставки" },
                { id: "high", label: "Крупные (5×+)" },
                { id: "mine", label: `Мои раунды (${bets.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  sfx.click();
                  setFeedTab(t.id);
                }}
                className={cn(
                  "tap whitespace-nowrap rounded-lg px-3 py-1.5 text-[11.5px] font-bold transition-colors",
                  feedTab === t.id
                    ? "bg-[#FFA200] text-[#140D02]"
                    : "text-[#8F96B2] hover:text-white",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {feedTab === "mine" ? (
          bets.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-[14px] font-bold text-white">
                История ваших раундов пока пуста
              </p>
              <p className="mt-1 text-[12.5px] text-[#8F96B2]">
                Сделайте ставку в любой игре зала — она мгновенно появится
                здесь.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <div className="min-w-[680px]">
                <div className="grid grid-cols-[1.4fr_1fr_0.8fr_0.8fr_0.9fr] border-b border-white/[0.08] px-6 py-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#8F96B2]">
                  <span>Игра</span>
                  <span>Время</span>
                  <span className="text-right">Ставка</span>
                  <span className="text-right">Множитель</span>
                  <span className="text-right">Выплата</span>
                </div>
                <div className="divide-y divide-white/[0.06]">
                  {bets.slice(0, 8).map((b) => {
                    const game = GAMES_BY_ID[b.gameId];
                    const won = b.payout > b.stake;
                    return (
                      <Link
                        key={b.id}
                        to={`/game/${b.gameId}`}
                        className="grid grid-cols-[1.4fr_1fr_0.8fr_0.8fr_0.9fr] items-center px-6 py-3 text-[13px] transition-colors hover:bg-white/[0.04]"
                      >
                        <span className="flex items-center gap-2.5 font-bold text-white">
                          <span className="grid h-7 w-7 place-items-center rounded-lg border border-white/12 bg-[#232738] font-mono text-[11px] font-bold text-[#FFA200]">
                            {game ? game.name.slice(0, 1) : "•"}
                          </span>
                          {game?.name ?? b.gameId}
                        </span>
                        <span className="font-mono text-[12px] text-[#8F96B2]">
                          {timeAgo(b.createdAt)}
                        </span>
                        <span className="num text-right font-mono text-[#D6DDF0]">
                          {formatCoins(b.stake)} L
                        </span>
                        <span
                          className={cn(
                            "num text-right font-mono font-bold",
                            b.multiplier >= 5
                              ? "text-[#FFA200]"
                              : won
                                ? "text-[#10D981]"
                                : "text-[#8F96B2]/75",
                          )}
                        >
                          {formatMultiplier(b.multiplier)}
                        </span>
                        <span
                          className={cn(
                            "num text-right font-mono font-extrabold",
                            won ? "text-[#10D981]" : "text-[#8F96B2]/65",
                          )}
                        >
                          {won
                            ? `+${formatCoins(b.payout)}`
                            : `−${formatCoins(b.stake)}`}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          )
        ) : (
          <div className="overflow-x-auto">
            <div className="min-w-[680px]">
              <div className="grid grid-cols-[1.4fr_1.1fr_0.8fr_0.8fr_0.9fr] border-b border-white/[0.08] px-6 py-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#8F96B2]">
                <span>Игра</span>
                <span>Игрок</span>
                <span className="text-right">Ставка</span>
                <span className="text-right">Множитель</span>
                <span className="text-right">Выплата</span>
              </div>
              <div className="divide-y divide-white/[0.06]">
                {displayedLiveWins.map((w) => {
                  const game = GAMES_BY_ID[w.gameId];
                  if (!game) return null;
                  return (
                    <Link
                      key={w.id}
                      to={`/game/${game.id}`}
                      className="grid grid-cols-[1.4fr_1.1fr_0.8fr_0.8fr_0.9fr] items-center px-6 py-3 text-[13px] transition-colors hover:bg-[#FFA200]/[0.05]"
                    >
                      <span className="flex items-center gap-2.5 font-bold text-white">
                        <span className="grid h-7 w-7 place-items-center rounded-lg border border-[#FFA200]/25 bg-[#232738] font-mono text-[11px] font-bold text-[#FFA200]">
                          {game.name.slice(0, 1)}
                        </span>
                        <span>
                          {game.name}
                          <span className="ml-1.5 text-[11.5px] font-normal text-[#8F96B2]">
                            · {game.nameRu}
                          </span>
                        </span>
                      </span>
                      <span className="flex items-center gap-2 text-[#D6DDF0]">
                        <span className="grid h-6 w-6 place-items-center rounded-lg bg-white/[0.08] font-mono text-[10px] font-bold text-white">
                          {w.initials}
                        </span>
                        {w.player}
                      </span>
                      <span className="num text-right font-mono text-[#D6DDF0]">
                        {formatCoins(w.stake)} L
                      </span>
                      <span
                        className={cn(
                          "num text-right font-mono font-bold",
                          w.multiplier >= 5
                            ? "text-[#FFA200]"
                            : "text-[#10D981]",
                        )}
                      >
                        {formatMultiplier(w.multiplier)}
                      </span>
                      <span className="num text-right font-mono font-extrabold text-[#10D981]">
                        +{formatCoins(w.payout, { compact: true })} L
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 6. ВЕРИФИКАТОР CSPRNG + ЛИЧНЫЙ ПРОГРЕСС */}
      <section className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="surface-gold p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#FFA200]">
                <ShieldCheck size={13} /> Проверка честности
              </p>
              <h3 className="mt-1 font-display text-[19px] font-extrabold text-white">
                Живой генератор CSPRNG
              </h3>
              <p className="mt-1 text-[12.5px] text-[#8F96B2]">
                Результаты формируются в вашем браузере через{" "}
                <span className="font-mono text-white">
                  crypto.getRandomValues
                </span>{" "}
                без серверов и подкруток.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                sfx.click();
                setRngSample(sampleRng());
              }}
              className="btn-ghost tap shrink-0 px-3.5 py-2 text-[12px]"
            >
              <RefreshCw size={13} className="text-[#FFA200]" /> Тест броска
            </button>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-white/[0.08] bg-[#151824] px-3.5 py-3">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#8F96B2]">
                Seed Hex
              </p>
              <p className="num mt-1 truncate font-mono text-[12px] font-bold text-white">
                {rngSample.seed}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#151824] px-3.5 py-3">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#8F96B2]">
                Rocket
              </p>
              <p className="num mt-1 font-mono text-[14px] font-extrabold text-[#FFA200]">
                {formatMultiplier(rngSample.crash)}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#151824] px-3.5 py-3">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#8F96B2]">
                Limbo
              </p>
              <p className="num mt-1 font-mono text-[14px] font-extrabold text-white">
                {formatMultiplier(rngSample.limbo)}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#151824] px-3.5 py-3">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#8F96B2]">
                Roulette
              </p>
              <p className="num mt-1 font-mono text-[14px] font-extrabold text-white">
                № {rngSample.roulette}
              </p>
            </div>
          </div>
        </div>

        <div className="surface p-6">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <h3 className="flex items-center gap-2 font-display text-[16px] font-extrabold text-white">
              <Trophy size={16} className="text-[#FFA200]" />
              Достижения и личный топ
            </h3>
            <Link
              to="/achievements"
              className="flex items-center gap-0.5 font-mono text-[12px] font-bold text-[#FFA200] hover:underline"
            >
              {unlockedCount} / {ACHIEVEMENTS.length}{" "}
              <ChevronRight size={13} />
            </Link>
          </div>

          {personalTop.length > 0 && (
            <div className="mt-3">
              {personalTop.map(({ g }, i) => (
                <GameRow key={g.id} game={g} rank={i + 1} />
              ))}
            </div>
          )}

          <div className="mt-3 divide-y divide-white/[0.06]">
            {nextAchievements.map((a) => (
              <div key={a.id} className="flex items-center gap-3 py-2.5">
                <Sparkles size={13} className="shrink-0 text-[#FFA200]" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-bold text-white">
                    {a.title}
                  </p>
                  <p className="truncate text-[11px] text-[#8F96B2]">
                    {a.description}
                  </p>
                </div>
                <span className="num shrink-0 font-mono text-[11.5px] font-bold text-[#FFA200]">
                  +{formatCoins(a.reward, { compact: true })}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );

  return (
    <>
      <div className="hidden lg:block">{desktop}</div>
      <div className="lg:hidden">
        <MobileHome />
      </div>
    </>
  );
}

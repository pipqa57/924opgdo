import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Activity,
  ChevronRight,
  Coins,
  Crown,
  Dices,
  Flame,
  Gift,
  Heart,
  History,
  Play,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import { GAMES, GAMES_BY_ID } from "@/data/games";
import { GameCard, GameRow } from "@/components/GameCard";
import { MobileHome } from "@/components/MobileHome";
import { GameArt } from "@/components/GameArt";
import { AnimatedCoins } from "@/components/ui";
import { DepositModal } from "@/features/wallet/DepositModal";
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
import { CASINO_ART } from "@/assets";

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
  const [heroLoaded, setHeroLoaded] = useState(true);
  const [loungeLoaded, setLoungeLoaded] = useState(true);
  const [depositOpen, setDepositOpen] = useState(false);

  const [spotlightId, setSpotlightId] = useState<string>("rocket");
  const [lobbyTab, setLobbyTab] = useState<LobbyTab>("all");
  const [lobbySort, setLobbySort] = useState<LobbySort>("popular");
  const [search, setSearch] = useState("");
  const [feedTab, setFeedTab] = useState<FeedTab>("all");
  const [rngSample, setRngSample] = useState<RngSample>(() => sampleRng());

  const level = useMemo(() => levelFromXp(xp), [xp]);
  const tier = useMemo(() => vipTierForLevel(level.level), [level.level]);

  const spotlightPool = useMemo(
    () =>
      ["rocket", "roulette", "plinko", "slots-classic"]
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
    <div className="mx-auto max-w-[1560px] px-6 pb-16 pt-6 lg:px-8">
      {/* 1. КОММЕРЧЕСКИЙ PROMO STAGE + VIP КЛУБ & БЫСТРЫЙ СТАРТ */}
      <section className="grid gap-5 lg:grid-cols-[1.22fr_0.78fr]">
        {/* Левая панель — Главный баннер салона */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="surface relative flex flex-col justify-between overflow-hidden p-7 xl:p-9"
        >
          {heroLoaded && (
            <img
              src={CASINO_ART.heroStage}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              onError={() => setHeroLoaded(false)}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-35"
            />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0D14] via-[#0B0D14]/88 to-[#0B0D14]/35" />

          <div className="relative">
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.24em] text-gold-300">
              <Crown size={13} />
              <span>LUMEN PRIVÉ · {GAMES.length} АВТОРСКИХ РЕЖИМОВ</span>
            </p>

            <h1 className="mt-3.5 max-w-xl font-display text-[40px] font-extrabold leading-[1.04] tracking-tight text-white xl:text-[50px]">
              Играйте{" "}
              <span className="font-serif italic font-bold text-gradient-gold">
                свободно
              </span>
              .
              <br />
              Выигрывайте{" "}
              <span className="text-gradient-jade">красиво</span>.
            </h1>

            <p className="mt-3.5 max-w-md text-[14.5px] leading-relaxed text-white/65">
              Закрытый игровой клуб с криптографической математикой CSPRNG:
              краш-полёт, европейская рулетка, слот-кабинеты и карточные столы
              на виртуальные монеты.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="#lobby"
                onClick={() => sfx.click()}
                className="btn-primary tap px-6 py-3 text-[13.5px]"
              >
                <Play size={15} fill="currentColor" /> Открыть зал игр
              </a>
              <button
                type="button"
                onClick={() => {
                  sfx.chip();
                  setDepositOpen(true);
                }}
                className="btn-ghost tap px-5 py-3 text-[13.5px]"
              >
                <Plus size={15} className="text-gold-300" /> Пополнить баланс
              </button>
            </div>
          </div>

          <div className="relative mt-8 grid max-w-xl grid-cols-3 divide-x divide-white/[0.08] border-t border-white/[0.08] pt-4">
            {[
              {
                icon: ShieldCheck,
                label: "Энтропия",
                value: "53-bit CSPRNG",
              },
              { icon: Sparkles, label: "Возврат (RTP)", value: "до 99.5%" },
              {
                icon: Zap,
                label: "Статус клуба",
                value: `${tier.name} · ${(tier.rakebackPct * 100).toFixed(1)}%`,
              },
            ].map((s, idx) => (
              <div key={s.label} className={idx > 0 ? "pl-4" : "pr-3"}>
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-300/70">
                  <s.icon size={11} />
                  {s.label}
                </div>
                <p className="mt-1 truncate font-display text-[13.5px] font-bold text-white">
                  {s.value}
                </p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Правая колонка — VIP Прогресс + Рейкбек/Бонус + Выбор вечера */}
        <div className="flex flex-col gap-4">
          {/* VIP Lounge & Instant Rakeback Card */}
          <div className="surface-gold relative overflow-hidden p-5">
            {loungeLoaded && (
              <img
                src={CASINO_ART.vipLounge}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                onError={() => setLoungeLoaded(false)}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
              />
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#0F121B]/92 via-[#0F121B]/82 to-transparent" />

            <div className="relative">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="grid h-8 w-8 place-items-center rounded-lg border border-gold-400/35 bg-gold-400/10"
                    style={{ color: tier.color }}
                  >
                    <Crown size={15} />
                  </span>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-gold-300/75">
                      VIP Статус
                    </p>
                    <p className="font-display text-[15px] font-extrabold text-white">
                      {tier.name}{" "}
                      <span className="num text-[12px] font-semibold text-gold-300">
                        · Ур. {level.level}
                      </span>
                    </p>
                  </div>
                </div>
                <Link
                  to="/bonuses"
                  className="text-[11.5px] font-semibold text-gold-300 hover:text-gold-100"
                >
                  Клуб →
                </Link>
              </div>

              <div className="mt-3">
                <div className="mb-1 flex items-center justify-between text-[11px] text-white/50">
                  <span>Прогресс уровня</span>
                  <span className="num font-semibold text-gold-200">
                    {formatCoins(level.current)} / {formatCoins(level.needed)}{" "}
                    XP
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className="h-full rounded-full bg-gold-grad transition-all duration-500"
                    style={{ width: `${Math.max(4, level.progress * 100)}%` }}
                  />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <div className="surface-2 flex items-center justify-between gap-2 px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-gold-300/75">
                      <Coins size={11} /> Рейкбек
                    </p>
                    <p className="num mt-0.5 truncate font-display text-[14px] font-extrabold text-white">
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
                    className={cn(
                      "btn-ghost tap shrink-0 px-2.5 py-1.5 text-[11px]",
                      claimableRakeback < 1 && "opacity-45",
                    )}
                  >
                    Получить
                  </button>
                </div>

                <div className="surface-2 flex items-center justify-between gap-2 px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-jade-300/85">
                      <Gift size={11} /> День {daily.streak}/7
                    </p>
                    <p className="num mt-0.5 truncate font-display text-[14px] font-extrabold text-jade-300">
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
                    className={cn(
                      "btn-gold tap shrink-0 px-2.5 py-1.5 text-[11px]",
                      !canClaim && "opacity-45",
                    )}
                  >
                    {canClaim ? "Забрать" : "Готово"}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Выбор вечера — компактный интерактивный переключатель */}
          <div className="surface flex flex-1 flex-col justify-between overflow-hidden">
            <div className="relative flex flex-1 items-center gap-4 p-4">
              <div className="h-24 w-32 shrink-0 overflow-hidden rounded-xl border border-gold-400/20">
                <GameArt
                  kind={spotlightGame.art}
                  accent={spotlightGame.accent}
                  seed={spotlightGame.id.length + 3}
                  className="h-full w-full"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-gold-300">
                  <Flame size={11} /> Выбор вечера · RTP {spotlightGame.rtp}%
                </p>
                <h2 className="mt-1 truncate font-display text-[20px] font-extrabold text-white">
                  {spotlightGame.name}
                </h2>
                <p className="mt-0.5 truncate text-[12px] text-white/55">
                  {spotlightGame.tagline}
                </p>
                <div className="mt-2.5 flex items-center gap-2">
                  <Link
                    to={`/game/${spotlightGame.id}`}
                    onClick={() => sfx.click()}
                    className="btn-primary tap h-9 px-4 text-[12px]"
                  >
                    <Play size={13} fill="currentColor" /> Играть
                  </Link>
                  <span className="num text-[11px] font-medium text-white/40">
                    до {formatCoins(spotlightGame.maxBet, { compact: true })} L
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-4 divide-x divide-white/[0.06] border-t border-white/[0.06] bg-[#0B0D13]/70">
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
                      "tap px-2.5 py-2.5 text-left transition-colors",
                      active
                        ? "bg-gold-400/12 text-gold-100"
                        : "text-white/45 hover:bg-white/[0.03] hover:text-white/80",
                    )}
                  >
                    <p className="truncate font-display text-[11.5px] font-bold">
                      {g.name}
                    </p>
                    <p className="num text-[10px] text-gold-300/70">
                      {g.rtp}% RTP
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 2. ЕДИНЫЙ ИНТЕРАКТИВНЫЙ ИГРОВОЙ ЗАЛ */}
      <section id="lobby" className="mt-8 scroll-mt-20">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.07] pb-4">
          <div>
            <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.2em] text-gold-300/75">
              <Dices size={13} /> Коллекция студии LUMEN
            </p>
            <h2 className="mt-1 font-display text-[26px] font-extrabold tracking-tight text-white">
              Игровой зал
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/35"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Найти игру…"
                aria-label="Поиск игры в зале"
                className="input h-10 w-52 pl-9 pr-3 text-[13px]"
              />
            </div>

            <div className="flex items-center rounded-xl border border-white/[0.08] bg-[#11131B] p-1">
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
                    "tap rounded-lg px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors",
                    lobbySort === s.id
                      ? "bg-gold-400/15 text-gold-100"
                      : "text-white/45 hover:text-white",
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
                  "tap inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-[12.5px] font-semibold transition-all",
                  active
                    ? "border-gold-400/45 bg-gold-400/15 text-gold-100 shadow-sm"
                    : "border-white/[0.08] bg-[#11131B] text-white/55 hover:border-gold-400/25 hover:text-white",
                )}
              >
                {t.id === "favorites" && (
                  <Heart
                    size={12}
                    className={active ? "text-ruby-400" : "text-white/40"}
                  />
                )}
                {t.id === "recent" && <History size={12} />}
                <span>{t.label}</span>
                <span className="num text-[11px] opacity-65">{t.count}</span>
              </button>
            );
          })}
        </div>

        {lobbyGames.length === 0 ? (
          <div className="surface mt-6 px-6 py-12 text-center">
            <p className="font-display text-[16px] font-bold text-gold-100">
              {lobbyTab === "favorites"
                ? "В избранном пока пусто"
                : lobbyTab === "recent"
                  ? "Вы ещё не запускали игры"
                  : "По вашему запросу игр не найдено"}
            </p>
            <p className="mt-1 text-[13px] text-white/45">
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
          <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {lobbyGames.map((g) => (
              <GameCard key={g.id} game={g} />
            ))}
          </div>
        )}
      </section>

      {/* 3. КОММЕРЧЕСКАЯ ТАБЛИЦА СТАВОК В РЕАЛЬНОМ ВРЕМЕНИ */}
      <section className="surface mt-10 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Activity size={17} className="text-jade-400" />
            <div>
              <h3 className="font-display text-[17px] font-extrabold text-white">
                Лента выигрышей
              </h3>
              <p className="text-[11.5px] text-white/45">
                Клик по строке сразу открывает выбранный режим
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#0B0D13] p-1">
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
                  "tap rounded-lg px-3 py-1.5 text-[11.5px] font-semibold transition-colors",
                  feedTab === t.id
                    ? "bg-gold-400/15 text-gold-100"
                    : "text-white/45 hover:text-white",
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
              <p className="text-[14px] font-semibold text-white/75">
                История ваших раундов пока пуста
              </p>
              <p className="mt-1 text-[12.5px] text-white/45">
                Сделайте ставку в любой игре зала — она мгновенно появится
                здесь.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <div className="min-w-[680px]">
                <div className="grid grid-cols-[1.4fr_1fr_0.8fr_0.8fr_0.9fr] border-b border-white/[0.05] px-6 py-2.5 text-[10.5px] font-bold uppercase tracking-[0.16em] text-white/35">
                  <span>Игра</span>
                  <span>Время</span>
                  <span className="text-right">Ставка</span>
                  <span className="text-right">Множитель</span>
                  <span className="text-right">Выплата</span>
                </div>
                <div className="divide-y divide-white/[0.04]">
                  {bets.slice(0, 8).map((b) => {
                    const game = GAMES_BY_ID[b.gameId];
                    const won = b.payout > b.stake;
                    return (
                      <Link
                        key={b.id}
                        to={`/game/${b.gameId}`}
                        className="grid grid-cols-[1.4fr_1fr_0.8fr_0.8fr_0.9fr] items-center px-6 py-3 text-[13px] transition-colors hover:bg-white/[0.025]"
                      >
                        <span className="flex items-center gap-2.5 font-semibold text-white">
                          <span className="grid h-7 w-7 place-items-center rounded-lg border border-gold-400/20 bg-[#171A25] text-[11px] font-bold text-gold-300">
                            {game ? game.name.slice(0, 1) : "•"}
                          </span>
                          {game?.name ?? b.gameId}
                        </span>
                        <span className="text-[12px] text-white/45">
                          {timeAgo(b.createdAt)}
                        </span>
                        <span className="num text-right text-white/75">
                          {formatCoins(b.stake)} L
                        </span>
                        <span
                          className={cn(
                            "num text-right font-semibold",
                            b.multiplier >= 5
                              ? "text-gold-300"
                              : won
                                ? "text-jade-300"
                                : "text-white/45",
                          )}
                        >
                          {formatMultiplier(b.multiplier)}
                        </span>
                        <span
                          className={cn(
                            "num text-right font-bold",
                            won ? "text-jade-300" : "text-white/40",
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
              <div className="grid grid-cols-[1.4fr_1.1fr_0.8fr_0.8fr_0.9fr] border-b border-white/[0.05] px-6 py-2.5 text-[10.5px] font-bold uppercase tracking-[0.16em] text-white/35">
                <span>Игра</span>
                <span>Игрок</span>
                <span className="text-right">Ставка</span>
                <span className="text-right">Множитель</span>
                <span className="text-right">Выплата</span>
              </div>
              <div className="divide-y divide-white/[0.04]">
                {displayedLiveWins.map((w) => {
                  const game = GAMES_BY_ID[w.gameId];
                  if (!game) return null;
                  return (
                    <Link
                      key={w.id}
                      to={`/game/${game.id}`}
                      className="grid grid-cols-[1.4fr_1.1fr_0.8fr_0.8fr_0.9fr] items-center px-6 py-3 text-[13px] transition-colors hover:bg-white/[0.025]"
                    >
                      <span className="flex items-center gap-2.5 font-semibold text-white">
                        <span className="grid h-7 w-7 place-items-center rounded-lg border border-gold-400/20 bg-[#171A25] text-[11px] font-bold text-gold-300">
                          {game.name.slice(0, 1)}
                        </span>
                        <span>
                          {game.name}
                          <span className="ml-1.5 text-[11px] font-normal text-white/40">
                            · {game.nameRu}
                          </span>
                        </span>
                      </span>
                      <span className="flex items-center gap-2 text-white/75">
                        <span className="grid h-6 w-6 place-items-center rounded-md bg-white/[0.06] text-[10px] font-bold text-white/60">
                          {w.initials}
                        </span>
                        {w.player}
                      </span>
                      <span className="num text-right text-white/65">
                        {formatCoins(w.stake)} L
                      </span>
                      <span
                        className={cn(
                          "num text-right font-bold",
                          w.multiplier >= 5
                            ? "text-gold-300"
                            : "text-jade-300",
                        )}
                      >
                        {formatMultiplier(w.multiplier)}
                      </span>
                      <span className="num text-right font-extrabold text-jade-300">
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

      {/* 4. ВЕРИФИКАТОР CSPRNG + ЛИЧНЫЙ ПРОГРЕСС */}
      <section className="mt-8 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="surface-gold p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.2em] text-gold-300">
                <ShieldCheck size={13} /> Проверка честности
              </p>
              <h3 className="mt-1 font-display text-[18px] font-extrabold text-white">
                Живой генератор CSPRNG
              </h3>
              <p className="mt-1 text-[12.5px] text-white/55">
                Результаты формируются в вашем браузере через{" "}
                <span className="font-mono text-gold-200">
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
              <RefreshCw size={13} className="text-gold-300" /> Тест броска
            </button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="surface-2 px-3 py-2.5">
              <p className="text-[10px] uppercase tracking-wider text-white/40">
                Seed Hex
              </p>
              <p className="num mt-1 truncate font-mono text-[12px] font-bold text-gold-200">
                {rngSample.seed}
              </p>
            </div>
            <div className="surface-2 px-3 py-2.5">
              <p className="text-[10px] uppercase tracking-wider text-white/40">
                Rocket
              </p>
              <p className="num mt-1 font-display text-[14px] font-extrabold text-jade-300">
                {formatMultiplier(rngSample.crash)}
              </p>
            </div>
            <div className="surface-2 px-3 py-2.5">
              <p className="text-[10px] uppercase tracking-wider text-white/40">
                Limbo
              </p>
              <p className="num mt-1 font-display text-[14px] font-extrabold text-gold-200">
                {formatMultiplier(rngSample.limbo)}
              </p>
            </div>
            <div className="surface-2 px-3 py-2.5">
              <p className="text-[10px] uppercase tracking-wider text-white/40">
                Roulette
              </p>
              <p className="num mt-1 font-display text-[14px] font-extrabold text-white">
                № {rngSample.roulette}
              </p>
            </div>
          </div>
        </div>

        <div className="surface p-6">
          <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
            <h3 className="flex items-center gap-2 font-display text-[15px] font-extrabold text-white">
              <Trophy size={15} className="text-gold-300" />
              Достижения и личный топ
            </h3>
            <Link
              to="/achievements"
              className="flex items-center gap-0.5 text-[12px] font-semibold text-gold-300 hover:text-gold-100"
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

          <div className="mt-3 divide-y divide-white/[0.05]">
            {nextAchievements.map((a) => (
              <div key={a.id} className="flex items-center gap-3 py-2.5">
                <Sparkles size={13} className="shrink-0 text-gold-300" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-semibold text-white/85">
                    {a.title}
                  </p>
                  <p className="truncate text-[11px] text-white/45">
                    {a.description}
                  </p>
                </div>
                <span className="num shrink-0 text-[11.5px] font-bold text-gold-300">
                  +{formatCoins(a.reward, { compact: true })}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <DepositModal open={depositOpen} onClose={() => setDepositOpen(false)} />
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

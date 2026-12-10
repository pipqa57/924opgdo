import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ChevronRight,
  Flame,
  Gift,
  Heart,
  History,
  Play,
  Sparkles,
  TrendingUp,
  Trophy,
  Users,
  Zap,
  ShieldCheck,
  Dices,
} from "lucide-react";
import { GAMES, GAMES_BY_ID } from "@/data/games";
import { GameCard, GameRow } from "@/components/GameCard";
import { MobileHome } from "@/components/MobileHome";
import { GameArt } from "@/components/GameArt";
import { useStore } from "@/store/store";
import { cn, formatCoins, formatMultiplier, timeAgo } from "@/lib/format";
import { randomFloat, randomInt, pick } from "@/lib/rng";
import { levelFromXp, ACHIEVEMENTS } from "@/data/achievements";
import { ACCENTS } from "@/lib/theme";
import { sfx } from "@/lib/sound";
import { GameArt as GA } from "@/components/GameArt";

const PLAYERS = [
  "NeonWolf",
  "Astra",
  "LuckyOrel",
  "Kryptos",
  "Максим",
  "V1rtuoso",
  "SilverFox",
  "Nika",
  "ZeroCool",
  "Aurum",
  "Сокол",
  "Jade",
];
const AVATARS = ["🦊", "🐺", "🦁", "🐉", "🦉", "🐯", "🦅", "🐼", "🐸", "🦈"];

interface LiveWin {
  id: number;
  player: string;
  avatar: string;
  gameId: string;
  multiplier: number;
  amount: number;
  at: Date;
}

function useLiveWins(count = 8) {
  const [wins, setWins] = useState<LiveWin[]>(() =>
    Array.from({ length: count }).map((_, i) => {
      const game = pick(GAMES);
      const multiplier =
        randomFloat() < 0.75 ? randomFloat() * 4 + 1 : randomFloat() * 60 + 4;
      return {
        id: i,
        player: pick(PLAYERS),
        avatar: pick(AVATARS),
        gameId: game.id,
        multiplier,
        amount: Math.round(50 * multiplier * (0.5 + randomFloat() * 40)),
        at: new Date(Date.now() - randomInt(600000)),
      };
    }),
  );

  useEffect(() => {
    const t = window.setInterval(() => {
      const game = pick(GAMES);
      const multiplier =
        randomFloat() < 0.78 ? randomFloat() * 3.4 + 1 : randomFloat() * 80 + 4;
      setWins((prev) =>
        [
          {
            id: Date.now(),
            player: pick(PLAYERS),
            avatar: pick(AVATARS),
            gameId: game.id,
            multiplier,
            amount: Math.round(50 * multiplier * (0.5 + randomFloat() * 40)),
            at: new Date(),
          },
          ...prev,
        ].slice(0, count),
      );
    }, 4200);
    return () => window.clearInterval(t);
  }, [count]);

  return wins;
}

export function HomePage() {
  const balance = useStore((s) => s.balance);
  const xp = useStore((s) => s.xp);
  const favorites = useStore((s) => s.favorites);
  const recent = useStore((s) => s.recent);
  const stats = useStore((s) => s.stats);
  const daily = useStore((s) => s.daily);
  const canClaim = useStore((s) => s.canClaimDaily());
  const claimDaily = useStore((s) => s.claimDaily);
  const dailyReward = useStore((s) => s.dailyReward());
  const achievements = useStore((s) => s.achievements);
  const liveWins = useLiveWins();

  const level = useMemo(() => levelFromXp(xp), [xp]);
  const favoriteGames = GAMES.filter((g) => favorites.includes(g.id)).slice(
    0,
    6,
  );
  const recentGames = recent.map((id) => GAMES_BY_ID[id]).filter(Boolean);
  const popular = useMemo(() => {
    return [...GAMES]
      .map((g) => ({
        g,
        score:
          (stats.perGame[g.id]?.plays ?? 0) +
          (g.badge === "Хит" ? 40 : 0) +
          (g.badge === "Топ" ? 25 : 0) +
          (g.category === "originals" ? 12 : 0),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map((x) => x.g);
  }, [stats.perGame]);

  const leaderboard = useMemo(() => {
    return [...GAMES]
      .map((g) => ({ g, plays: stats.perGame[g.id]?.plays ?? 0 }))
      .filter((x) => x.plays > 0)
      .sort((a, b) => b.plays - a.plays)
      .slice(0, 5);
  }, [stats.perGame]);

  const nextAchievements = ACHIEVEMENTS.filter(
    (a) => !achievements[a.id],
  ).slice(0, 3);

  const desktop = (
    <div className="mx-auto max-w-[1500px] px-3 pb-10 sm:px-5">
      {/* HERO — только планшет и десктоп: мобильная версия в MobileHome */}
      <section className="relative mt-3 hidden overflow-hidden rounded-3xl border border-white/[0.07] bg-gradient-to-br from-ink-800/80 via-ink-900/70 to-ink-950 lg:block">
        <div className="pointer-events-none absolute inset-0">
          <div
            className="absolute -left-24 -top-32 h-[min(420px,100vw)] w-[min(420px,100vw)] rounded-full opacity-40 blur-[100px]"
            style={{
              background:
                "radial-gradient(circle, rgba(var(--accent-rgb),0.5), transparent 70%)",
            }}
          />
          <div className="absolute -right-20 top-0 h-[min(380px,100vw)] w-[min(380px,100vw)] rounded-full bg-orchid-500/20 opacity-50 blur-[110px]" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(6,9,8,0.95)_0%,rgba(6,9,8,0.4)_55%,transparent_100%)]" />
        </div>

        <div className="relative grid gap-6 p-5 sm:p-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:p-10">
          <div>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <span className="chip border-accent/25 bg-accent/10 text-accent">
                <Sparkles size={11} /> 15 игровых режимов · виртуальная валюта
              </span>
              <h1 className="mt-4 max-w-xl font-display text-[34px] font-extrabold leading-[1.05] tracking-tight text-white sm:text-[46px] lg:text-[54px]">
                Играйте <span className="text-gradient-jade">свободно</span>.
                <br />
                Выигрывайте <span className="text-gradient-gold">красиво</span>.
              </h1>
              <p className="mt-3 max-w-md text-[13.5px] leading-relaxed text-white/45 sm:text-[14.5px]">
                Премиальная виртуальная casino-платформа. Plinko, Rocket, слоты,
                покерные столы — всё на честной математике и криптографически
                стойком ГСЧ. Без реальных ставок.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <Link to="/games" className="btn-primary px-5 py-3 text-[14px]">
                  <Play size={16} fill="currentColor" /> Начать играть
                </Link>
                <Link to="/bonuses" className="btn-ghost px-5 py-3 text-[14px]">
                  <Gift size={16} /> Забрать бонус
                </Link>
              </div>

              <div className="mt-7 grid max-w-lg grid-cols-3 gap-2.5">
                {[
                  { icon: Users, label: "Аккаунт", value: "1 виртуальный" },
                  { icon: ShieldCheck, label: "RTP", value: "до 99.5%" },
                  { icon: Zap, label: "Пополнение", value: "без лимита" },
                ].map((s) => (
                  <div
                    key={s.label}
                    className="rounded-xl border border-white/[0.07] bg-black/30 px-3 py-2.5 backdrop-blur"
                  >
                    <s.icon size={14} className="mb-1 accent-text" />
                    <p className="text-[10px] uppercase tracking-wider text-white/30">
                      {s.label}
                    </p>
                    <p className="text-[12px] font-bold text-white/80">
                      {s.value}
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>

          <div className="relative hidden lg:block">
            <motion.div
              initial={{ opacity: 0, scale: 0.94, rotate: -2 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="relative"
            >
              <div className="grid grid-cols-2 gap-2.5">
                {popular.slice(0, 4).map((g, i) => (
                  <Link
                    key={g.id}
                    to={`/game/${g.id}`}
                    className={cn(
                      "group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-ink-850/70",
                      i === 0 && "col-span-2",
                    )}
                  >
                    <div
                      className={cn(
                        "relative overflow-hidden",
                        i === 0 ? "aspect-[16/8]" : "aspect-square",
                      )}
                    >
                      <GameArt
                        kind={g.art}
                        accent={g.accent}
                        seed={g.id.length + i}
                        className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-transparent to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-3">
                        <div>
                          <p className="font-display text-[13px] font-bold text-white">
                            {g.name}
                          </p>
                          <p className="text-[10px] text-white/40">
                            {g.nameRu}
                          </p>
                        </div>
                        <span
                          className="num rounded-md px-1.5 py-0.5 text-[11px] sm:text-[9.5px] font-black text-[#04120c]"
                          style={{ background: ACCENTS[g.accent].hex }}
                        >
                          {g.badge ?? "PLAY"}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* QUICK STATS */}
      <section className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[
          {
            label: "Баланс",
            value: formatCoins(balance),
            icon: "🪙",
            tone: "text-gold-300",
            to: "/wallet",
          },
          {
            label: "Уровень",
            value: `${level.level}`,
            sub: `${level.current}/${level.needed} XP`,
            icon: "⭐",
            tone: "text-orchid-300",
            to: "/profile",
          },
          {
            label: "Сыграно игр",
            value: formatCoins(stats.gamesPlayed, { compact: true }),
            sub: `побед ${stats.wins}`,
            icon: "🎯",
            tone: "text-jade-300",
            to: "/stats",
          },
          {
            label: "Лучший выигрыш",
            value: formatCoins(stats.biggestWin, { compact: true }),
            sub: `${formatMultiplier(stats.biggestMultiplier)}`,
            icon: "🏆",
            tone: "text-gold-300",
            to: "/stats",
          },
        ].map((s) => (
          <Link
            key={s.label}
            to={s.to}
            className="surface-2 group flex items-center gap-3 p-3 transition-colors hover:border-white/15"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/[0.04] text-lg">
              {s.icon}
            </span>
            <span className="min-w-0">
              <span className="block text-[10px] uppercase tracking-wider text-white/30">
                {s.label}
              </span>
              <span
                className={cn(
                  "num block truncate font-display text-[16px] font-bold",
                  s.tone,
                )}
              >
                {s.value}
              </span>
              {s.sub && (
                <span className="num block truncate text-[10px] text-white/25">
                  {s.sub}
                </span>
              )}
            </span>
            <ChevronRight
              size={14}
              className="ml-auto shrink-0 text-white/15 transition-transform group-hover:translate-x-0.5 group-hover:text-white/40"
            />
          </Link>
        ))}
      </section>

      <div className="mt-5 grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          {/* POPULAR */}
          <section>
            <SectionHeader
              title="Популярные игры"
              icon={<Flame size={14} />}
              to="/games"
              hint="Выбор игроков LUMEN"
            />
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:gap-3">
              {popular.map((g) => (
                <GameCard key={g.id} game={g} />
              ))}
            </div>
          </section>

          {/* DAILY BONUS */}
          <section className="relative overflow-hidden rounded-2xl border border-gold-400/20 bg-gradient-to-br from-gold-500/[0.12] via-ink-850/80 to-ink-900/80 p-4 sm:p-5">
            <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-gold-400/20 blur-3xl" />
            <div className="relative flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-gold-400/30 bg-gold-400/10 text-2xl">
                  🎁
                </div>
                <div>
                  <p className="font-display text-[15px] font-bold text-white">
                    {canClaim
                      ? "Ежедневный бонус доступен"
                      : "Бонус уже получен"}
                  </p>
                  <p className="mt-0.5 text-[12px] text-white/45">
                    {canClaim
                      ? `Заберите ${formatCoins(dailyReward)} монет · серия ${daily.streak + 1} дн.`
                      : `Серия ${daily.streak} дн. · возвращайтесь завтра`}
                  </p>
                  <div className="mt-2 flex gap-1">
                    {Array.from({ length: 7 }).map((_, i) => (
                      <span
                        key={i}
                        className={cn(
                          "h-1.5 w-6 rounded-full",
                          i < Math.min(7, daily.streak)
                            ? "bg-gold-400"
                            : "bg-white/10",
                        )}
                      />
                    ))}
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={!canClaim}
                onClick={() => {
                  const r = claimDaily();
                  if (r.ok) sfx.jackpot();
                }}
                className={cn(
                  "btn-gold px-5 py-3 text-[13.5px]",
                  !canClaim && "opacity-50",
                )}
              >
                <Gift size={16} />{" "}
                {canClaim ? `Забрать +${formatCoins(dailyReward)}` : "Получено"}
              </button>
            </div>
          </section>

          {/* CATALOG */}
          <section>
            <SectionHeader
              title="Каталог игровых режимов"
              icon={<Dices size={14} />}
              to="/games"
              hint={`${GAMES.length} игр`}
            />
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:gap-3">
              {GAMES.slice(0, 8).map((g) => (
                <GameCard key={g.id} game={g} size="sm" />
              ))}
            </div>
            <Link
              to="/games"
              className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] py-2.5 text-[12.5px] font-semibold text-white/45 transition-colors hover:border-white/15 hover:text-white"
            >
              Открыть весь каталог <ArrowRight size={14} />
            </Link>
          </section>

          {/* FAVORITES */}
          {favoriteGames.length > 0 && (
            <section>
              <SectionHeader
                title="Избранное"
                icon={<Heart size={14} />}
                to="/favorites"
                hint={`${favorites.length} игр`}
              />
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:gap-3">
                {favoriteGames.slice(0, 3).map((g) => (
                  <GameCard key={g.id} game={g} />
                ))}
              </div>
            </section>
          )}

          {/* RECENT */}
          <section>
            <SectionHeader
              title="Недавно сыгранные"
              icon={<History size={14} />}
              to="/history"
              hint={
                recentGames.length ? `${recentGames.length} игр` : "пока пусто"
              }
            />
            {recentGames.length === 0 ? (
              <div className="mt-3 flex items-center gap-3 rounded-xl border border-dashed border-white/[0.08] bg-white/[0.015] p-5">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/[0.04] text-white/25">
                  <History size={17} />
                </div>
                <div>
                  <p className="text-[12.5px] font-semibold text-white/60">
                    Вы ещё не играли
                  </p>
                  <p className="text-[11px] text-white/30">
                    Сыграйте один раунд — игра появится здесь
                  </p>
                </div>
                <Link
                  to="/games"
                  className="btn-soft ml-auto shrink-0 py-1.5 text-[11.5px]"
                >
                  В каталог
                </Link>
              </div>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:gap-3">
                {recentGames.slice(0, 4).map((g) => (
                  <GameCard key={g.id} game={g} size="sm" />
                ))}
              </div>
            )}
          </section>
        </div>

        {/* SIDEBAR RIGHT */}
        <div className="space-y-4">
          {/* LIVE WINS */}
          <section className="surface overflow-hidden">
            <header className="flex items-center justify-between border-b border-white/[0.05] px-4 py-3">
              <h3 className="flex items-center gap-2 font-display text-[11.5px] font-bold uppercase tracking-[0.14em] text-white/50">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-jade-400 opacity-75" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-jade-400" />
                </span>
                Последние выигрыши
              </h3>
              <span className="chip">live</span>
            </header>
            <div className="max-h-[380px] overflow-y-auto">
              {liveWins.map((w) => {
                const game = GAMES_BY_ID[w.gameId];
                if (!game) return null;
                return (
                  <div
                    key={w.id}
                    className="flex items-center gap-2.5 border-b border-white/[0.03] px-3 py-2 last:border-0"
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-ink-700 text-[15px]">
                      {w.avatar}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11.5px] font-semibold text-white/80">
                        {w.player}
                      </p>
                      <p className="truncate text-[10px] text-white/30">
                        {game.name}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="num text-[11.5px] font-bold text-jade-300">
                        +{formatCoins(w.amount, { compact: true })}
                      </p>
                      <p className="num text-[11px] sm:text-[9.5px] text-white/25">
                        {formatMultiplier(w.multiplier)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* LEVEL */}
          <section className="surface p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-[11.5px] font-bold uppercase tracking-[0.14em] text-white/50">
                <TrendingUp size={13} /> Прогресс
              </h3>
              <Link
                to="/achievements"
                className="text-[11px] font-semibold text-white/35 hover:text-white"
              >
                Достижения
              </Link>
            </div>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-white/30">
                  Уровень
                </p>
                <p className="font-display text-3xl font-extrabold text-white">
                  {level.level}
                </p>
              </div>
              <div className="text-right">
                <p className="num text-[11px] text-white/40">
                  {formatCoins(level.current)} / {formatCoins(level.needed)} XP
                </p>
                <p className="text-[10px] text-white/25">
                  до уровня {level.level + 1}
                </p>
              </div>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.07]">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.max(2, level.progress * 100)}%` }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="h-full rounded-full accent-bg"
                style={{ boxShadow: "0 0 14px rgba(var(--accent-rgb),0.7)" }}
              />
            </div>
            <div className="mt-3 space-y-1.5">
              {nextAchievements.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center gap-2 rounded-lg border border-white/[0.05] bg-white/[0.02] px-2 py-1.5"
                >
                  <Trophy size={12} className="text-gold-400/70" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-semibold text-white/65">
                      {a.title}
                    </p>
                    <p className="truncate text-[11px] sm:text-[9.5px] text-white/25">
                      {a.description}
                    </p>
                  </div>
                  <span className="num shrink-0 text-[11px] sm:text-[9.5px] font-bold text-gold-400/70">
                    +{formatCoins(a.reward, { compact: true })}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* LEADERBOARD */}
          <section className="surface overflow-hidden">
            <header className="border-b border-white/[0.05] px-4 py-3">
              <h3 className="flex items-center gap-2 font-display text-[11.5px] font-bold uppercase tracking-[0.14em] text-white/50">
                <Trophy size={13} /> Ваш топ игр
              </h3>
            </header>
            <div className="p-2">
              {leaderboard.length === 0 ? (
                <p className="px-2 py-6 text-center text-[11.5px] text-white/25">
                  Сыграйте в игры, чтобы увидеть статистику
                </p>
              ) : (
                leaderboard.map(({ g, plays }, i) => (
                  <GameRow key={g.id} game={g} rank={i + 1} />
                ))
              )}
            </div>
          </section>

          {/* TRUST */}
          <section className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4">
            <h4 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-white/35">
              Честная игра
            </h4>
            <ul className="space-y-1.5 text-[11px] leading-relaxed text-white/35">
              <li className="flex gap-1.5">
                <ShieldCheck
                  size={12}
                  className="mt-0.5 shrink-0 text-jade-400/70"
                />{" "}
                CSPRNG — криптографический генератор
              </li>
              <li className="flex gap-1.5">
                <ShieldCheck
                  size={12}
                  className="mt-0.5 shrink-0 text-jade-400/70"
                />{" "}
                Защита от двойного списания ставок
              </li>
              <li className="flex gap-1.5">
                <ShieldCheck
                  size={12}
                  className="mt-0.5 shrink-0 text-jade-400/70"
                />{" "}
                Полная история всех операций
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );

  // до 1024px — отдельная мобильная компоновка, десктоп не меняется
  return (
    <>
      <div className="hidden lg:block">{desktop}</div>
      <div className="lg:hidden">
        <MobileHome />
      </div>
    </>
  );
}

function SectionHeader({
  title,
  icon,
  to,
  hint,
}: {
  title: string;
  icon: React.ReactNode;
  to: string;
  hint?: string;
}) {
  return (
    <div className="flex items-end justify-between">
      <div>
        <h2 className="flex items-center gap-2 font-display text-[15.5px] font-extrabold tracking-tight text-white sm:text-[17px]">
          <span className="text-accent">{icon}</span>
          {title}
        </h2>
        {hint && <p className="mt-0.5 text-[11px] text-white/30">{hint}</p>}
      </div>
      <Link
        to={to}
        className="flex shrink-0 items-center gap-1 text-[11.5px] font-semibold text-white/35 transition-colors hover:text-white"
      >
        Все <ChevronRight size={13} />
      </Link>
    </div>
  );

}

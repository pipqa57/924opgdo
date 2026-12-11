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
import { LiveBetsPanel } from "@/components/LiveBets";
import { FaucetCard } from "@/features/wallet/FaucetCard";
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
      <section className="relative mt-3 hidden overflow-hidden rounded-3xl border border-line-strong bg-gradient-to-br from-surface/80 via-surface/70 to-surface lg:block">
        <div className="pointer-events-none absolute inset-0">
          <div
            className="absolute -left-24 -top-32 h-[min(420px,100vw)] w-[min(420px,100vw)] rounded-full opacity-40 blur-[100px]"
            style={{
              background:
                "radial-gradient(circle, rgba(var(--brand-rgb),0.5), transparent 70%)",
            }}
          />
          <div className="absolute -right-20 top-0 h-[min(380px,100vw)] w-[min(380px,100vw)] rounded-full bg-brand/20 opacity-50 blur-[110px]" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(6,9,8,0.95)_0%,rgba(6,9,8,0.4)_55%,transparent_100%)]" />
        </div>

        <div className="relative grid gap-6 p-5 sm:p-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:p-10">
          <div>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <span className="chip border-brand/25 bg-brand/10 text-brand">
                <Sparkles size={11} /> 15 игровых режимов · виртуальная валюта
              </span>
              <h1 className="mt-4 max-w-xl font-display text-h1 font-extrabold leading-[1.05] tracking-tight text-text-1 sm:text-display lg:text-body">
                Играйте <span className="text-gradient-brand">свободно</span>.
                <br />
                Выигрывайте <span className="text-gradient-brand">красиво</span>.
              </h1>
              <p className="mt-3 max-w-md text-body leading-relaxed text-text-2 sm:text-body">
                Премиальная виртуальная casino-платформа. Plinko, Rocket, слоты,
                покерные столы — всё на честной математике и криптографически
                стойком ГСЧ. Без реальных ставок.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <Link to="/games" className="btn-brand px-5 py-3 text-body">
                  <Play size={16} fill="currentColor" /> Начать играть
                </Link>
                <Link to="/bonuses" className="btn-line px-5 py-3 text-body">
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
                    className="rounded-xl border border-line-strong bg-black/30 px-3 py-2.5 backdrop-blur"
                  >
                    <s.icon size={14} className="mb-1 text-brand" />
                    <p className="text-caption uppercase tracking-wider text-text-3">
                      {s.label}
                    </p>
                    <p className="text-body-sm font-bold text-text-1">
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
                      "group relative overflow-hidden rounded-2xl border border-line-strong bg-surface/70",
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
                      <div className="absolute inset-0 bg-gradient-to-t from-surface via-transparent to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-3">
                        <div>
                          <p className="font-display text-body font-bold text-text-1">
                            {g.name}
                          </p>
                          <p className="text-caption text-text-3">
                            {g.nameRu}
                          </p>
                        </div>
                        <span
                          className="num rounded-md px-1.5 py-0.5 text-caption sm:text-caption font-black text-[color:var(--bg-base)]"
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
            tone: "text-money",
            to: "/wallet",
          },
          {
            label: "Уровень",
            value: `${level.level}`,
            sub: `${level.current}/${level.needed} XP`,
            icon: "⭐",
            tone: "text-brand",
            to: "/profile",
          },
          {
            label: "Сыграно игр",
            value: formatCoins(stats.gamesPlayed, { compact: true }),
            sub: `побед ${stats.wins}`,
            icon: "🎯",
            tone: "text-win",
            to: "/stats",
          },
          {
            label: "Лучший выигрыш",
            value: formatCoins(stats.biggestWin, { compact: true }),
            sub: `${formatMultiplier(stats.biggestMultiplier)}`,
            icon: "🏆",
            tone: "text-money",
            to: "/stats",
          },
        ].map((s) => (
          <Link
            key={s.label}
            to={s.to}
            className="surface-2 group flex items-center gap-3 p-3 transition-colors hover:border-line-strong"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-overlay text-lg">
              {s.icon}
            </span>
            <span className="min-w-0">
              <span className="block text-caption uppercase tracking-wider text-text-3">
                {s.label}
              </span>
              <span
                className={cn(
                  "num block truncate font-display text-title font-bold",
                  s.tone,
                )}
              >
                {s.value}
              </span>
              {s.sub && (
                <span className="num block truncate text-caption text-text-3">
                  {s.sub}
                </span>
              )}
            </span>
            <ChevronRight
              size={14}
              className="ml-auto shrink-0 text-text-3 transition-transform group-hover:translate-x-0.5 group-hover:text-text-3"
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
          <section className="relative overflow-hidden rounded-2xl border border-money/20 bg-gradient-to-br from-money/[0.12] via-surface/80 to-surface/80 p-4 sm:p-5">
            <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-money/20 blur-3xl" />
            <div className="relative flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-money/30 bg-money/10 text-2xl">
                  🎁
                </div>
                <div>
                  <p className="font-display text-body font-bold text-text-1">
                    {canClaim
                      ? "Ежедневный бонус доступен"
                      : "Бонус уже получен"}
                  </p>
                  <p className="mt-0.5 text-body-sm text-text-2">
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
                            ? "bg-money"
                            : "bg-overlay",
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
                  "btn-win px-5 py-3 text-body",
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
              className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-line-strong bg-overlay py-2.5 text-body-sm font-semibold text-text-2 transition-colors hover:border-line-strong hover:text-text-1"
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
              <div className="mt-3 flex items-center gap-3 rounded-xl border border-dashed border-line-strong bg-overlay p-5">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-overlay text-text-3">
                  <History size={17} />
                </div>
                <div>
                  <p className="text-body-sm font-semibold text-text-2">
                    Вы ещё не играли
                  </p>
                  <p className="text-caption text-text-3">
                    Сыграйте один раунд — игра появится здесь
                  </p>
                </div>
                <Link
                  to="/games"
                  className="btn-quiet ml-auto shrink-0 py-1.5 text-body-sm"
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
          {/* LIVE BETS — единый поток ставок, общий с тикером в шапке */}
          <FaucetCard />
          <LiveBetsPanel limit={14} />

          {/* LEVEL */}
          <section className="surface p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-body-sm font-bold uppercase tracking-[0.14em] text-text-2">
                <TrendingUp size={13} /> Прогресс
              </h3>
              <Link
                to="/achievements"
                className="text-caption font-semibold text-text-3 hover:text-text-1"
              >
                Достижения
              </Link>
            </div>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-caption uppercase tracking-wider text-text-3">
                  Уровень
                </p>
                <p className="font-display text-3xl font-extrabold text-text-1">
                  {level.level}
                </p>
              </div>
              <div className="text-right">
                <p className="num text-caption text-text-3">
                  {formatCoins(level.current)} / {formatCoins(level.needed)} XP
                </p>
                <p className="text-caption text-text-3">
                  до уровня {level.level + 1}
                </p>
              </div>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-overlay">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.max(2, level.progress * 100)}%` }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="h-full rounded-full bg-brand"
                style={{ boxShadow: "0 0 14px rgba(var(--brand-rgb),0.7)" }}
              />
            </div>
            <div className="mt-3 space-y-1.5">
              {nextAchievements.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center gap-2 rounded-lg border border-line-strong bg-overlay px-2 py-1.5"
                >
                  <Trophy size={12} className="text-money/70" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-caption font-semibold text-text-2">
                      {a.title}
                    </p>
                    <p className="truncate text-caption sm:text-caption text-text-3">
                      {a.description}
                    </p>
                  </div>
                  <span className="num shrink-0 text-caption sm:text-caption font-bold text-money/70">
                    +{formatCoins(a.reward, { compact: true })}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* LEADERBOARD */}
          <section className="surface overflow-hidden">
            <header className="border-b border-line-strong px-4 py-3">
              <h3 className="flex items-center gap-2 font-display text-body-sm font-bold uppercase tracking-[0.14em] text-text-2">
                <Trophy size={13} /> Ваш топ игр
              </h3>
            </header>
            <div className="p-2">
              {leaderboard.length === 0 ? (
                <p className="px-2 py-6 text-center text-body-sm text-text-3">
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
          <section className="rounded-2xl border border-line-strong bg-overlay p-4">
            <h4 className="mb-2 text-caption font-bold uppercase tracking-wider text-text-3">
              Честная игра
            </h4>
            <ul className="space-y-1.5 text-caption leading-relaxed text-text-3">
              <li className="flex gap-1.5">
                <ShieldCheck
                  size={12}
                  className="mt-0.5 shrink-0 text-win/70"
                />{" "}
                CSPRNG — криптографический генератор
              </li>
              <li className="flex gap-1.5">
                <ShieldCheck
                  size={12}
                  className="mt-0.5 shrink-0 text-win/70"
                />{" "}
                Защита от двойного списания ставок
              </li>
              <li className="flex gap-1.5">
                <ShieldCheck
                  size={12}
                  className="mt-0.5 shrink-0 text-win/70"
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
        <h2 className="flex items-center gap-2 font-display text-title font-extrabold tracking-tight text-text-1 sm:text-title">
          <span className="text-brand">{icon}</span>
          {title}
        </h2>
        {hint && <p className="mt-0.5 text-caption text-text-3">{hint}</p>}
      </div>
      <Link
        to={to}
        className="flex shrink-0 items-center gap-1 text-body-sm font-semibold text-text-3 transition-colors hover:text-text-1"
      >
        Все <ChevronRight size={13} />
      </Link>
    </div>
  );

}

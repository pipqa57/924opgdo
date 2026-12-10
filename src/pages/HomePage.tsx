import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ChevronRight,
  Dices,
  Flame,
  Gift,
  Heart,
  History,
  Play,
  Plus,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Trophy,
  Zap,
} from "lucide-react";
import { GAMES, GAMES_BY_ID } from "@/data/games";
import { GameCard, GameRow } from "@/components/GameCard";
import { MobileHome } from "@/components/MobileHome";
import { GameArt } from "@/components/GameArt";
import { useStore } from "@/store/store";
import { cn, formatCoins, formatMultiplier } from "@/lib/format";
import { randomFloat, randomInt, pick } from "@/lib/rng";
import { levelFromXp, ACHIEVEMENTS } from "@/data/achievements";
import { ACCENTS } from "@/lib/theme";
import { sfx } from "@/lib/sound";
import { DepositModal } from "@/features/wallet/DepositModal";
import { ProgressBar, Reveal } from "@/components/ui";

const PLAYERS = [
  "NeonWolf", "Astra", "LuckyOrel", "Kryptos", "Максим", "V1rtuoso",
  "SilverFox", "Nika", "ZeroCool", "Aurum", "Сокол", "Jade",
];
const AVATARS = ["🦊", "🐺", "🦁", "🐉", "🦉", "🐯", "🦅", "🐼", "🐸", "🦈"];

interface LiveWin {
  id: number;
  player: string;
  avatar: string;
  gameId: string;
  multiplier: number;
  amount: number;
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
  const hideBalance = useStore((s) => s.settings.hideBalance);
  const liveWins = useLiveWins();
  const [depositOpen, setDepositOpen] = useState(false);

  const level = useMemo(() => levelFromXp(xp), [xp]);
  const favoriteGames = GAMES.filter((g) => favorites.includes(g.id)).slice(0, 6);
  const recentGames = recent.map((id) => GAMES_BY_ID[id]).filter(Boolean);
  const popular = useMemo(
    () =>
      [...GAMES]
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
        .map((x) => x.g),
    [stats.perGame],
  );

  const leaderboard = useMemo(
    () =>
      [...GAMES]
        .map((g) => ({ g, plays: stats.perGame[g.id]?.plays ?? 0 }))
        .filter((x) => x.plays > 0)
        .sort((a, b) => b.plays - a.plays)
        .slice(0, 5),
    [stats.perGame],
  );

  const nextAchievements = ACHIEVEMENTS.filter((a) => !achievements[a.id]).slice(0, 3);
  const heroGame = popular[0] ?? GAMES[0];

  const desktop = (
    <div className="mx-auto max-w-[1500px] px-5 pb-12">
      {/* ═════════ HERO ═════════ */}
      <section className="relative mt-4 overflow-hidden rounded-3xl border border-white/[0.08] shadow-e3">
        <div className="pointer-events-none absolute inset-0">
          <div
            className="absolute inset-0 opacity-90"
            style={{
              background:
                "radial-gradient(120% 120% at 8% 0%, rgba(var(--accent-rgb),0.22), transparent 55%), radial-gradient(80% 90% at 92% 10%, rgba(var(--orchid-rgb),0.2), transparent 58%), linear-gradient(160deg, #12162300, #0a0c13 60%, #080a10 100%)",
            }}
          />
          <div className="absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full bg-accent/[0.14] blur-[110px]" />
          <div className="absolute inset-0 bg-[linear-gradient(100deg,rgba(6,8,13,0.94)_0%,rgba(6,8,13,0.55)_46%,transparent_72%)]" />
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
        </div>

        <div className="relative grid gap-8 p-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:p-10">
          <div>
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="chip-accent">
                <Sparkles size={11} /> {GAMES.length} режимов · виртуальная валюта
              </span>
              <h1 className="mt-4 max-w-xl font-display text-[38px] font-extrabold leading-[1.03] tracking-tight text-white sm:text-[46px] lg:text-[52px]">
                Играйте <span className="text-gradient-jade">свободно</span>.
                <br />
                Выигрывайте <span className="text-gradient-gold">красиво</span>.
              </h1>
              <p className="mt-3.5 max-w-md text-[14px] leading-relaxed text-white/45">
                Премиальная платформа виртуальных игр. Plinko, Rocket, слоты и
                покерные столы — прозрачная математика, честный ГСЧ, мгновенные
                выплаты в монетах.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <Link to={`/game/${heroGame.id}`} className="btn-primary px-5 py-3 text-[14px]">
                  <Play size={16} fill="currentColor" /> Играть в {heroGame.name}
                </Link>
                <Link to="/games" className="btn-ghost px-5 py-3 text-[14px]">
                  Каталог игр <ArrowRight size={15} />
                </Link>
              </div>

              <div className="mt-7 flex flex-wrap gap-2">
                {[
                  { icon: ShieldCheck, label: "RTP до 99%" },
                  { icon: Zap, label: "Мгновенные раунды" },
                  { icon: Trophy, label: `${ACHIEVEMENTS.length} достижений` },
                ].map((s) => (
                  <span key={s.label} className="chip py-1.5">
                    <s.icon size={12} className="text-accent" /> {s.label}
                  </span>
                ))}
              </div>
            </motion.div>
          </div>

          {/* витрина игр */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="hidden lg:block"
          >
            <div className="grid grid-cols-3 grid-rows-2 gap-2.5">
              {popular.slice(0, 5).map((g, i) => (
                <Link
                  key={g.id}
                  to={`/game/${g.id}`}
                  className={cn(
                    "group relative overflow-hidden rounded-xl border border-white/[0.1] bg-ink-850/70 shadow-e2 transition-transform duration-300 hover:-translate-y-1",
                    i === 0 && "col-span-2 row-span-2",
                  )}
                >
                  <div className={cn("relative h-full w-full", i === 0 ? "min-h-[196px]" : "min-h-[92px]")}>
                    <GameArt
                      kind={g.art}
                      accent={g.accent}
                      seed={g.id.length + i}
                      className="h-full w-full transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#05070c] via-transparent to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3">
                      <div className="min-w-0">
                        <p className="truncate font-display text-[13px] font-extrabold text-white">
                          {g.name}
                        </p>
                        <p className="truncate text-[10px] text-white/40">{g.tagline}</p>
                      </div>
                      <span
                        className="num shrink-0 rounded-md px-1.5 py-0.5 text-[9.5px] font-black text-[#04120c]"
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
      </section>

      {/* ═════════ ВЕРХНЯЯ ПАНЕЛЬ: БАЛАНС / БОНУС / УРОВЕНЬ ═════════ */}
      <div className="mt-4 grid gap-3 lg:grid-cols-[1.15fr_1fr_1fr]">
        <div
          className="edge-light relative overflow-hidden rounded-2xl border border-white/[0.09] p-5 shadow-e3"
          style={{
            background:
              "radial-gradient(120% 130% at 100% 0%, rgba(var(--accent-rgb),0.18), transparent 55%), linear-gradient(160deg, #151a28 0%, #0c0e16 100%)",
          }}
        >
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">
            Ваш баланс
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="num font-display text-[34px] font-extrabold leading-none tracking-tight text-white">
              {hideBalance ? "••••••" : formatCoins(balance)}
            </span>
            <span className="rounded-md bg-gold-400/15 px-1.5 py-0.5 text-[10px] font-black text-gold-300">
              LMN
            </span>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => {
                sfx.chip();
                setDepositOpen(true);
              }}
              className="btn-primary flex-1 py-2.5 text-[13px]"
              aria-label="Пополнить виртуальный баланс"
            >
              <Plus size={15} strokeWidth={2.8} /> Пополнить
            </button>
            <Link to="/wallet" className="btn-ghost px-3.5 py-2.5 text-[13px]">
              Кошелёк
            </Link>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-gold-400/25 bg-gradient-to-br from-gold-400/[0.12] via-ink-850/70 to-ink-900/70 p-5 shadow-e2">
          <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gold-400/20 blur-3xl" />
          <div className="relative flex items-start justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-gold-300/80">
                Бонус дня
              </p>
              <p className="num mt-2 font-display text-[26px] font-extrabold leading-none text-white">
                +{formatCoins(dailyReward)}
              </p>
              <p className="mt-1.5 text-[11.5px] text-white/45">
                {canClaim ? `Серия ${daily.streak + 1} дн. · заберите сейчас` : `Серия ${daily.streak} дн.`}
              </p>
            </div>
            <span className="grid h-11 w-11 place-items-center rounded-lg border border-gold-400/30 bg-gold-400/12 text-gold-300">
              <Gift size={20} />
            </span>
          </div>
          <div className="relative mt-3 flex gap-1">
            {Array.from({ length: 7 }).map((_, i) => (
              <span
                key={i}
                className={cn(
                  "h-1.5 flex-1 rounded-full",
                  i < Math.min(7, daily.streak) ? "bg-gold-400" : "bg-white/10",
                )}
              />
            ))}
          </div>
          <button
            type="button"
            disabled={!canClaim}
            onClick={() => {
              const r = claimDaily();
              if (r.ok) sfx.jackpot();
            }}
            className={cn("btn-gold mt-3.5 w-full py-2.5 text-[13px]", !canClaim && "opacity-50")}
          >
            {canClaim ? "Забрать бонус" : "Уже получен"}
          </button>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-panel p-5 shadow-e2">
          <div className="flex items-start justify-between">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">
              Уровень
            </p>
            <Link to="/achievements" className="text-[11px] font-semibold text-accent hover:text-white">
              Награды
            </Link>
          </div>
          <div className="mt-2 flex items-end justify-between">
            <span className="font-display text-[30px] font-extrabold leading-none text-white">
              {level.level}
            </span>
            <span className="num text-[11px] text-white/40">
              {level.current} / {level.needed} XP
            </span>
          </div>
          <ProgressBar value={level.progress} className="mt-3" height={7} />
          <div className="mt-3.5 space-y-1.5">
            {nextAchievements.slice(0, 2).map((a) => (
              <div key={a.id} className="flex items-center gap-2 rounded-md bg-white/[0.03] px-2 py-1.5">
                <Trophy size={11} className="shrink-0 text-gold-400/70" />
                <p className="min-w-0 flex-1 truncate text-[11px] font-medium text-white/60">
                  {a.title}
                </p>
                <span className="num shrink-0 text-[10px] font-bold text-gold-400/80">
                  +{formatCoins(a.reward, { compact: true })}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1fr)_344px]">
        <div className="space-y-7">
          {/* ───── ПОПУЛЯРНЫЕ ИГРЫ ───── */}
          <Reveal>
            <section>
              <SectionHeader
                title="Популярные игры"
                icon={<Flame size={15} />}
                to="/games"
                hint="Выбор игроков LUMEN"
              />
              <div className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {popular.map((g) => (
                  <GameCard key={g.id} game={g} />
                ))}
              </div>
            </section>
          </Reveal>

          {/* ───── КАТАЛОГ ───── */}
          <Reveal>
            <section>
              <SectionHeader
                title="Каталог игровых режимов"
                icon={<Dices size={15} />}
                to="/games"
                hint={`${GAMES.length} игр · originals, слоты, столы`}
              />
              <div className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {GAMES.slice(0, 8).map((g) => (
                  <GameCard key={g.id} game={g} size="sm" />
                ))}
              </div>
              <Link
                to="/games"
                className="mt-3.5 flex items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.02] py-3 text-[12.5px] font-semibold text-white/50 transition-colors hover:border-white/[0.16] hover:text-white"
              >
                Открыть весь каталог <ArrowRight size={14} />
              </Link>
            </section>
          </Reveal>

          {/* ───── ИЗБРАННОЕ ───── */}
          {favoriteGames.length > 0 && (
            <Reveal>
              <section>
                <SectionHeader
                  title="Избранное"
                  icon={<Heart size={15} />}
                  to="/favorites"
                  hint={`${favorites.length} игр`}
                />
                <div className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {favoriteGames.slice(0, 3).map((g) => (
                    <GameCard key={g.id} game={g} />
                  ))}
                </div>
              </section>
            </Reveal>
          )}

          {/* ───── НЕДАВНО ───── */}
          <Reveal>
            <section>
              <SectionHeader
                title="Недавно сыгранные"
                icon={<History size={15} />}
                to="/history"
                hint={recentGames.length ? `${recentGames.length} игр` : "пока пусто"}
              />
              {recentGames.length === 0 ? (
                <div className="mt-3.5 flex items-center gap-4 rounded-xl border border-dashed border-white/[0.1] bg-white/[0.015] p-5">
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-white/[0.04] text-white/25">
                    <History size={18} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-white/65">Вы ещё не играли</p>
                    <p className="text-[11.5px] text-white/30">
                      Сыграйте один раунд — игра появится здесь
                    </p>
                  </div>
                  <Link to="/games" className="btn-soft ml-auto shrink-0 py-2 text-[12px]">
                    В каталог
                  </Link>
                </div>
              ) : (
                <div className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {recentGames.slice(0, 4).map((g) => (
                    <GameCard key={g.id} game={g} size="sm" />
                  ))}
                </div>
              )}
            </section>
          </Reveal>
        </div>

        {/* ───── ПРАВАЯ КОЛОНКА ───── */}
        <div className="space-y-4">
          <section className="surface overflow-hidden">
            <header className="flex items-center justify-between border-b border-white/[0.055] px-4 py-3">
              <h3 className="flex items-center gap-2 font-display text-[11px] font-extrabold uppercase tracking-[0.15em] text-white/55">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-jade-400 opacity-75" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-jade-400" />
                </span>
                Последние выигрыши
              </h3>
              <span className="chip py-0.5 text-[9.5px]">live</span>
            </header>
            <div className="max-h-[392px] overflow-y-auto">
              {liveWins.map((w) => {
                const game = GAMES_BY_ID[w.gameId];
                if (!game) return null;
                return (
                  <div
                    key={w.id}
                    className="flex items-center gap-2.5 border-b border-white/[0.035] px-3 py-2.5 last:border-0"
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-ink-700 text-[14px]">
                      {w.avatar}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11.5px] font-semibold text-white/80">
                        {w.player}
                      </p>
                      <p className="truncate text-[10px] text-white/30">{game.name}</p>
                    </div>
                    <div className="text-right">
                      <p className="num text-[11.5px] font-bold text-jade-300">
                        +{formatCoins(w.amount, { compact: true })}
                      </p>
                      <p className="num text-[9.5px] text-white/25">
                        {formatMultiplier(w.multiplier)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="surface overflow-hidden">
            <header className="border-b border-white/[0.055] px-4 py-3">
              <h3 className="flex items-center gap-2 font-display text-[11px] font-extrabold uppercase tracking-[0.15em] text-white/55">
                <TrendingUp size={13} /> Ваш топ игр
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

          <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
            <h4 className="mb-2.5 flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.15em] text-white/40">
              <ShieldCheck size={12} className="text-jade-400/80" /> Честная игра
            </h4>
            <ul className="space-y-1.5 text-[11px] leading-relaxed text-white/35">
              <li>• CSPRNG — криптографический генератор</li>
              <li>• Защита от двойного списания ставок</li>
              <li>• Полная история всех операций</li>
            </ul>
          </section>
        </div>
      </div>

      <DepositModal open={depositOpen} onClose={() => setDepositOpen(false)} />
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
    <div className="section-head">
      <div>
        <h2 className="section-title">
          <span className="grid h-6 w-6 place-items-center rounded-md bg-accent/10 text-accent">
            {icon}
          </span>
          {title}
        </h2>
        {hint && <p className="mt-1 text-[11px] text-white/30">{hint}</p>}
      </div>
      <Link to={to} className="section-link">
        Все <ChevronRight size={13} />
      </Link>
    </div>
  );
}

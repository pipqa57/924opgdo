import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ChevronRight,
  Clock3,
  Flame,
  Gift,
  Heart,
  History as HistoryIcon,
  Sparkles,
  Trophy,
  TrendingUp,
} from "lucide-react";
import { CATALOG_GAMES, GAMES, GAMES_BY_ID, SLOT_GAMES } from "@/data/games";
import type { GameCategory, GameMeta } from "@/types";
import { GameCard } from "@/components/GameCard";
import { GameArt } from "@/components/GameArt";
import { useStore } from "@/store/store";
import { cn, formatCoins, formatMultiplier } from "@/lib/format";
import { levelFromXp, ACHIEVEMENTS } from "@/data/achievements";
import { sfx } from "@/lib/sound";
import { LiveBetsPanel } from "@/components/LiveBets";
import { Button } from "@/components/ui/Button";
import { SectionHeader } from "@/components/ui/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Money, CoinIcon } from "@/components/ui/Money";

/**
 * Главная страница — одна адаптивная компоновка (MobileHome удалён).
 *
 * Принцип: сверху короткое приветствие и награды, дальше — горизонтальные
 * ряды игр, справа на широком экране — живая лента. Никакого hero-слогана,
 * «каталога режимов» и плиток статистики: они дублировали каталог и профиль.
 */

const FILTERS: Array<{ value: GameCategory | "all"; label: string }> = [
  { value: "all", label: "Все" },
  { value: "originals", label: "Originals" },
  { value: "slots", label: "Слоты" },
  { value: "table", label: "Столы" },
];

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
  const profile = useStore((s) => s.profile);
  // Фильтр категорий — состояние экрана, а не глобального стора:
  // иначе он протекал бы в каталог и портил сохранённую сессию.
  const [category, setCategory] = useState<GameCategory | "all">("all");

  const level = useMemo(() => levelFromXp(xp), [xp]);

  const popular = useMemo(
    () =>
      [...CATALOG_GAMES]
        .map((g) => ({
          g,
          score:
            (stats.perGame[g.id]?.plays ?? 0) +
            (g.badge === "Хит" ? 40 : 0) +
            (g.badge === "Топ" ? 25 : 0) +
            (g.category === "originals" ? 12 : 0),
        }))
        .sort((a, b) => b.score - a.score)
        .map((x) => x.g),
    [stats.perGame],
  );

  const byCategory = useMemo(() => {
    const pick = (fn: (g: GameMeta) => boolean) => CATALOG_GAMES.filter(fn);
    return {
      originals: pick((g) => g.category === "originals"),
      // Слоты — один пункт: внутри шесть автоматов, а не шесть «игр».
      slots: pick((g) => g.id === "slots"),
      table: pick((g) => g.category === "table"),
      slotMachines: GAMES.filter((g) => g.family === "slots"),
    };
  }, []);

  const recentGames = recent.map((id) => GAMES_BY_ID[id]).filter(Boolean);
  const favoriteGames = GAMES.filter((g) => favorites.includes(g.id));

  const filtered = useMemo(() => {
    if (category === "all") return popular.slice(0, 8);
    return CATALOG_GAMES.filter((g) => g.category === category);
  }, [category, popular]);

  const nextAchievement = ACHIEVEMENTS.find((a) => !achievements[a.id]);
  const lastBet = useStore((s) => s.bets[0]);

  const claim = () => {
    const res = claimDaily();
    if (res.ok) sfx.jackpot();
  };

  return (
    <div className="mx-auto max-w-[1500px] px-3 pb-10 sm:px-5">
      {/* ── приветствие ── */}
      <section className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-md border border-line-subtle bg-surface px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-sm bg-raised text-h3">
            {profile.avatar}
          </span>
          <div className="min-w-0">
            <p className="truncate text-title font-bold text-text-1">
              Привет, {profile.nickname}
            </p>
            <p className="num mt-0.5 text-body-sm text-text-2">
              Уровень {level.level} · {level.current}/{level.needed} XP
            </p>
          </div>
          <div className="ml-2 hidden h-1.5 w-24 overflow-hidden rounded-full bg-raised sm:block">
            <div
              className="h-full rounded-full bg-brand"
              style={{ width: `${Math.max(3, level.progress * 100)}%` }}
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="num flex items-center gap-1.5 rounded-sm border border-line-subtle bg-raised px-2.5 py-1.5 text-body-sm font-bold text-text-1">
            <CoinIcon size={16} />
            {formatCoins(balance)}
          </span>
          <Link to="/wallet" className="text-body-sm font-semibold text-brand">
            Кошелёк
          </Link>
        </div>
      </section>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_336px]">
        <div className="min-w-0 space-y-6">
          {/* ── награды: бонус дня + ближайшее достижение ── */}
          <section className="grid gap-3 sm:grid-cols-2">
            <div className="relative overflow-hidden rounded-md border border-money/30 bg-money/10 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="flex items-center gap-1.5 text-caption font-semibold uppercase tracking-[0.08em] text-money">
                    <Gift size={13} /> Бонус дня
                  </p>
                  <p className="num mt-1.5 text-h2 font-bold text-text-1">
                    {formatCoins(dailyReward)}
                  </p>
                  <p className="mt-0.5 text-body-sm text-text-2">
                    {canClaim
                      ? `Серия ${daily.streak + 1} дн. · заберите сейчас`
                      : `Получено · серия ${daily.streak} дн.`}
                  </p>
                </div>
                <div className="flex gap-1">
                  {Array.from({ length: 7 }).map((_, i) => (
                    <span
                      key={i}
                      className={cn(
                        "h-8 w-1.5 rounded-full",
                        i < Math.min(7, daily.streak) ? "bg-money" : "bg-line-strong",
                      )}
                    />
                  ))}
                </div>
              </div>
              <Button
                variant={canClaim ? "success" : "secondary"}
                size="sm"
                className="mt-3"
                disabled={!canClaim}
                onClick={claim}
              >
                {canClaim ? "Забрать бонус" : "Получено"}
              </Button>
            </div>

            <Link
              to="/achievements"
              className="rounded-md border border-line-subtle bg-surface p-4 transition-colors hover:border-line-strong"
            >
              <p className="flex items-center gap-1.5 text-caption font-semibold uppercase tracking-[0.08em] text-text-3">
                <Trophy size={13} /> Ближайшая награда
              </p>
              {nextAchievement ? (
                <>
                  <p className="mt-1.5 truncate text-title font-bold text-text-1">
                    {nextAchievement.title}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-body-sm text-text-2">
                    {nextAchievement.description}
                  </p>
                  <p className="mt-2 flex items-center gap-1.5 text-body-sm font-semibold text-money">
                    <CoinIcon size={14} />+{formatCoins(nextAchievement.reward)}
                  </p>
                </>
              ) : (
                <p className="mt-2 text-body-sm text-text-2">
                  Все достижения открыты. Отличная работа!
                </p>
              )}
            </Link>
          </section>

          {/* ── чипы категорий ── */}
          <section>
            <div className="scrollbar-none -mx-1 flex gap-1.5 overflow-x-auto px-1">
              {FILTERS.map((f) => {
                const active = category === f.value;
                return (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => {
                      sfx.click();
                      setCategory(f.value);
                    }}
                    aria-pressed={active}
                    className={cn(
                      "tap shrink-0 rounded-full border px-3.5 py-1.5 text-body-sm font-semibold transition-colors",
                      active
                        ? "border-brand/50 bg-brand/15 text-brand"
                        : "border-line-subtle bg-surface text-text-2 hover:border-line-strong hover:text-text-1",
                    )}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-3">
              <SectionHeader
                title={category === "all" ? "Популярно сейчас" : "Выбор категории"}
                subtitle={
                  category === "all"
                    ? "Самое играемое на этой неделе"
                    : `${filtered.length} игр в категории`
                }
                action={
                  <Link
                    to="/games"
                    className="flex items-center gap-1 text-body-sm font-semibold text-text-3 hover:text-text-1"
                  >
                    Все игры <ChevronRight size={13} />
                  </Link>
                }
              />
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                {filtered.map((g) => (
                  <GameCard key={g.id} game={g} size="sm" />
                ))}
              </div>
            </div>
          </section>

          {/* ── горизонтальные ряды ── */}
          <GameRow
            title="Originals"
            subtitle="Проверяемая честность в каждом раунде"
            icon={<Sparkles size={14} />}
            games={byCategory.originals}
          />
          <GameRow
            title="Слоты"
            subtitle={`${byCategory.slotMachines.length} автоматов · выберите автомат внутри`}
            icon={<Flame size={14} />}
            games={byCategory.slots}
            href="/slots"
          />
          <GameRow
            title="Настольные"
            subtitle="Блэкджек и баккара — разные правила и решения"
            icon={<TrendingUp size={14} />}
            games={byCategory.table}
          />

          <section>
            <SectionHeader
              title={
                <span className="flex items-center gap-2">
                  <span className="text-brand">
                    <HistoryIcon size={14} />
                  </span>
                  Продолжить
                </span>
              }
              subtitle={
                recentGames.length
                  ? "Последние игры этой сессии"
                  : "Сыграйте раунд — игра появится здесь"
              }
              action={
                <Link
                  to="/history"
                  className="flex items-center gap-1 text-body-sm font-semibold text-text-3 hover:text-text-1"
                >
                  История <ChevronRight size={13} />
                </Link>
              }
            />
            {recentGames.length === 0 ? (
              <div className="mt-3 flex items-center justify-between gap-3 rounded-md border border-dashed border-line-strong bg-surface p-4">
                <div>
                  <p className="text-body font-semibold text-text-1">
                    Пока пусто
                  </p>
                  <p className="mt-0.5 text-body-sm text-text-2">
                    Выберите игру выше — она появится в этом ряду
                  </p>
                </div>
                <Link
                  to="/games"
                  className="btn-line shrink-0 px-3 py-2 text-body-sm"
                >
                  В каталог
                </Link>
              </div>
            ) : (
              <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1">
                {recentGames.slice(0, 6).map((g) => (
                  <Link
                    key={g.id}
                    to={`/game/${g.id}`}
                    onClick={() => sfx.click()}
                    className="group w-36 shrink-0 overflow-hidden rounded-md border border-line-subtle bg-surface transition-colors hover:border-line-strong"
                  >
                    <span className="relative block aspect-[16/10] overflow-hidden">
                      <GameArt
                        kind={g.art}
                        accent={g.accent}
                        seed={g.id.length}
                        className="h-full w-full"
                      />
                    </span>
                    <span className="block px-2.5 py-2">
                      <span className="block truncate text-body-sm font-semibold text-text-1">
                        {g.name}
                      </span>
                      <span className="block truncate text-caption text-text-3">
                        {recent[0] === g.id ? "последняя игра" : "в избранном"}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {favoriteGames.length > 0 && (
            <GameRow
              title="Избранное"
              subtitle={`${favoriteGames.length} игр`}
              icon={<Heart size={14} />}
              games={favoriteGames}
            />
          )}
        </div>

        {/* ── правая колонка ── */}
        <aside className="space-y-4">
          <LiveBetsPanel limit={14} />

          <section className="rounded-md border border-line-subtle bg-surface p-4">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-caption font-semibold uppercase tracking-[0.08em] text-text-3">
                <TrendingUp size={13} /> Ваш прогресс
              </h3>
              <Link
                to="/stats"
                className="text-body-sm font-semibold text-text-3 hover:text-text-1"
              >
                Статистика
              </Link>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <p className="label">Сыграно</p>
                <p className="num mt-0.5 text-h3 font-bold text-text-1">
                  {formatCoins(stats.gamesPlayed, { compact: true })}
                </p>
              </div>
              <div>
                <p className="label">Лучший выигрыш</p>
                <p className="num mt-0.5 text-h3 font-bold text-money">
                  {formatCoins(stats.biggestWin, { compact: true })}
                </p>
              </div>
              <div>
                <p className="label">Побед</p>
                <p className="num mt-0.5 text-h3 font-bold text-win">
                  {formatCoins(stats.wins)}
                </p>
              </div>
              <div>
                <p className="label">Макс. множитель</p>
                <p className="num mt-0.5 text-h3 font-bold text-text-1">
                  {formatMultiplier(stats.biggestMultiplier)}
                </p>
              </div>
            </div>
            {lastBet && (
              <div className="mt-3 flex items-center justify-between rounded-sm border border-line-subtle bg-raised px-2.5 py-2">
                <span className="flex items-center gap-1.5 text-caption text-text-2">
                  <Clock3 size={12} /> Последний раунд
                </span>
                <Money
                  value={lastBet.payout - lastBet.stake}
                  signed
                  tone={lastBet.payout >= lastBet.stake ? "win" : "loss"}
                  compact
                  className="text-body-sm"
                />
              </div>
            )}
          </section>

          <section className="rounded-md border border-line-subtle bg-surface p-4">
            <h3 className="text-caption font-semibold uppercase tracking-[0.08em] text-text-3">
              Честная игра
            </h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Badge tone="brand" dot>
                CSPRNG
              </Badge>
              <Badge tone="neutral">SHA-256</Badge>
              <Badge tone="neutral">HMAC</Badge>
              <Badge tone="info">nonce</Badge>
            </div>
            <p className="mt-2.5 text-body-sm leading-relaxed text-text-2">
              Исход раунда фиксируется хешем до ставки и раскрывается после —
              подменить результат невозможно.
            </p>
            <Link
              to="/wallet"
              className="mt-2 inline-flex items-center gap-1 text-body-sm font-semibold text-brand"
            >
              Проверить историю операций <ArrowRight size={13} />
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}

/** Горизонтальный ряд карточек: на мобильном листается пальцем. */
function GameRow({
  title,
  subtitle,
  icon,
  games,
  href = "/games",
}: {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  games: GameMeta[];
  /** Куда ведёт «Все» и куда ведёт карточка группы (например, /slots). */
  href?: string;
}) {
  if (games.length === 0) return null;
  return (
    <section>
      <SectionHeader
        title={
          <span className="flex items-center gap-2">
            <span className="text-brand">{icon}</span>
            {title}
          </span>
        }
        subtitle={subtitle}
        action={
          <Link
            to={href}
            className="flex items-center gap-1 text-body-sm font-semibold text-text-3 hover:text-text-1"
          >
            Все <ChevronRight size={13} />
          </Link>
        }
      />
      <div className="scrollbar-none -mx-1 mt-3 flex snap-x gap-2.5 overflow-x-auto px-1 pb-1">
        {games.map((g) => (
          <div key={g.id} className="w-40 shrink-0 snap-start sm:w-48">
            <GameCard game={g} size="sm" to={g.id === "slots" ? "/slots" : undefined} />
          </div>
        ))}
      </div>
    </section>
  );
}

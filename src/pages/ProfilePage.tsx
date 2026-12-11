import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Copy,
  Check,
  Pencil,
  Trophy,
  Target,
  TrendingUp,
  TrendingDown,
  Activity,
  Calendar,
  Wallet,
  Gamepad2,
  Percent,
  Crown,
  ArrowUpRight,
  Sparkles,
  ArrowLeftRight,
} from "lucide-react";
import { useStore } from "@/store/store";
import {
  cn,
  formatCoins,
  formatDate,
  formatMultiplier,
  formatSigned,
  timeAgo,
} from "@/lib/format";
import {
  levelFromXp,
  ACHIEVEMENTS,
  TIER_STYLE,
  totalXpForLevel,
} from "@/data/achievements";
import { GAMES, getGame } from "@/data/games";
import { GameArt } from "@/components/GameArt";
import { StatTile, Modal } from "@/components/ui";
import { ACCENTS } from "@/lib/theme";
import { sfx } from "@/lib/sound";
import { Link } from "react-router-dom";

const AVATARS = [
  "🦊",
  "🐺",
  "🦁",
  "🐉",
  "🦉",
  "🐯",
  "🦅",
  "🐼",
  "🐸",
  "🦈",
  "🐻",
  "🦄",
  "👑",
  "🎩",
  "💎",
  "🔥",
];

export function ProfilePage() {
  const profile = useStore((s) => s.profile);
  const balance = useStore((s) => s.balance);
  const stats = useStore((s) => s.stats);
  const xp = useStore((s) => s.xp);
  const achievements = useStore((s) => s.achievements);
  const activity = useStore((s) => s.activity);
  const updateProfile = useStore((s) => s.updateProfile);
  const favorites = useStore((s) => s.favorites);

  const [editOpen, setEditOpen] = useState(false);
  const [nickname, setNickname] = useState(profile.nickname);
  const [avatar, setAvatar] = useState(profile.avatar);
  const [bio, setBio] = useState(profile.bio);
  const [copied, setCopied] = useState(false);

  const level = useMemo(() => levelFromXp(xp), [xp]);
  const winRate = stats.gamesPlayed
    ? (stats.wins / stats.gamesPlayed) * 100
    : 0;
  const unlockedList = ACHIEVEMENTS.filter((a) => achievements[a.id]);
  const topGames = useMemo(
    () =>
      Object.entries(stats.perGame)
        .map(([id, s]) => ({ game: getGame(id), ...s }))
        .filter(
          (x): x is typeof x & { game: NonNullable<typeof x.game> } =>
            Boolean(x.game),
        )
        .sort((a, b) => b.plays - a.plays)
        .slice(0, 4),
    [stats.perGame],
  );

  const copyId = () => {
    navigator.clipboard?.writeText(profile.id).catch(() => {});
    setCopied(true);
    sfx.coin();
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="mx-auto max-w-[1500px] px-3 pb-10 sm:px-5">
      {/* HEADER CARD */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative mt-4 overflow-hidden rounded-3xl border border-line-strong bg-gradient-to-br from-surface/90 via-surface/80 to-surface"
      >
        <div className="pointer-events-none absolute inset-0">
          <div
            className="absolute -left-20 -top-24 h-72 w-72 rounded-full opacity-40 blur-[90px]"
            style={{
              background:
                "radial-gradient(circle, rgba(var(--brand-rgb),0.55), transparent 70%)",
            }}
          />
          <div className="absolute right-0 top-0 h-64 w-64 rounded-full bg-brand/20 blur-[90px]" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(6,9,8,0.7),transparent_60%)]" />
        </div>

        <div className="relative p-5 sm:p-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <div className="relative">
              <div className="grid h-24 w-24 place-items-center rounded-3xl border border-line-subtle bg-surface text-display shadow-card sm:h-28 sm:w-28 sm:text-body">
                {profile.avatar}
              </div>
              <span className="absolute -bottom-2 -right-2 flex items-center gap-1 rounded-full border border-money/40 bg-surface px-2 py-0.5 text-caption font-bold text-money">
                <Crown size={10} /> {level.level}
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-text-1 sm:text-3xl">
                  {profile.nickname}
                </h1>
                <button
                  type="button"
                  onClick={() => {
                    setNickname(profile.nickname);
                    setAvatar(profile.avatar);
                    setBio(profile.bio);
                    setEditOpen(true);
                  }}
                  className="grid h-7 w-7 place-items-center rounded-lg border border-line-subtle bg-overlay text-text-2 hover:text-text-1"
                  aria-label="Редактировать профиль"
                >
                  <Pencil size={12} />
                </button>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-body-sm text-text-3">
                <button
                  type="button"
                  onClick={copyId}
                  className="num flex items-center gap-1.5 rounded-md border border-line-strong bg-black/30 px-2 py-1 font-semibold text-text-2 transition-colors hover:text-text-1"
                  title="Скопировать ID"
                >
                  ID {profile.id}
                  {copied ? (
                    <Check size={11} className="text-win" />
                  ) : (
                    <Copy size={11} />
                  )}
                </button>
                <span className="flex items-center gap-1">
                  <Calendar size={11} /> С нами с{" "}
                  {formatDate(profile.createdAt)}
                </span>
              </div>
              <p className="mt-2 max-w-md text-body-sm leading-relaxed text-text-3">
                {profile.bio}
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                <span className="chip border-brand/25 bg-brand/10 text-brand">
                  <Sparkles size={10} /> Уровень {level.level}
                </span>
                <span className="chip">
                  <Trophy size={10} /> {unlockedList.length}/
                  {ACHIEVEMENTS.length} достижений
                </span>
                <span className="chip">
                  <Target size={10} /> Winrate {winRate.toFixed(1)}%
                </span>
              </div>
            </div>

            <div className="shrink-0 rounded-2xl border border-line-strong bg-black/30 p-4 sm:w-56">
              <p className="text-caption uppercase tracking-[0.16em] text-text-3">
                Баланс
              </p>
              <p className="num mt-1 font-display text-2xl font-extrabold text-money">
                {formatCoins(balance)}
              </p>
              <div className="mt-3">
                <div className="mb-1 flex justify-between text-caption text-text-3">
                  <span>XP {formatCoins(xp)}</span>
                  <span>{Math.round(level.progress * 100)}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-overlay">
                  <div
                    className="h-full rounded-full bg-brand"
                    style={{ width: `${Math.max(2, level.progress * 100)}%` }}
                  />
                </div>
                <p className="mt-1.5 text-caption text-text-3">
                  До уровня {level.level + 1}:{" "}
                  {formatCoins(totalXpForLevel(level.level + 1) - xp)} XP
                </p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* STATS */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-7">
        <StatTile
          label="Игр сыграно"
          value={formatCoins(stats.gamesPlayed, { compact: true })}
          icon={<Gamepad2 size={14} />}
        />
        <StatTile
          label="Побед"
          value={formatCoins(stats.wins)}
          tone="jade"
          icon={<TrendingUp size={14} />}
        />
        <StatTile
          label="Ничьих"
          value={formatCoins(stats.pushes ?? 0)}
          tone="gold"
          icon={<ArrowLeftRight size={14} />}
        />
        <StatTile
          label="Поражений"
          value={formatCoins(stats.losses)}
          tone="ruby"
          icon={<TrendingDown size={14} />}
        />
        <StatTile
          label="Оборот"
          value={formatCoins(stats.totalWagered, { compact: true })}
          icon={<Activity size={14} />}
        />
        <StatTile
          label="Лучший выигрыш"
          value={formatCoins(stats.biggestWin, { compact: true })}
          tone="gold"
          icon={<Trophy size={14} />}
          hint={formatMultiplier(stats.biggestMultiplier)}
        />
        <StatTile
          label="Winrate"
          value={`${winRate.toFixed(1)}%`}
          tone="orchid"
          icon={<Percent size={14} />}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          {/* GAME BREAKDOWN */}
          <section className="surface overflow-hidden">
            <header className="flex items-center justify-between border-b border-line-strong px-4 py-3">
              <h2 className="font-display text-body-sm font-bold uppercase tracking-[0.14em] text-text-2">
                Любимые игры
              </h2>
              <Link
                to="/stats"
                className="text-caption font-semibold text-text-3 hover:text-text-1"
              >
                Вся статистика
              </Link>
            </header>
            {topGames.length === 0 ? (
              <p className="px-4 py-10 text-center text-body-sm text-text-3">
                Сыграйте в игры, чтобы увидеть статистику
              </p>
            ) : (
              <div className="divide-y divide-white/[0.04]">
                {topGames.map(({ game, plays, wins, wagered, won }) => (
                  <Link
                    key={game.id}
                    to={`/game/${game.id}`}
                    className="flex items-center gap-3 px-4 py-2.5 hover:bg-overlay"
                  >
                    <span className="h-10 w-14 shrink-0 overflow-hidden rounded-lg border border-line-subtle">
                      <GameArt
                        kind={game.art}
                        accent={game.accent}
                        seed={game.id.length}
                        className="h-full w-full"
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-body-sm font-semibold text-text-1">
                        {game.nameRu}
                      </p>
                      <p className="num text-caption text-text-3">
                        {plays} игр · {wins} побед · оборот{" "}
                        {formatCoins(wagered, { compact: true })}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="num text-body-sm font-bold text-win">
                        {formatCoins(won, { compact: true })}
                      </p>
                      <p className="text-caption sm:text-caption text-text-3">выиграно</p>
                    </div>
                    <ArrowUpRight size={13} className="text-text-3" />
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* ACHIEVEMENTS */}
          <section className="surface overflow-hidden">
            <header className="flex items-center justify-between border-b border-line-strong px-4 py-3">
              <h2 className="flex items-center gap-2 font-display text-body-sm font-bold uppercase tracking-[0.14em] text-text-2">
                <Trophy size={13} /> Достижения
              </h2>
              <Link
                to="/achievements"
                className="text-caption font-semibold text-text-3 hover:text-text-1"
              >
                Все ({unlockedList.length}/{ACHIEVEMENTS.length})
              </Link>
            </header>
            {unlockedList.length === 0 ? (
              <p className="px-4 py-10 text-center text-body-sm text-text-3">
                Пока нет достижений — начните играть
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3">
                {unlockedList.slice(0, 6).map((a) => {
                  const tier = TIER_STYLE[a.tier];
                  return (
                    <div
                      key={a.id}
                      className={cn(
                        "flex items-center gap-2 rounded-xl border border-line-strong bg-gradient-to-br p-2.5",
                        tier.bg,
                      )}
                    >
                      <span
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-lg"
                        style={{
                          background: `${tier.color}22`,
                          color: tier.color,
                        }}
                      >
                        <Trophy size={14} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-body-sm font-bold text-text-1">
                          {a.title}
                        </p>
                        <p
                          className="truncate text-caption sm:text-caption"
                          style={{ color: tier.color }}
                        >
                          {tier.label}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* ACTIVITY */}
        <section className="surface overflow-hidden self-start">
          <header className="border-b border-line-strong px-4 py-3">
            <h2 className="flex items-center gap-2 font-display text-body-sm font-bold uppercase tracking-[0.14em] text-text-2">
              <Activity size={13} /> История активности
            </h2>
          </header>
          <div className="max-h-[520px] overflow-y-auto p-2">
            {activity.map((a) => (
              <div
                key={a.id}
                className="flex gap-2.5 rounded-lg px-2 py-2 hover:bg-overlay"
              >
                <span
                  className={cn(
                    "mt-1 h-1.5 w-1.5 shrink-0 rounded-full",
                    a.kind === "level"
                      ? "bg-brand"
                      : a.kind === "achievement"
                        ? "bg-money"
                        : a.kind === "deposit"
                          ? "bg-win"
                          : a.kind === "bigwin"
                            ? "bg-loss"
                            : "bg-overlay",
                  )}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-body-sm font-semibold leading-snug text-text-1">
                    {a.title}
                  </p>
                  {a.detail && (
                    <p className="text-caption leading-snug text-text-3">
                      {a.detail}
                    </p>
                  )}
                  <p className="mt-0.5 text-caption sm:text-caption text-text-3">
                    {timeAgo(a.createdAt)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* EDIT MODAL */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Настройки профиля"
        subtitle="Никнейм, аватар и описание"
        footer={
          <button
            type="button"
            className="btn-brand w-full py-3" data-primary-action=""
            disabled={!nickname.trim()}
            onClick={() => {
              updateProfile({
                nickname: nickname.trim().slice(0, 20),
                avatar,
                bio: bio.slice(0, 140),
              });
              setEditOpen(false);
              sfx.coin();
            }}
          >
            Сохранить изменения
          </button>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="label">Никнейм</label>
            <input
              className="input"
              enterKeyHint="done"
              autoComplete="off"
              autoCapitalize="off"
              aria-label="Никнейм"
              value={nickname}
              maxLength={20}
              onChange={(e) => setNickname(e.target.value)}
            />
            <p className="mt-1 text-caption text-text-3">
              {nickname.length}/20 символов
            </p>
          </div>
          <div>
            <label className="label">Аватар</label>
            <div className="grid grid-cols-8 gap-1.5">
              {AVATARS.map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setAvatar(a)}
                  className={cn(
                    "grid aspect-square place-items-center rounded-lg border text-lg transition-all",
                    avatar === a
                      ? "border-brand/50 bg-brand/12"
                      : "border-line-strong bg-overlay hover:border-line-strong",
                  )}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label">О себе</label>
            <textarea
              className="input min-h-[72px] resize-none"
              value={bio}
              maxLength={140}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Пара слов о себе…"
            />
            <p className="mt-1 text-caption text-text-3">
              {bio.length}/140 символов
            </p>
          </div>
          <div className="rounded-xl border border-line-strong bg-black/25 p-3">
            <p className="mb-1 text-caption font-bold uppercase tracking-wider text-text-3">
              Неизменяемые данные
            </p>
            <p className="num text-body-sm text-text-2">ID {profile.id}</p>
            <p className="text-body-sm text-text-2">
              Регистрация {formatDate(profile.createdAt, { time: true })}
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
}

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
  Gamepad2,
  Percent,
  Crown,
  ArrowUpRight,
  Sparkles,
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
import { GAMES_BY_ID } from "@/data/games";
import { GameArt } from "@/components/GameArt";
import { StatTile, Modal, AnimatedCoins } from "@/components/ui";
import { sfx } from "@/lib/sound";
import { Link } from "react-router-dom";

const AVATARS = [
  "♛",
  "♠",
  "♦",
  "♣",
  "♥",
  "★",
  "✦",
  "◈",
  "🦊",
  "🐺",
  "🦁",
  "🐉",
  "🦉",
  "👑",
  "🎩",
  "💎",
];

export function ProfilePage() {
  const profile = useStore((s) => s.profile);
  const balance = useStore((s) => s.balance);
  const stats = useStore((s) => s.stats);
  const xp = useStore((s) => s.xp);
  const achievements = useStore((s) => s.achievements);
  const activity = useStore((s) => s.activity);
  const updateProfile = useStore((s) => s.updateProfile);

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
        .map(([id, s]) => ({ game: GAMES_BY_ID[id], ...s }))
        .filter((x) => x.game)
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
    <div className="mx-auto max-w-[1560px] px-3 pb-12 sm:px-6">
      {/* HEADER CARD */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="surface-gold relative mt-4 overflow-hidden"
      >
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -right-12 -top-12 h-64 w-64 rounded-full bg-gold-400/14 blur-[90px]" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(7,6,9,0.72),transparent_65%)]" />
        </div>

        <div className="relative p-5 sm:p-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <div className="relative self-start">
              <div className="grid h-24 w-24 place-items-center rounded-2xl border border-gold-400/35 bg-[#120f17] font-display text-[44px] text-gold-200 shadow-card sm:h-28 sm:w-28 sm:text-[52px]">
                {profile.avatar}
              </div>
              <span className="absolute -bottom-2 -right-2 flex items-center gap-1 rounded-full border border-gold-400/55 bg-ink-950 px-2.5 py-0.5 text-[10px] font-bold text-gold-300">
                <Crown size={10} /> {level.level}
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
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
                  className="tap grid h-9 w-9 place-items-center rounded-xl border border-gold-400/25 bg-white/[0.04] text-gold-200 transition-colors hover:border-gold-400/50 hover:text-white"
                  aria-label="Редактировать профиль"
                >
                  <Pencil size={13} />
                </button>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11.5px] text-white/45">
                <button
                  type="button"
                  onClick={copyId}
                  className="num tap flex h-8 items-center gap-1.5 rounded-md border border-gold-400/20 bg-black/40 px-2.5 font-semibold text-white/70 transition-colors hover:text-white"
                  title="Скопировать ID"
                >
                  ID {profile.id}
                  {copied ? (
                    <Check size={11} className="text-jade-400" />
                  ) : (
                    <Copy size={11} />
                  )}
                </button>
                <span className="flex items-center gap-1">
                  <Calendar size={11} /> С нами с{" "}
                  {formatDate(profile.createdAt)}
                </span>
              </div>
              <p className="mt-2.5 max-w-md text-[12.5px] leading-relaxed text-white/55">
                {profile.bio}
              </p>

              <div className="mt-3.5 flex flex-wrap items-center gap-5 border-t border-gold-400/15 pt-3 text-[12px] font-semibold text-white/70">
                <span className="flex items-center gap-1.5 text-gold-200">
                  <Sparkles size={12} className="text-gold-300" /> Уровень{" "}
                  {level.level}
                </span>
                <span className="flex items-center gap-1.5 text-gold-300">
                  <Trophy size={12} /> {unlockedList.length}/
                  {ACHIEVEMENTS.length} достижений
                </span>
                <span className="flex items-center gap-1.5">
                  <Target size={12} className="text-jade-300" /> Winrate{" "}
                  {winRate.toFixed(1)}%
                </span>
              </div>
            </div>

            <div className="shrink-0 border-t border-gold-400/20 pt-4 sm:w-60 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold-300/70">
                Баланс
              </p>
              <p className="num mt-1 font-display text-2xl font-extrabold text-gold-200">
                <AnimatedCoins value={balance} />
              </p>
              <div className="mt-3.5">
                <div className="mb-1 flex justify-between text-[10px] text-white/40">
                  <span>XP {formatCoins(xp)}</span>
                  <span>{Math.round(level.progress * 100)}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className="h-full rounded-full bg-gold-grad"
                    style={{ width: `${Math.max(2, level.progress * 100)}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[10.5px] text-white/35">
                  До уровня {level.level + 1}:{" "}
                  {formatCoins(totalXpForLevel(level.level + 1) - xp)} XP
                </p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* STATS */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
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

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5">
          {/* GAME BREAKDOWN */}
          <section className="surface overflow-hidden">
            <header className="flex items-center justify-between border-b border-gold-400/15 px-4 py-3">
              <h2 className="font-display text-[12px] font-bold uppercase tracking-[0.16em] text-gold-300/80">
                Любимые игры
              </h2>
              <Link
                to="/stats"
                className="text-[11.5px] font-semibold text-gold-300/70 hover:text-gold-200"
              >
                Вся статистика
              </Link>
            </header>
            {topGames.length === 0 ? (
              <p className="px-4 py-10 text-center text-[12.5px] text-white/30">
                Сыграйте в игры, чтобы увидеть статистику
              </p>
            ) : (
              <div className="divide-y divide-white/[0.04]">
                {topGames.map(({ game, plays, wins, wagered, won }) => (
                  <Link
                    key={game.id}
                    to={`/game/${game.id}`}
                    className="flex items-center gap-3 px-4 py-2.5 hover:bg-gold-400/[0.03]"
                  >
                    <span className="h-10 w-14 shrink-0 overflow-hidden rounded-lg border border-gold-400/20">
                      <GameArt
                        kind={game.art}
                        accent={game.accent}
                        seed={game.id.length}
                        className="h-full w-full"
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-semibold text-white/85">
                        {game.nameRu}
                      </p>
                      <p className="num text-[10.5px] text-white/35">
                        {plays} игр · {wins} побед · оборот{" "}
                        {formatCoins(wagered, { compact: true })}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="num text-[12px] font-bold text-jade-300">
                        {formatCoins(won, { compact: true })}
                      </p>
                      <p className="text-[10px] text-white/30">выиграно</p>
                    </div>
                    <ArrowUpRight size={13} className="text-gold-300/40" />
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* ACHIEVEMENTS */}
          <section className="surface overflow-hidden">
            <header className="flex items-center justify-between border-b border-gold-400/15 px-4 py-3">
              <h2 className="flex items-center gap-2 font-display text-[12px] font-bold uppercase tracking-[0.16em] text-gold-300/80">
                <Trophy size={13} /> Достижения
              </h2>
              <Link
                to="/achievements"
                className="text-[11.5px] font-semibold text-gold-300/70 hover:text-gold-200"
              >
                Все ({unlockedList.length}/{ACHIEVEMENTS.length})
              </Link>
            </header>
            {unlockedList.length === 0 ? (
              <p className="px-4 py-10 text-center text-[12.5px] text-white/30">
                Пока нет достижений — начните играть
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 p-3 sm:grid-cols-3">
                {unlockedList.slice(0, 6).map((a) => {
                  const tier = TIER_STYLE[a.tier];
                  return (
                    <div
                      key={a.id}
                      className={cn(
                        "flex items-center gap-2.5 rounded-xl border border-gold-400/15 bg-gradient-to-br p-2.5",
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
                        <p className="truncate text-[11.5px] font-bold text-white/85">
                          {a.title}
                        </p>
                        <p
                          className="truncate text-[10px]"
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
          <header className="border-b border-gold-400/15 px-4 py-3">
            <h2 className="flex items-center gap-2 font-display text-[12px] font-bold uppercase tracking-[0.16em] text-gold-300/80">
              <Activity size={13} /> История активности
            </h2>
          </header>
          <div className="max-h-[520px] overflow-y-auto p-2">
            {activity.map((a) => (
              <div
                key={a.id}
                className="flex gap-2.5 rounded-lg px-2.5 py-2 hover:bg-gold-400/[0.025]"
              >
                <span
                  className={cn(
                    "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full",
                    a.kind === "level"
                      ? "bg-orchid-400"
                      : a.kind === "achievement"
                        ? "bg-gold-400"
                        : a.kind === "deposit"
                          ? "bg-jade-400"
                          : a.kind === "bigwin"
                            ? "bg-ruby-400"
                            : "bg-white/30",
                  )}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[11.5px] font-semibold leading-snug text-white/80">
                    {a.title}
                  </p>
                  {a.detail && (
                    <p className="text-[10.5px] leading-snug text-white/35">
                      {a.detail}
                    </p>
                  )}
                  <p className="mt-0.5 text-[10px] text-white/25">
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
        subtitle="Никнейм, символ и описание"
        footer={
          <button
            type="button"
            className="btn-primary tap w-full py-3"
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
            <p className="mt-1 text-[10.5px] text-white/30">
              {nickname.length}/20 символов
            </p>
          </div>
          <div>
            <label className="label">Эмблема</label>
            <div className="grid grid-cols-8 gap-1.5">
              {AVATARS.map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setAvatar(a)}
                  className={cn(
                    "tap grid aspect-square place-items-center rounded-lg border text-lg transition-all",
                    avatar === a
                      ? "border-gold-400/65 bg-gold-400/15 text-gold-200"
                      : "border-white/[0.08] bg-white/[0.03] hover:border-gold-400/35",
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
            <p className="mt-1 text-[10.5px] text-white/30">
              {bio.length}/140 символов
            </p>
          </div>
          <div className="border-t border-gold-400/15 pt-3">
            <p className="mb-1 text-[10.5px] font-bold uppercase tracking-wider text-gold-300/60">
              Неизменяемые данные
            </p>
            <p className="num text-[11.5px] text-white/50">ID {profile.id}</p>
            <p className="text-[11.5px] text-white/50">
              Регистрация {formatDate(profile.createdAt, { time: true })}
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
}

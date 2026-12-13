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
  Shirt,
  Sparkles,
} from "lucide-react";
import { useStore } from "@/store/store";
import {
  cn,
  formatCoins,
  formatDate,
  formatMultiplier,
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
import { FoxLogo3D } from "@/components/FoxLogo3D";
import { foxCashbackFromEquipped } from "@/data/foxWardrobe";
import { StatTile, Modal, AnimatedCoins } from "@/components/ui";
import { sfx } from "@/lib/sound";
import { Link } from "react-router-dom";

const AVATARS = [
  "🦊",
  "♛",
  "♠",
  "♦",
  "♣",
  "♥",
  "★",
  "✦",
  "◈",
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
  const foxEquipped = useStore((s) => s.foxWardrobe?.equipped);
  const foxCashbackPct = useMemo(
    () => foxCashbackFromEquipped(foxEquipped),
    [foxEquipped],
  );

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
    <div className="mx-auto max-w-[1460px] px-4 pb-12 sm:px-6 lg:px-8">
      {/* Паспорт игрока */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="surface-gold mt-4 p-5 sm:p-7"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <div className="relative self-start">
            <FoxLogo3D
              size={104}
              className="rounded-2xl border border-[#FFA200]/35 bg-[#151824]"
            />
            <span
              className="absolute -left-2 -top-2 grid h-7 w-7 place-items-center rounded-lg border border-white/15 bg-[#13151F] text-sm"
              aria-hidden="true"
            >
              {profile.avatar}
            </span>
            <span
              className="absolute -bottom-2 -right-2 flex items-center gap-1 rounded-lg border px-2 py-0.5 font-mono text-[10px] font-bold"
              style={{
                borderColor: "rgba(var(--accent-rgb), 0.6)",
                backgroundColor: "#13151F",
                color: "var(--accent)",
              }}
            >
              <Crown size={10} /> {level.level}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#F5F7FC] sm:text-3xl">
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
                className="tap grid h-9 w-9 place-items-center rounded-xl border border-white/12 bg-[#232738] text-[#D6DDF0] transition-colors hover:border-[#FFA200]/50 hover:text-white"
                aria-label="Редактировать профиль"
              >
                <Pencil size={13} />
              </button>
              <Link
                to="/fox-shop"
                onClick={() => sfx.click()}
                className="tap inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#FFA200]/40 bg-[#FFA200]/14 px-3 text-[12px] font-bold text-[#FFC65C] transition-colors hover:bg-[#FFA200]/22"
              >
                <FoxLogo3D size={22} className="rounded-md border-0" />
                <Shirt size={13} />
                <span>
                  Магазин лисы
                  {foxCashbackPct > 0 ? ` · +${foxCashbackPct}%` : ""}
                </span>
              </Link>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11.5px] text-[#8F96B2]">
              <button
                type="button"
                onClick={copyId}
                className="num tap flex h-8 items-center gap-1.5 rounded-xl border border-white/12 bg-[#151824] px-2.5 font-mono font-semibold text-[#D6DDF0] transition-colors hover:text-white"
                title="Скопировать ID"
              >
                ID {profile.id}
                {copied ? (
                  <Check size={11} className="text-[#10D981]" />
                ) : (
                  <Copy size={11} />
                )}
              </button>
              <span className="flex items-center gap-1">
                <Calendar size={11} /> С нами с {formatDate(profile.createdAt)}
              </span>
            </div>
            <p className="mt-2.5 max-w-md text-[12.5px] leading-relaxed text-[#C5CCE2]">
              {profile.bio}
            </p>

            <div className="mt-3.5 flex flex-wrap items-center gap-5 border-t border-white/[0.08] pt-3 text-[12px] font-semibold text-[#D6DDF0]">
              <span className="flex items-center gap-1.5">
                <Sparkles size={12} style={{ color: "var(--accent)" }} />{" "}
                Уровень {level.level}
              </span>
              <span className="flex items-center gap-1.5 text-[#FFA200]">
                <Trophy size={12} /> {unlockedList.length}/
                {ACHIEVEMENTS.length} достижений
              </span>
              <span className="flex items-center gap-1.5">
                <Target size={12} className="text-[#10D981]" /> Winrate{" "}
                {winRate.toFixed(1)}%
              </span>
            </div>
          </div>

          <div className="shrink-0 border-t border-white/[0.08] pt-4 sm:w-60 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8F96B2]">
              Баланс
            </p>
            <p className="num mt-1 font-display text-2xl font-extrabold text-[#F5F7FC]">
              <AnimatedCoins value={balance} />
            </p>
            <div className="mt-3.5">
              <div className="mb-1 flex justify-between font-mono text-[10px] text-[#8F96B2]">
                <span>XP {formatCoins(xp)}</span>
                <span>{Math.round(level.progress * 100)}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.max(2, level.progress * 100)}%`,
                    backgroundColor: "var(--accent)",
                  }}
                />
              </div>
              <p className="mt-1.5 font-mono text-[10.5px] text-[#8F96B2]">
                До уровня {level.level + 1}:{" "}
                {formatCoins(totalXpForLevel(level.level + 1) - xp)} XP
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Ключевые показатели */}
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
          {/* Любимые игры */}
          <section className="surface overflow-hidden">
            <header className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C5CCE2]">
                Любимые игры
              </h2>
              <Link
                to="/stats"
                className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#FFA200] hover:underline"
              >
                Вся статистика
              </Link>
            </header>
            {topGames.length === 0 ? (
              <p className="px-4 py-10 text-center text-[12.5px] text-[#8F96B2]">
                Сыграйте в игры, чтобы увидеть статистику
              </p>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {topGames.map(({ game, plays, wins, wagered, won }) => (
                  <Link
                    key={game.id}
                    to={`/game/${game.id}`}
                    className="flex items-center gap-3 px-4 py-2.5 hover:bg-white/[0.04]"
                  >
                    <span className="h-10 w-14 shrink-0 overflow-hidden rounded-xl border border-white/12">
                      <GameArt
                        kind={game.art}
                        accent={game.accent}
                        seed={game.id.length}
                        className="h-full w-full"
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-semibold text-[#F5F7FC]">
                        {game.nameRu}
                      </p>
                      <p className="num font-mono text-[10.5px] text-[#8F96B2]">
                        {plays} игр · {wins} побед · оборот{" "}
                        {formatCoins(wagered, { compact: true })}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="num font-mono text-[12px] font-semibold text-[#10D981]">
                        {formatCoins(won, { compact: true })}
                      </p>
                      <p className="font-mono text-[10px] text-[#8F96B2]">
                        выиграно
                      </p>
                    </div>
                    <ArrowUpRight size={13} className="text-[#8F96B2]" />
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Достижения */}
          <section className="surface overflow-hidden">
            <header className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
              <h2 className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C5CCE2]">
                <Trophy size={13} style={{ color: "var(--accent)" }} />{" "}
                Достижения
              </h2>
              <Link
                to="/achievements"
                className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#FFA200] hover:underline"
              >
                Все ({unlockedList.length}/{ACHIEVEMENTS.length})
              </Link>
            </header>
            {unlockedList.length === 0 ? (
              <p className="px-4 py-10 text-center text-[12.5px] text-[#8F96B2]">
                Пока нет достижений — начните играть
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 p-3 sm:grid-cols-3">
                {unlockedList.slice(0, 6).map((a) => {
                  const tier = TIER_STYLE[a.tier];
                  return (
                    <div
                      key={a.id}
                      className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#151824] p-2.5"
                    >
                      <span
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-lg"
                        style={{
                          background: `${tier.color}24`,
                          color: tier.color,
                        }}
                      >
                        <Trophy size={14} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[11.5px] font-semibold text-[#F5F7FC]">
                          {a.title}
                        </p>
                        <p
                          className="truncate font-mono text-[10px]"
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

        {/* История активности */}
        <section className="surface overflow-hidden self-start">
          <header className="border-b border-white/[0.08] px-4 py-3">
            <h2 className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C5CCE2]">
              <Activity size={13} style={{ color: "var(--accent)" }} /> История
              активности
            </h2>
          </header>
          <div className="max-h-[520px] overflow-y-auto p-2">
            {activity.map((a) => (
              <div
                key={a.id}
                className="flex gap-2.5 rounded-xl px-2.5 py-2 hover:bg-white/[0.04]"
              >
                <span
                  className={cn(
                    "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                    a.kind === "level"
                      ? "bg-[#9F88FF]"
                      : a.kind === "achievement"
                        ? "bg-[#FFA200]"
                        : a.kind === "deposit"
                          ? "bg-[#10D981]"
                          : a.kind === "bigwin"
                            ? "bg-ruby-400"
                            : "bg-white/40",
                  )}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[11.5px] font-semibold leading-snug text-[#F5F7FC]">
                    {a.title}
                  </p>
                  {a.detail && (
                    <p className="text-[10.5px] leading-snug text-[#8F96B2]">
                      {a.detail}
                    </p>
                  )}
                  <p className="mt-0.5 font-mono text-[10px] text-[#8F96B2]/70">
                    {timeAgo(a.createdAt)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Модалка редактирования */}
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
            <p className="mt-1 font-mono text-[10.5px] text-[#8F96B2]">
              {nickname.length}/20 символов
            </p>
          </div>
          <div>
            <label className="label">Эмблема</label>
            <div className="grid grid-cols-8 gap-1.5">
              {AVATARS.map((a) => {
                const selected = avatar === a;
                return (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setAvatar(a)}
                    className={cn(
                      "tap grid aspect-square place-items-center rounded-xl border text-lg transition-colors",
                      selected
                        ? "text-[#F5F7FC]"
                        : "border-white/12 bg-[#151824] hover:border-white/30",
                    )}
                    style={
                      selected
                        ? {
                            borderColor: "var(--accent)",
                            backgroundColor: "rgba(var(--accent-rgb), 0.16)",
                          }
                        : {}
                    }
                  >
                    {a}
                  </button>
                );
              })}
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
            <p className="mt-1 font-mono text-[10.5px] text-[#8F96B2]">
              {bio.length}/140 символов
            </p>
          </div>
          <div className="border-t border-white/[0.08] pt-3">
            <p className="mb-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#8F96B2]">
              Неизменяемые данные
            </p>
            <p className="num font-mono text-[11.5px] text-[#D6DDF0]">
              ID {profile.id}
            </p>
            <p className="text-[11.5px] text-[#8F96B2]">
              Регистрация {formatDate(profile.createdAt, { time: true })}
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
}

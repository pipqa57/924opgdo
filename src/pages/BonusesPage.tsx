import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  CalendarCheck,
  Check,
  Clock,
  Coins,
  Crown,
  Gift,
  Sparkles,
  TrendingUp,
  Trophy,
  Zap,
} from "lucide-react";
import { useStore } from "@/store/store";
import { cn, formatCoins } from "@/lib/format";
import { sfx } from "@/lib/sound";
import { DepositModal } from "@/features/wallet/DepositModal";
import {
  VIP_TIERS,
  levelFromXp,
  vipTierForLevel,
} from "@/data/achievements";
import { AnimatedCoins } from "@/components/ui";
import { DailyArenaQuests, FoxMysteryChest } from "@/components/ArenaFeatures";

export function BonusesPage() {
  const daily = useStore((s) => s.daily);
  const claimDaily = useStore((s) => s.claimDaily);
  const canClaim = useStore((s) => s.canClaimDaily());
  const reward = useStore((s) => s.dailyReward());
  const xp = useStore((s) => s.xp);
  const level = useMemo(() => levelFromXp(xp), [xp]);
  const tier = useMemo(() => vipTierForLevel(level.level), [level.level]);
  const stats = useStore((s) => s.stats);
  const balance = useStore((s) => s.balance);
  const claimableRakeback = useStore((s) => s.claimableRakeback());
  const claimRakeback = useStore((s) => s.claimRakeback);

  const [depositOpen, setDepositOpen] = useState(false);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const countdown = useMemo(() => {
    const midnight = new Date();
    midnight.setHours(24, 0, 0, 0);
    const diff = Math.max(0, midnight.getTime() - now);
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }, [now]);

  const claim = () => {
    const r = claimDaily();
    if (r.ok) sfx.jackpot();
  };

  const week = Array.from({ length: 7 }).map((_, i) => {
    const dayStreak = i + 1;
    return {
      day: dayStreak,
      amount: Math.min(5000, 500 + (dayStreak - 1) * 180),
    };
  });

  const levelRewards = [
    { level: 5, reward: 3750 },
    { level: 10, reward: 7500 },
    { level: 20, reward: 15000 },
    { level: 30, reward: 22500 },
  ];

  return (
    <div className="mx-auto max-w-[1460px] px-4 pb-12 sm:px-6 lg:px-8">
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-b border-[#F1F5FF]/10 pb-4">
        <div>
          <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.22em] text-[#FFA200]">
            VIP-программа и награды казино
          </p>
          <h1 className="mt-1 flex items-center gap-2.5 font-display text-2xl font-extrabold tracking-tight text-[#F1F5FF] sm:text-3xl">
            <Crown size={22} style={{ color: "var(--accent)" }} /> VIP клуб и
            бонусы
          </h1>
          <p className="mt-0.5 text-[12px] text-[#F1F5FF]/55">
            Мгновенный рейкбек с оборота, ежедневная серия, квесты и сундук Лисы
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDepositOpen(true)}
          className="btn-primary tap py-2.5"
        >
          <Coins size={15} /> Пополнить баланс
        </button>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5">
          {/* VIP-лига и мгновенный рейкбек */}
          <motion.section
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="surface-gold p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#FFC145]">
                  <Crown size={12} /> Текущая лига ·{" "}
                  {(tier.rakebackPct * 100).toFixed(1)}% рейкбек
                </p>
                <h2 className="mt-1.5 font-display text-2xl font-extrabold text-[#F1F5FF] sm:text-3xl">
                  {tier.name}{" "}
                  <span className="font-mono text-[15px] font-semibold text-[#FFC145]">
                    · Уровень {level.level}
                  </span>
                </h2>
                <p className="mt-1 text-[12.5px] text-[#F1F5FF]/70">
                  {tier.perk}. Возврат накапливается автоматически с каждой
                  ставки в зале.
                </p>

                <div className="mt-3 max-w-md">
                  <div className="mb-1 flex items-center justify-between font-mono text-[11px] text-[#F1F5FF]/60">
                    <span>До уровня {level.level + 1}</span>
                    <span className="num font-semibold text-[#F1F5FF]">
                      {formatCoins(level.current)} / {formatCoins(level.needed)}{" "}
                      XP
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#192338]">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.max(4, level.progress * 100)}%`,
                        backgroundColor: "var(--accent)",
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="surface-2 flex w-full flex-col justify-between gap-3 p-4 sm:w-56">
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#F1F5FF]/55">
                    Доступный рейкбек
                  </p>
                  <p className="num mt-1 font-display text-[24px] font-extrabold text-[#F1F5FF]">
                    <AnimatedCoins value={claimableRakeback} />{" "}
                    <span
                      className="font-mono text-[13px] font-semibold"
                      style={{ color: "var(--accent)" }}
                    >
                      L
                    </span>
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
                    "btn-primary tap w-full py-2.5 text-[13px]",
                    claimableRakeback < 1 && "opacity-45",
                  )}
                >
                  <Coins size={15} /> Получить рейкбек
                </button>
              </div>
            </div>

            <div className="mt-5 grid gap-2 sm:grid-cols-5">
              {VIP_TIERS.map((t) => {
                const active = t.id === tier.id;
                const unlocked = level.level >= t.minLevel;
                return (
                  <div
                    key={t.id}
                    className={cn(
                      "rounded-xl border p-3 transition-colors",
                      active
                        ? "border-[#FFA200]/70 bg-[#FFA200]/14"
                        : unlocked
                          ? "border-white/12 bg-[#232738]"
                          : "border-white/10 bg-[#151824] opacity-65",
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="font-mono text-[11px] font-bold uppercase tracking-wider"
                        style={{ color: t.color }}
                      >
                        {t.name}
                      </span>
                      {unlocked && (
                        <Check size={12} className="text-[#10E88A]" />
                      )}
                    </div>
                    <p className="num mt-1 font-display text-[15px] font-extrabold text-[#F1F5FF]">
                      {(t.rakebackPct * 100).toFixed(1)}%
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] text-[#F1F5FF]/45">
                      с Ур. {t.minLevel}
                    </p>
                  </div>
                );
              })}
            </div>
          </motion.section>

          {/* Ежедневный бонус */}
          <motion.section
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.04 }}
            className="surface p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p
                  className="flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.2em]"
                  style={{ color: "var(--accent)" }}
                >
                  <CalendarCheck size={12} /> Ежедневный бонус
                </p>
                <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-[#F1F5FF] sm:text-3xl">
                  +{formatCoins(reward)}{" "}
                  <span className="text-[15px] font-semibold text-[#F1F5FF]/55">
                    виртуальных монет
                  </span>
                </h2>
                <p className="mt-1 max-w-md text-[12.5px] text-[#F1F5FF]/60">
                  Заходите каждый день — серия растёт, и награда тоже. Каждый
                  7-й день платит максимум.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={claim}
                    disabled={!canClaim}
                    className={cn(
                      "btn-gold tap px-6 py-3 text-[14px]",
                      !canClaim && "opacity-45",
                    )}
                  >
                    <Gift size={17} />{" "}
                    {canClaim
                      ? `Забрать +${formatCoins(reward)}`
                      : "Бонус получен"}
                  </button>
                  {!canClaim && (
                    <span className="flex items-center gap-1.5 text-[11.5px] text-[#F1F5FF]/55">
                      <Clock size={13} /> следующий через{" "}
                      <span className="num font-mono font-bold text-[#F1F5FF]">
                        {countdown}
                      </span>
                    </span>
                  )}
                </div>
              </div>

              <div className="border-l border-[#F1F5FF]/10 pl-5 text-right sm:text-center">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#F1F5FF]/45">
                  Серия
                </p>
                <p
                  className="num font-display text-3xl font-extrabold"
                  style={{ color: "var(--accent)" }}
                >
                  {daily.streak}
                </p>
                <p className="text-[10.5px] text-[#F1F5FF]/55">дней подряд</p>
                <p className="num mt-1 font-mono text-[10px] text-[#F1F5FF]/40">
                  получено {daily.claims} раз
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-7 gap-1.5">
              {week.map((w) => {
                const claimed = daily.streak >= w.day;
                const isNext = daily.streak % 7 === w.day - 1 && canClaim;
                return (
                  <div
                    key={w.day}
                    className={cn(
                      "rounded-xl border px-1 py-2 text-center transition-colors",
                      claimed
                        ? "border-[#10D981]/45 bg-[#10D981]/12"
                        : isNext
                          ? "border-[#FFA200]/70 bg-[#FFA200]/14"
                          : "border-white/10 bg-[#151824]",
                    )}
                  >
                    <p
                      className={cn(
                        "font-mono text-[10px] font-semibold uppercase tracking-wider",
                        claimed ? "text-[#10E88A]" : "text-[#F1F5FF]/45",
                      )}
                    >
                      День {w.day}
                    </p>
                    <p
                      className={cn(
                        "num mt-1 font-mono text-[11px] font-semibold",
                        claimed ? "text-[#F1F5FF]" : "text-[#F1F5FF]/60",
                      )}
                    >
                      +{formatCoins(w.amount, { compact: true })}
                    </p>
                    {claimed ? (
                      <Check
                        size={11}
                        className="mx-auto mt-1 text-[#10E88A]"
                      />
                    ) : (
                      <div className="mx-auto mt-1 h-2 w-2 rounded-full border border-[#F1F5FF]/20" />
                    )}
                  </div>
                );
              })}
            </div>
          </motion.section>

          {/* Квесты арены и Сундук Лисы */}
          <DailyArenaQuests />
          <FoxMysteryChest />

          {/* Награды за уровни */}
          <section className="surface p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="flex items-center gap-2 font-display text-[14.5px] font-bold text-[#F1F5FF]">
                  <TrendingUp size={15} style={{ color: "var(--accent)" }} />{" "}
                  Награды за уровни
                </h2>
                <p className="text-[11.5px] text-[#F1F5FF]/50">
                  Автоматически начисляются при повышении уровня
                </p>
              </div>
              <span
                className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em]"
                style={{ color: "var(--accent)" }}
              >
                ваш уровень {level.level}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {levelRewards.map((r) => {
                const reached = level.level >= r.level;
                return (
                  <div
                    key={r.level}
                    className={cn(
                      "rounded-xl border p-3 text-center",
                      reached
                        ? "border-[#10E88A]/45 bg-[#10E88A]/12"
                        : "border-[#F1F5FF]/10 bg-[#090D18]",
                    )}
                  >
                    <div
                      className={cn(
                        "mx-auto mb-1.5 grid h-9 w-9 place-items-center rounded-xl border border-[#F1F5FF]/10",
                        reached
                          ? "bg-[#10E88A]/15 text-[#10E88A]"
                          : "bg-[#141B2D] text-[#F1F5FF]/45",
                      )}
                    >
                      {reached ? <Check size={15} /> : <Trophy size={15} />}
                    </div>
                    <p
                      className={cn(
                        "text-[12px] font-bold",
                        reached ? "text-[#F1F5FF]" : "text-[#F1F5FF]/65",
                      )}
                    >
                      Уровень {r.level}
                    </p>
                    <p className="num mt-0.5 font-mono text-[11px] font-semibold text-[#FFC145]">
                      +{formatCoins(r.reward, { compact: true })}
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-[#F1F5FF]/45">
                      {reached ? "получено" : "впереди"}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Быстрые переходы */}
          <section className="grid gap-3 sm:grid-cols-2">
            <div className="surface flex flex-col justify-between p-4">
              <div>
                <span className="grid h-10 w-10 place-items-center rounded-xl border border-[#10E88A]/35 bg-[#10E88A]/12 text-[#10E88A]">
                  <Coins size={18} />
                </span>
                <h3 className="mt-3 font-display text-[14.5px] font-bold text-[#F1F5FF]">
                  Пополнение без лимита
                </h3>
                <p className="mt-1 text-[11.5px] leading-relaxed text-[#F1F5FF]/55">
                  Начислите себе любую сумму виртуальных монет — от 100 до
                  миллиардов. Мгновенно и без ограничений.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDepositOpen(true)}
                className="btn-primary tap mt-3 w-full py-2.5"
              >
                <Zap size={15} /> Пополнить сейчас
              </button>
            </div>

            <div className="surface flex flex-col justify-between p-4">
              <div>
                <span className="grid h-10 w-10 place-items-center rounded-xl border border-[#FFC145]/35 bg-[#FFC145]/12 text-[#FFC145]">
                  <Trophy size={18} />
                </span>
                <h3 className="mt-3 font-display text-[14.5px] font-bold text-[#F1F5FF]">
                  Бонусы за достижения
                </h3>
                <p className="mt-1 text-[11.5px] leading-relaxed text-[#F1F5FF]/55">
                  Каждое достижение приносит монеты и XP. Всего за коллекцию —{" "}
                  {formatCoins(250000, { compact: true })} монет.
                </p>
              </div>
              <Link
                to="/achievements"
                onClick={() => sfx.click()}
                className="btn-ghost tap mt-3 w-full py-2.5"
              >
                <Sparkles size={15} /> Смотреть достижения
              </Link>
            </div>
          </section>
        </div>

        {/* Сводка профиля игрока */}
        <div className="space-y-5">
          <section className="surface p-5">
            <h2 className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F1F5FF]/65">
              Ваш профиль игрока
            </h2>
            <div className="space-y-2.5">
              {[
                ["VIP-статус", tier.name],
                ["Ставка рейкбека", `${(tier.rakebackPct * 100).toFixed(1)}%`],
                ["Баланс", formatCoins(balance)],
                [
                  "Сыграно игр",
                  formatCoins(stats.gamesPlayed, { compact: true }),
                ],
                ["Побед", formatCoins(stats.wins)],
                ["Оборот", formatCoins(stats.totalWagered, { compact: true })],
                [
                  "Макс. выигрыш",
                  formatCoins(stats.biggestWin, { compact: true }),
                ],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="flex items-center justify-between border-b border-[#F1F5FF]/10 pb-1.5 text-[12px] last:border-0 last:pb-0"
                >
                  <span className="text-[#F1F5FF]/55">{k}</span>
                  <span className="num font-mono font-semibold text-[#F1F5FF]">
                    {v}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="surface p-4">
            <h3 className="mb-2 flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#FFA200]">
              <Sparkles size={12} /> Правила привилегий
            </h3>
            <ul className="space-y-1.5 text-[11.5px] leading-relaxed text-[#F1F5FF]/55">
              <li>— Рейкбек начисляется со всего игрового оборота</li>
              <li>— Один бонус дня на аккаунт, сброс в 00:00</li>
              <li>
                — Серия растёт при ежедневном входе и сбрасывается при пропуске
              </li>
              <li>— Награда за уровень = уровень × 750 монет</li>
              <li>— Все бонусы — виртуальные монеты, без реальной стоимости</li>
            </ul>
          </section>
        </div>
      </div>

      <DepositModal open={depositOpen} onClose={() => setDepositOpen(false)} />
    </div>
  );
}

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
import { CASINO_ART } from "@/assets";
import { AnimatedCoins } from "@/components/ui";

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
  const [loungeLoaded, setLoungeLoaded] = useState(true);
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
    <div className="mx-auto max-w-[1560px] px-3 pb-12 sm:px-6">
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div>
          <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-gold-300/75">
            VIP-программа и привилегии
          </p>
          <h1 className="mt-1 flex items-center gap-2.5 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            <Crown size={22} className="text-gold-300" /> VIP клуб и бонусы
          </h1>
          <p className="mt-0.5 text-[12px] text-white/45">
            Мгновенный рейкбек с оборота, ежедневная серия и награды за уровни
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
          {/* VIP LOUNGE & INSTANT RAKEBACK */}
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="surface-gold relative overflow-hidden p-5 sm:p-6"
          >
            {loungeLoaded && (
              <img
                src={CASINO_ART.vipLounge}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                onError={() => setLoungeLoaded(false)}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25"
              />
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0C0E16]/95 via-[#0C0E16]/85 to-[#0C0E16]/45" />

            <div className="relative flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.22em] text-gold-300">
                  <Crown size={12} /> Текущая лига ·{" "}
                  {(tier.rakebackPct * 100).toFixed(1)}% рейкбек
                </p>
                <h2 className="mt-1.5 font-display text-2xl font-extrabold text-white sm:text-3xl">
                  {tier.name}{" "}
                  <span className="text-[16px] font-bold text-gold-300">
                    · Уровень {level.level}
                  </span>
                </h2>
                <p className="mt-1 text-[12.5px] text-white/60">
                  {tier.perk}. Возврат накапливается автоматически с каждой
                  ставки в зале.
                </p>

                <div className="mt-3 max-w-md">
                  <div className="mb-1 flex items-center justify-between text-[11px] text-white/50">
                    <span>До уровня {level.level + 1}</span>
                    <span className="num font-semibold text-gold-200">
                      {formatCoins(level.current)} / {formatCoins(level.needed)}{" "}
                      XP
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/[0.08]">
                    <div
                      className="h-full rounded-full bg-gold-grad transition-all duration-500"
                      style={{ width: `${Math.max(4, level.progress * 100)}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="surface-2 flex w-full flex-col justify-between gap-3 p-4 sm:w-56">
                <div>
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-gold-300/75">
                    Доступный рейкбек
                  </p>
                  <p className="num mt-1 font-display text-[24px] font-extrabold text-gold-100">
                    <AnimatedCoins value={claimableRakeback} />{" "}
                    <span className="text-[13px] font-bold text-gold-300/75">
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

            {/* VIP LADDER */}
            <div className="relative mt-5 grid gap-2 sm:grid-cols-5">
              {VIP_TIERS.map((t) => {
                const active = t.id === tier.id;
                const unlocked = level.level >= t.minLevel;
                return (
                  <div
                    key={t.id}
                    className={cn(
                      "rounded-xl border p-3 transition-colors",
                      active
                        ? "border-gold-400/50 bg-gold-400/12"
                        : unlocked
                          ? "border-white/15 bg-[#12151F]/85"
                          : "border-white/[0.06] bg-black/30 opacity-65",
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="text-[11px] font-extrabold uppercase tracking-wider"
                        style={{ color: t.color }}
                      >
                        {t.name}
                      </span>
                      {unlocked && <Check size={12} className="text-jade-300" />}
                    </div>
                    <p className="num mt-1 font-display text-[15px] font-extrabold text-white">
                      {(t.rakebackPct * 100).toFixed(1)}%
                    </p>
                    <p className="mt-0.5 text-[10.5px] text-white/45">
                      с Ур. {t.minLevel}
                    </p>
                  </div>
                );
              })}
            </div>
          </motion.section>

          {/* DAILY BONUS */}
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="surface relative overflow-hidden p-5 sm:p-6"
          >
            <div className="relative flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.22em] text-gold-300">
                  <CalendarCheck size={12} /> Ежедневный бонус
                </p>
                <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  +{formatCoins(reward)}{" "}
                  <span className="text-[15px] font-bold text-white/45">
                    виртуальных монет
                  </span>
                </h2>
                <p className="mt-1 max-w-md text-[12.5px] text-white/50">
                  Заходите каждый день — серия растёт, и награда тоже. Каждый
                  7-й день платит максимум.
                </p>
                <div className="mt-4 flex items-center gap-3">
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
                    <span className="flex items-center gap-1.5 text-[11.5px] text-white/40">
                      <Clock size={13} /> следующий через{" "}
                      <span className="num font-bold text-gold-200">
                        {countdown}
                      </span>
                    </span>
                  )}
                </div>
              </div>

              <div className="border-l border-white/[0.08] pl-5 text-right sm:text-center">
                <p className="text-[10px] uppercase tracking-[0.18em] text-gold-300/70">
                  Серия
                </p>
                <p className="num font-display text-3xl font-extrabold text-gold-200">
                  {daily.streak}
                </p>
                <p className="text-[10.5px] text-white/40">дней подряд</p>
                <p className="num mt-1 text-[10px] text-white/30">
                  получено {daily.claims} раз
                </p>
              </div>
            </div>

            <div className="relative mt-5 grid grid-cols-7 gap-1.5">
              {week.map((w) => {
                const claimed = daily.streak >= w.day;
                const isNext = daily.streak % 7 === w.day - 1 && canClaim;
                return (
                  <div
                    key={w.day}
                    className={cn(
                      "rounded-xl border px-1 py-2 text-center transition-all",
                      claimed
                        ? "border-gold-400/40 bg-gold-400/12"
                        : isNext
                          ? "border-gold-300/65 bg-gold-400/[0.16] shadow-goldglow"
                          : "border-white/[0.06] bg-black/30",
                    )}
                  >
                    <p
                      className={cn(
                        "text-[10px] font-bold uppercase tracking-wider",
                        claimed ? "text-gold-300" : "text-white/30",
                      )}
                    >
                      День {w.day}
                    </p>
                    <p
                      className={cn(
                        "num mt-1 text-[11px] font-bold",
                        claimed ? "text-white" : "text-white/45",
                      )}
                    >
                      +{formatCoins(w.amount, { compact: true })}
                    </p>
                    {claimed ? (
                      <Check size={11} className="mx-auto mt-1 text-gold-300" />
                    ) : (
                      <div className="mx-auto mt-1 h-2.5 w-2.5 rounded-full border border-white/15" />
                    )}
                  </div>
                );
              })}
            </div>
          </motion.section>

          {/* LEVEL REWARDS */}
          <section className="surface p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="flex items-center gap-2 font-display text-[14px] font-bold text-white">
                  <TrendingUp size={15} className="text-gold-300" /> Награды за
                  уровни
                </h2>
                <p className="text-[11.5px] text-white/40">
                  Автоматически начисляются при повышении уровня
                </p>
              </div>
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-gold-300">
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
                        ? "border-gold-400/40 bg-gold-400/10"
                        : "border-white/[0.06] bg-black/25",
                    )}
                  >
                    <div
                      className={cn(
                        "mx-auto mb-1.5 grid h-9 w-9 place-items-center rounded-lg",
                        reached
                          ? "bg-gold-400/20 text-gold-300"
                          : "bg-white/[0.04] text-white/30",
                      )}
                    >
                      {reached ? <Check size={15} /> : <Trophy size={15} />}
                    </div>
                    <p
                      className={cn(
                        "text-[12px] font-bold",
                        reached ? "text-white" : "text-white/55",
                      )}
                    >
                      Уровень {r.level}
                    </p>
                    <p className="num mt-0.5 text-[11px] font-semibold text-gold-300">
                      +{formatCoins(r.reward, { compact: true })}
                    </p>
                    <p className="mt-1 text-[10px] text-white/35">
                      {reached ? "получено" : "впереди"}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* ACTIONS */}
          <section className="grid gap-3 sm:grid-cols-2">
            <div className="surface flex flex-col justify-between p-4">
              <div>
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-jade-500/12 text-jade-300">
                  <Coins size={18} />
                </span>
                <h3 className="mt-3 font-display text-[14px] font-bold text-white">
                  Пополнение без лимита
                </h3>
                <p className="mt-1 text-[11.5px] leading-relaxed text-white/45">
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
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-gold-400/12 text-gold-300">
                  <Trophy size={18} />
                </span>
                <h3 className="mt-3 font-display text-[14px] font-bold text-white">
                  Бонусы за достижения
                </h3>
                <p className="mt-1 text-[11.5px] leading-relaxed text-white/45">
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

        {/* RIGHT LEDGER */}
        <div className="space-y-5">
          <section className="surface p-5">
            <h2 className="mb-3 font-display text-[13px] font-bold uppercase tracking-[0.16em] text-gold-300/80">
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
                  className="flex items-center justify-between border-b border-white/[0.05] pb-1.5 text-[12px] last:border-0 last:pb-0"
                >
                  <span className="text-white/40">{k}</span>
                  <span className="num font-bold text-white/85">{v}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="border-t border-white/[0.08] pt-4">
            <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-gold-300/75">
              <Sparkles size={12} /> Правила привилегий
            </h3>
            <ul className="space-y-1.5 text-[11.5px] leading-relaxed text-white/45">
              <li>• Рейкбек начисляется со всего игрового оборота</li>
              <li>• Один бонус дня на аккаунт, сброс в 00:00</li>
              <li>
                • Серия растёт при ежедневном входе и сбрасывается при пропуске
              </li>
              <li>• Награда за уровень = уровень × 750 монет</li>
              <li>• Все бонусы — виртуальные монеты, без реальной стоимости</li>
            </ul>
          </section>
        </div>
      </div>

      <DepositModal open={depositOpen} onClose={() => setDepositOpen(false)} />
    </div>
  );
}

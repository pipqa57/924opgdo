import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Gift,
  Sparkles,
  CalendarCheck,
  Coins,
  Wallet,
  Trophy,
  Check,
  Clock,
  Zap,
  TrendingUp,
} from "lucide-react";
import { useStore } from "@/store/store";
import { cn, formatCoins } from "@/lib/format";
import { sfx } from "@/lib/sound";
import { DepositModal } from "@/features/wallet/DepositModal";
import { levelFromXp } from "@/data/achievements";

export function BonusesPage() {
  const daily = useStore((s) => s.daily);
  const claimDaily = useStore((s) => s.claimDaily);
  const canClaim = useStore((s) => s.canClaimDaily());
  const reward = useStore((s) => s.dailyReward());
  const level = useStore((s) => levelFromXp(s.xp));
  const stats = useStore((s) => s.stats);
  const balance = useStore((s) => s.balance);
  const pushToast = useStore((s) => s.pushToast);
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
    <div className="mx-auto max-w-[1500px] px-3 pb-10 sm:px-5">
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight text-text-1 sm:text-3xl">
            <Gift size={22} className="text-money" /> Бонусы и награды
          </h1>
          <p className="mt-1 text-body-sm text-text-3">
            Ежедневные награды, уровни и виртуальные пополнения
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDepositOpen(true)}
          className="btn-brand py-2.5"
        >
          <Coins size={15} /> Пополнить баланс
        </button>
      </div>

      {/* Бонусы — вкладка кошелька: возврат к операциям и к остальным разделам аккаунта */}
      <div className="mt-3 flex gap-1.5 border-b border-line-subtle pb-2">
        <Link to="/wallet" className="chip tap">
          <Wallet size={13} /> Операции
        </Link>
        <span className="chip border-brand/40 bg-brand/10 text-brand tap">
          <Gift size={13} /> Бонусы
        </span>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          {/* DAILY */}
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative overflow-hidden rounded-3xl border border-money/25 bg-gradient-to-br from-money/[0.14] via-surface/85 to-surface/85 p-5 sm:p-6"
          >
            <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-money/20 blur-[80px]" />
            <div className="pointer-events-none absolute -bottom-20 -left-10 h-48 w-48 rounded-full bg-win/10 blur-[70px]" />

            <div className="relative flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="chip border-money/30 bg-money/10 text-money">
                  <CalendarCheck size={11} /> Ежедневный бонус
                </span>
                <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-text-1 sm:text-3xl">
                  +{formatCoins(reward)}{" "}
                  <span className="text-body font-bold text-text-3">
                    виртуальных монет
                  </span>
                </h2>
                <p className="mt-1 max-w-md text-body-sm text-text-2">
                  Заходите каждый день — серия растёт, и награда тоже. Каждый
                  7-й день платит максимум.
                </p>
                <div className="mt-4 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={claim}
                    disabled={!canClaim}
                    className={cn(
                      "btn-win px-6 py-3.5 text-body",
                      !canClaim && "opacity-45",
                    )}
                  >
                    <Gift size={17} />{" "}
                    {canClaim
                      ? `Забрать +${formatCoins(reward)}`
                      : "Бонус получен"}
                  </button>
                  {!canClaim && (
                    <span className="flex items-center gap-1.5 text-body-sm text-text-3">
                      <Clock size={13} /> следующий через{" "}
                      <span className="num font-bold text-text-2">
                        {countdown}
                      </span>
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-line-strong bg-black/25 px-4 py-3 text-center">
                <p className="text-caption uppercase tracking-wider text-text-3">
                  Серия
                </p>
                <p className="num font-display text-3xl font-extrabold text-money">
                  {daily.streak}
                </p>
                <p className="text-caption text-text-3">дней подряд</p>
                <p className="num mt-1 text-caption text-text-3">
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
                        ? "border-money/35 bg-money/10"
                        : isNext
                          ? "border-money/50 bg-money/[0.14] shadow-e2"
                          : "border-line-strong bg-overlay",
                    )}
                  >
                    <p
                      className={cn(
                        "text-caption sm:text-caption font-bold uppercase tracking-wider",
                        claimed ? "text-money" : "text-text-3",
                      )}
                    >
                      День {w.day}
                    </p>
                    <p
                      className={cn(
                        "num mt-1 text-caption font-bold",
                        claimed ? "text-text-1" : "text-text-3",
                      )}
                    >
                      +{formatCoins(w.amount, { compact: true })}
                    </p>
                    {claimed ? (
                      <Check size={11} className="mx-auto mt-1 text-money" />
                    ) : (
                      <div className="mx-auto mt-1 h-2.5 w-2.5 rounded-full border border-line-subtle" />
                    )}
                  </div>
                );
              })}
            </div>
          </motion.section>

          {/* LEVEL REWARDS */}
          <section className="surface p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="flex items-center gap-2 font-display text-body font-bold text-text-1">
                  <TrendingUp size={15} className="text-brand" /> Награды
                  за уровни
                </h2>
                <p className="text-caption text-text-3">
                  Автоматически начисляются при повышении уровня
                </p>
              </div>
              <span className="chip border-brand/30 bg-brand/10 text-brand">
                ваш уровень {level.level}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {levelRewards.map((r) => {
                const reached = level.level >= r.level;
                return (
                  <div
                    key={r.level}
                    className={cn(
                      "rounded-xl border p-3 text-center",
                      reached
                        ? "border-brand/30 bg-brand/[0.08]"
                        : "border-line-strong bg-overlay",
                    )}
                  >
                    <div
                      className={cn(
                        "mx-auto mb-1.5 grid h-9 w-9 place-items-center rounded-lg",
                        reached
                          ? "bg-brand/20 text-brand"
                          : "bg-overlay text-text-3",
                      )}
                    >
                      {reached ? <Check size={15} /> : <Trophy size={15} />}
                    </div>
                    <p
                      className={cn(
                        "text-body-sm font-bold",
                        reached ? "text-text-1" : "text-text-2",
                      )}
                    >
                      Уровень {r.level}
                    </p>
                    <p className="num mt-0.5 text-caption text-money/85">
                      +{formatCoins(r.reward, { compact: true })}
                    </p>
                    <p className="mt-1 text-caption sm:text-caption text-text-3">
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
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-win/12 text-win">
                  <Coins size={18} />
                </span>
                <h3 className="mt-3 font-display text-body font-bold text-text-1">
                  Пополнение без лимита
                </h3>
                <p className="mt-1 text-body-sm leading-relaxed text-text-3">
                  Начислите себе любую сумму виртуальных монет — от 100 до
                  миллиардов. Мгновенно и без ограничений.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDepositOpen(true)}
                className="btn-brand mt-3 w-full py-2.5"
              >
                <Zap size={15} /> Пополнить сейчас
              </button>
            </div>

            <div className="surface flex flex-col justify-between p-4">
              <div>
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-money/12 text-money">
                  <Trophy size={18} />
                </span>
                <h3 className="mt-3 font-display text-body font-bold text-text-1">
                  Бонусы за достижения
                </h3>
                <p className="mt-1 text-body-sm leading-relaxed text-text-3">
                  Каждое достижение приносит монеты и XP. Всего за коллекцию —{" "}
                  {formatCoins(250000, { compact: true })} монет.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  sfx.click();
                  pushToast({
                    title: "Достижения",
                    description: "Откройте раздел «Достижения» в меню",
                    variant: "info",
                  });
                }}
                className="btn-line mt-3 w-full py-2.5"
              >
                <Sparkles size={15} /> Смотреть достижения
              </button>
            </div>
          </section>
        </div>

        {/* RIGHT */}
        <div className="space-y-4">
          <section className="surface p-4">
            <h2 className="mb-3 font-display text-body font-bold text-text-1">
              Ваш профиль игрока
            </h2>
            <div className="space-y-2">
              {[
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
                  className="flex items-center justify-between text-body-sm"
                >
                  <span className="text-text-3">{k}</span>
                  <span className="num font-bold text-text-1">{v}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-line-strong bg-overlay p-4">
            <h3 className="mb-2 flex items-center gap-1.5 text-caption font-bold uppercase tracking-wider text-text-3">
              <Sparkles size={12} /> Правила бонусов
            </h3>
            <ul className="space-y-1.5 text-caption leading-relaxed text-text-3">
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

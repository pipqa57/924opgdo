import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Gift,
  Sparkles,
  CalendarCheck,
  Coins,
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
    <div className="mx-auto w-full max-w-[1500px] px-3 pb-10 sm:px-5">
      <div className="page-head mt-4">
        <div>
          <h1 className="page-title">
            <span className="grid h-8 w-8 place-items-center rounded-md bg-gold-400/12 text-gold-300 sm:h-9 sm:w-9">
              <Gift size={18} />
            </span>
            Бонусы и награды
          </h1>
          <p className="page-sub">
            Ежедневные награды, уровни и виртуальные пополнения
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDepositOpen(true)}
          className="btn-primary tap px-4 text-[13px]"
        >
          <Coins size={15} /> Пополнить баланс
        </button>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          {/* DAILY */}
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="edge-light relative overflow-hidden rounded-3xl border border-gold-400/[0.28] p-5 shadow-e3 sm:p-6"
            style={{
              background:
                "radial-gradient(110% 130% at 100% 0%, rgba(var(--gold-rgb),0.16), transparent 58%), radial-gradient(80% 90% at 0% 100%, rgba(var(--accent-rgb),0.09), transparent 60%), linear-gradient(160deg, #171927 0%, #0c0e16 100%)",
            }}
          >
            <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-gold-400/20 blur-[80px]" />
            <div className="pointer-events-none absolute -bottom-20 -left-10 h-48 w-48 rounded-full bg-jade-400/10 blur-[70px]" />

            <div className="relative flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="chip border-gold-400/30 bg-gold-400/10 text-gold-300">
                  <CalendarCheck size={11} /> Ежедневный бонус
                </span>
                <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  +{formatCoins(reward)}{" "}
                  <span className="text-[15px] font-bold text-white/40">
                    виртуальных монет
                  </span>
                </h2>
                <p className="mt-1 max-w-md text-[12.5px] text-white/45">
                  Заходите каждый день — серия растёт, и награда тоже. Каждый
                  7-й день платит максимум.
                </p>
                <div className="mt-4 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={claim}
                    disabled={!canClaim}
                    className={cn(
                      "btn-gold px-6 py-3.5 text-[14px]",
                      !canClaim && "opacity-45",
                    )}
                  >
                    <Gift size={17} />{" "}
                    {canClaim
                      ? `Забрать +${formatCoins(reward)}`
                      : "Бонус получен"}
                  </button>
                  {!canClaim && (
                    <span className="flex items-center gap-1.5 text-[11.5px] text-white/35">
                      <Clock size={13} /> следующий через{" "}
                      <span className="num font-bold text-white/60">
                        {countdown}
                      </span>
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-black/25 px-4 py-3 text-center">
                <p className="text-[10px] uppercase tracking-wider text-white/30">
                  Серия
                </p>
                <p className="num font-display text-3xl font-extrabold text-gold-300">
                  {daily.streak}
                </p>
                <p className="text-[10px] text-white/30">дней подряд</p>
                <p className="num mt-1 text-[10px] text-white/25">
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
                        ? "border-gold-400/35 bg-gold-400/10"
                        : isNext
                          ? "border-gold-400/50 bg-gold-400/[0.14] shadow-goldglow"
                          : "border-white/[0.06] bg-white/[0.02]",
                    )}
                  >
                    <p
                      className={cn(
                        "text-[9px] font-bold uppercase tracking-[0.14em]",
                        claimed ? "text-gold-300" : "text-white/25",
                      )}
                    >
                      День {w.day}
                    </p>
                    <p
                      className={cn(
                        "num mt-1 text-[11px] font-bold",
                        claimed ? "text-white" : "text-white/40",
                      )}
                    >
                      +{formatCoins(w.amount, { compact: true })}
                    </p>
                    {claimed ? (
                      <Check size={11} className="mx-auto mt-1 text-gold-400" />
                    ) : (
                      <div className="mx-auto mt-1 h-2.5 w-2.5 rounded-full border border-white/10" />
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
                <h2 className="flex items-center gap-2 font-display text-[13px] font-extrabold text-white">
                  <TrendingUp size={15} className="text-orchid-300" /> Награды
                  за уровни
                </h2>
                <p className="text-[11px] text-white/30">
                  Автоматически начисляются при повышении уровня
                </p>
              </div>
              <span className="chip border-orchid-400/30 bg-orchid-500/10 text-orchid-300">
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
                      "rounded-lg border p-3 text-center",
                      reached
                        ? "border-orchid-400/30 bg-orchid-500/[0.08]"
                        : "border-white/[0.06] bg-white/[0.02]",
                    )}
                  >
                    <div
                      className={cn(
                        "mx-auto mb-1.5 grid h-9 w-9 place-items-center rounded-lg",
                        reached
                          ? "bg-orchid-500/20 text-orchid-300"
                          : "bg-white/[0.04] text-white/25",
                      )}
                    >
                      {reached ? <Check size={15} /> : <Trophy size={15} />}
                    </div>
                    <p
                      className={cn(
                        "text-[11.5px] font-bold",
                        reached ? "text-white" : "text-white/50",
                      )}
                    >
                      Уровень {r.level}
                    </p>
                    <p className="num mt-0.5 text-[11px] text-gold-400/85">
                      +{formatCoins(r.reward, { compact: true })}
                    </p>
                    <p className="mt-1 text-[10px] text-white/25">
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
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-jade-500/12 text-jade-300">
                  <Coins size={18} />
                </span>
                <h3 className="mt-3 font-display text-[13.5px] font-extrabold tracking-tight text-white">
                  Пополнение без лимита
                </h3>
                <p className="mt-1 text-[11.5px] leading-relaxed text-white/40">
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
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-gold-500/12 text-gold-300">
                  <Trophy size={18} />
                </span>
                <h3 className="mt-3 font-display text-[13.5px] font-extrabold tracking-tight text-white">
                  Бонусы за достижения
                </h3>
                <p className="mt-1 text-[11.5px] leading-relaxed text-white/40">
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
                className="btn-ghost mt-3 w-full py-2.5"
              >
                <Sparkles size={15} /> Смотреть достижения
              </button>
            </div>
          </section>
        </div>

        {/* RIGHT */}
        <div className="space-y-4">
          <section className="surface p-4">
            <h2 className="mb-3 font-display text-[13.5px] font-extrabold tracking-tight text-white">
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
                  className="flex items-center justify-between text-[12px]"
                >
                  <span className="text-white/35">{k}</span>
                  <span className="num font-bold text-white/80">{v}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4">
            <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/35">
              <Sparkles size={12} /> Правила бонусов
            </h3>
            <ul className="space-y-1.5 text-[11px] leading-relaxed text-white/35">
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

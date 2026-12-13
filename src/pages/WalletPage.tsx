import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Wallet,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  Gift,
  Trophy,
  Settings2,
  Search,
  TrendingUp,
  TrendingDown,
  Info,
  Coins,
  ShoppingBag,
  Shirt,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useStore } from "@/store/store";
import { cn, formatCoins, formatSigned, formatDate } from "@/lib/format";
import { DepositModal } from "@/features/wallet/DepositModal";
import {
  foxCashbackFromEquipped,
  MAX_FOX_CASHBACK_PCT,
} from "@/data/foxWardrobe";
import type { TxType } from "@/types";
import { StatTile, Modal, AmountInput, AnimatedCoins } from "@/components/ui";
import { sfx } from "@/lib/sound";

const TX_META: Record<
  TxType,
  { label: string; icon: typeof Wallet; tone: string }
> = {
  deposit: {
    label: "Пополнение",
    icon: ArrowDownLeft,
    tone: "text-[#10D981] bg-[#10D981]/12",
  },
  bet: {
    label: "Ставка",
    icon: ArrowUpRight,
    tone: "text-[#C5CCE2] bg-[#232738]",
  },
  win: {
    label: "Выигрыш",
    icon: TrendingUp,
    tone: "text-[#FFA200] bg-[#FFA200]/12",
  },
  bonus: {
    label: "Бонус",
    icon: Gift,
    tone: "text-[#9F88FF] bg-[#9F88FF]/12",
  },
  adjust: {
    label: "Корректировка",
    icon: Settings2,
    tone: "text-[#38C0FF] bg-[#38C0FF]/12",
  },
  achievement: {
    label: "Достижение",
    icon: Trophy,
    tone: "text-[#FFA200] bg-[#FFA200]/12",
  },
  refund: {
    label: "Возврат",
    icon: ArrowDownLeft,
    tone: "text-[#38C0FF] bg-[#38C0FF]/12",
  },
  shop: {
    label: "Магазин лисы",
    icon: ShoppingBag,
    tone: "text-[#FFC65C] bg-[#FFA200]/14",
  },
};

const FILTERS: { key: TxType | "all"; label: string }[] = [
  { key: "all", label: "Все" },
  { key: "deposit", label: "Пополнения" },
  { key: "bet", label: "Ставки" },
  { key: "win", label: "Выигрыши" },
  { key: "bonus", label: "Бонусы" },
  { key: "shop", label: "Магазин лисы" },
  { key: "achievement", label: "Достижения" },
  { key: "adjust", label: "Корректировки" },
];

export function WalletPage() {
  const balance = useStore((s) => s.balance);
  const deposit = useStore((s) => s.deposit);
  const transactions = useStore((s) => s.transactions);
  const stats = useStore((s) => s.stats);
  const setBalance = useStore((s) => s.setBalance);
  const foxEquipped = useStore((s) => s.foxWardrobe?.equipped);
  const foxCashbackPct = useMemo(
    () => foxCashbackFromEquipped(foxEquipped),
    [foxEquipped],
  );
  const quickCryptoAmount = 10000 + 500 + Math.round(10000 * (foxCashbackPct / 100));
  const [depositOpen, setDepositOpen] = useState(false);
  const [setOpen, setSetOpen] = useState(false);
  const [target, setTarget] = useState(balance);
  const [cashMode, setCashMode] = useState<"add" | "withdraw">("add");
  const [filter, setFilter] = useState<TxType | "all">("all");
  const [query, setQuery] = useState("");

  const totalDeposits = useMemo(
    () =>
      transactions
        .filter((t) => t.type === "deposit")
        .reduce((a, t) => a + t.amount, 0),
    [transactions],
  );

  const filtered = useMemo(() => {
    let list = transactions;
    if (filter !== "all") list = list.filter((t) => t.type === filter);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((t) => t.note.toLowerCase().includes(q));
    }
    return list;
  }, [transactions, filter, query]);

  return (
    <div className="mx-auto max-w-[1460px] px-4 pb-12 sm:px-6 lg:px-8">
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div>
          <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.22em] text-[#FFA200]">
            Касса казино
          </p>
          <h1 className="mt-1 flex items-center gap-2.5 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            <Wallet size={22} className="text-[#FFA200]" /> Виртуальный кошелёк
          </h1>
          <p className="mt-0.5 text-[12px] text-[#8F96B2]">
            Пополнения без лимита · только виртуальные монеты
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setTarget(balance);
              setSetOpen(true);
              sfx.click();
            }}
            className="btn-ghost tap py-2.5"
          >
            <Settings2 size={15} /> Установить баланс
          </button>
          <button
            type="button"
            onClick={() => setDepositOpen(true)}
            className="btn-primary tap py-2.5"
          >
            <Plus size={16} /> Пополнить
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[410px_minmax(0,1fr)]">
        <div className="space-y-4">
          {/* Промо-карточка +5% как на референсе */}
          <div className="relative overflow-hidden rounded-2xl border border-[#FFA200]/35 bg-gradient-to-br from-[#1B1E2B] via-[#281F1A] to-[#4A2506] p-5 shadow-[0_18px_36px_-18px_rgba(255,140,0,0.45)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-5 -right-5 grid h-24 w-24 rotate-12 place-items-center rounded-full border-4 border-[#FFB830]/55 bg-[#FFA200]/20"
            >
              <Coins size={32} className="text-[#FFD675]/80" />
            </div>
            <p className="font-display text-[10px] font-black uppercase tracking-[0.18em] text-white/80">
              LUMEN CASINO
            </p>
            <div className="mt-1 flex items-baseline gap-2.5">
              <span className="font-display text-[36px] font-black leading-none text-[#FFA200]">
                +{5 + MAX_FOX_CASHBACK_PCT}%
              </span>
              <span className="font-display text-[15px] font-extrabold uppercase leading-tight text-white">
                крипто + наряд
                <br />
                3D-лисы
              </span>
            </div>
            <p className="mt-2 inline-block rounded-lg bg-[#13151F]/80 px-2.5 py-1 text-[11px] text-[#D6DDF0]">
              +5% за крипто-симулятор + до +{MAX_FOX_CASHBACK_PCT}% за сеты лисы
            </p>
          </div>

          {/* Сегмент Пополнение / Вывод */}
          <div className="grid grid-cols-2 rounded-xl border border-white/10 bg-[#171A26] p-1">
            <button
              type="button"
              onClick={() => {
                setCashMode("add");
                sfx.click();
              }}
              className={cn(
                "tap h-10 rounded-lg text-[13px] font-extrabold transition-all",
                cashMode === "add"
                  ? "bg-[#FFA200] text-[#140D02]"
                  : "text-[#8F96B2] hover:text-white",
              )}
            >
              Пополнение
            </button>
            <button
              type="button"
              onClick={() => {
                setCashMode("withdraw");
                sfx.click();
              }}
              className={cn(
                "tap h-10 rounded-lg text-[13px] font-extrabold transition-all",
                cashMode === "withdraw"
                  ? "bg-[#FFA200] text-[#140D02]"
                  : "text-[#8F96B2] hover:text-white",
              )}
            >
              Вывод / Сброс
            </button>
          </div>

          {cashMode === "add" ? (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDepositOpen(true)}
                className="tap flex min-h-[112px] flex-col justify-between rounded-2xl border border-[#FFC44D] bg-gradient-to-br from-[#FFB000] to-[#EE7A00] p-3.5 text-left text-[#140D02] shadow-[0_12px_24px_-10px_rgba(255,162,0,0.65)]"
              >
                <span className="inline-block w-fit rounded-md bg-[#181B27]/85 px-2 py-0.5 font-mono text-[10px] font-extrabold text-white">
                  0%
                </span>
                <div className="flex items-center justify-center gap-1.5 text-[14px] font-extrabold">
                  Пополнение{" "}
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-white font-mono text-[10px] font-black text-[#E57200]">
                    L
                  </span>
                </div>
                <p className="text-center font-mono text-[11px] font-bold text-[#140D02]/80">
                  от 100 L
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  deposit(
                    quickCryptoAmount,
                    foxCashbackPct > 0
                      ? `Крипто-симулятор (+5% бонус, +${foxCashbackPct}% кешбек лисы)`
                      : "Крипто-симулятор (+5% бонус)",
                  );
                  sfx.coin();
                }}
                className="tap flex min-h-[112px] flex-col justify-between rounded-2xl border border-white/10 bg-[#202434] p-3.5 text-left text-white transition-colors hover:border-[#FFA200]/55"
              >
                <span className="inline-block w-fit rounded-md bg-[#FFA200]/18 px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#FFA200]">
                  +{5 + foxCashbackPct}% БОНУС
                </span>
                <div className="text-center">
                  <p className="font-display text-[13px] font-extrabold">
                    КРИПТА
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#8F96B2]">
                    ₮ · ₿ · Ξ · ◈
                  </p>
                </div>
                <p className="text-center font-mono text-[10.5px] font-semibold text-[#10D981]">
                  +{formatCoins(quickCryptoAmount)} L в 1 клик
                </p>
              </button>
            </div>
          ) : (
            <div className="surface p-4">
              <p className="font-display text-[14px] font-bold text-white">
                Симулятор вывода средств
              </p>
              <p className="mt-1 text-[12px] leading-relaxed text-[#8F96B2]">
                Реальные выплаты не производятся — используйте быструю настройку
                для установки точного тестового баланса.
              </p>
              <button
                type="button"
                onClick={() => {
                  setTarget(balance);
                  setSetOpen(true);
                }}
                className="btn-ghost tap mt-3 w-full py-2.5 text-[12.5px]"
              >
                <Settings2 size={14} /> Задать точный баланс
              </button>
            </div>
          )}

          {/* Блок кешбека от наряда лисы */}
          <Link
            to="/fox-shop"
            onClick={() => sfx.click()}
            className="surface flex items-center justify-between gap-3 p-3.5 transition-colors hover:border-[#FFA200]/45"
          >
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#FFA200]">
                Кешбек от наряда лисы
              </p>
              <p className="mt-0.5 text-[12px] font-semibold text-white">
                {foxCashbackPct > 0
                  ? `Активен бонус +${foxCashbackPct}% ко всем пополнениям`
                  : `Нарядите 3D-лису и получайте до +${MAX_FOX_CASHBACK_PCT}%`}
              </p>
            </div>
            <span className="tap inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#FFA200]/15 px-3 text-[11.5px] font-bold text-[#FFC65C]">
              <Shirt size={14} /> Гардероб
            </span>
          </Link>

          {/* Карточка текущего баланса */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="surface-gold relative overflow-hidden p-5"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#8F96B2]">
                  Баланс
                </p>
                <p className="num mt-1.5 font-display text-[32px] font-extrabold leading-none text-white">
                  <AnimatedCoins value={balance} />
                </p>
                <p className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#8F96B2]">
                  виртуальных монет
                </p>
              </div>
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#FFA200] font-display text-[16px] font-black text-[#140D02] shadow-[0_6px_18px_rgba(255,162,0,0.35)]">
                L
              </span>
            </div>
            <div className="mt-5 grid grid-cols-2 divide-x divide-white/10 border-t border-white/10 pt-3">
              <div className="pr-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#8F96B2]">
                  Всего пополнено
                </p>
                <p className="num mt-0.5 text-[13.5px] font-semibold text-white">
                  {formatCoins(totalDeposits)}
                </p>
              </div>
              <div className="pl-3 text-right">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#8F96B2]">
                  Оборот
                </p>
                <p className="num mt-0.5 text-[13.5px] font-semibold text-white">
                  {formatCoins(stats.totalWagered)}
                </p>
              </div>
            </div>
          </motion.div>

          <div className="grid grid-cols-2 gap-3">
            <StatTile
              label="Выиграно"
              value={formatCoins(stats.totalWon, { compact: true })}
              tone="jade"
              icon={<TrendingUp size={14} />}
            />
            <StatTile
              label="Чистый итог"
              value={formatSigned(stats.netProfit)}
              tone={stats.netProfit >= 0 ? "jade" : "ruby"}
              icon={
                stats.netProfit >= 0 ? (
                  <TrendingUp size={14} />
                ) : (
                  <TrendingDown size={14} />
                )
              }
            />
          </div>

          <div className="flex items-start gap-2 border-t border-white/10 pt-3 text-[11.5px] leading-relaxed text-[#8F96B2]">
            <Info size={14} className="mt-0.5 shrink-0 text-[#FFA200]" />
            <p>
              Монеты начисляются мгновенно и не имеют денежной стоимости. Карты,
              криптовалюта и вывод средств не используются.
            </p>
          </div>
        </div>

        {/* Журнал операций */}
        <div className="surface overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.08] px-4 py-3">
            <h2 className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#C5CCE2]">
              История операций
            </h2>
            <div className="relative ml-auto">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#8F96B2]"
              />
              <input
                type="search"
                inputMode="search"
                enterKeyHint="search"
                autoComplete="off"
                aria-label="Поиск по операциям"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Поиск"
                className="input h-8 w-36 py-1 pl-7 text-[12px]"
              />
            </div>
          </div>
          <div className="scrollbar-none flex gap-1 overflow-x-auto border-b border-white/[0.08] px-3 py-2">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={cn(
                  "tap h-9 shrink-0 rounded-xl px-3 font-mono text-[11px] font-bold uppercase tracking-[0.1em] transition-colors sm:h-8",
                  filter === f.key
                    ? "bg-[#FFA200] text-[#140D02]"
                    : "text-[#8F96B2] hover:text-white",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="max-h-[620px] overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="py-12 text-center text-[12.5px] text-[#8F96B2]">
                Операций не найдено
              </p>
            ) : (
              filtered.map((t) => {
                const meta = TX_META[t.type];
                const Icon = meta.icon;
                return (
                  <div
                    key={t.id}
                    className="flex items-center gap-3 border-b border-white/[0.06] px-4 py-2.5 last:border-0 hover:bg-[#232738]/60"
                  >
                    <span
                      className={cn(
                        "grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/10",
                        meta.tone,
                      )}
                    >
                      <Icon size={14} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-semibold text-white">
                        {t.note}
                      </p>
                      <p className="font-mono text-[10.5px] text-[#8F96B2]">
                        {meta.label} · {formatDate(t.createdAt, { time: true })}
                      </p>
                    </div>
                    <div className="text-right">
                      <p
                        className={cn(
                          "num font-mono text-[12.5px] font-bold",
                          t.amount >= 0 ? "text-[#10D981]" : "text-[#C5CCE2]",
                        )}
                      >
                        {t.amount >= 0 ? "+" : "−"}
                        {formatCoins(Math.abs(t.amount))}
                      </p>
                      <p className="num font-mono text-[10px] text-[#8F96B2]/75">
                        {formatCoins(t.balanceAfter)}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      <DepositModal open={depositOpen} onClose={() => setDepositOpen(false)} />

      <Modal
        open={setOpen}
        onClose={() => setSetOpen(false)}
        title="Установить точный баланс"
        subtitle="Полезно для тестирования конкретной суммы"
        footer={
          <button
            type="button"
            className="btn-primary tap w-full py-3"
            onClick={() => {
              setBalance(target);
              setSetOpen(false);
            }}
          >
            Применить баланс {formatCoins(target)}
          </button>
        }
      >
        <div className="space-y-3">
          <AmountInput
            value={target}
            onChange={setTarget}
            min={0}
            step={1000}
            max={999_999_999_999}
          />
          <div className="grid grid-cols-2 gap-1.5 min-[380px]:grid-cols-4">
            {[0, 10000, 100000, 1000000].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setTarget(v)}
                className="tap btn-soft py-2 text-[12px]"
              >
                {v === 0 ? "Обнулить" : formatCoins(v, { compact: true })}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-[#8F96B2]">
            Разница будет записана в историю операций как «Корректировка
            баланса».
          </p>
        </div>
      </Modal>
    </div>
  );
}

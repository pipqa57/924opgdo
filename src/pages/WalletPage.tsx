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
} from "lucide-react";
import { useStore } from "@/store/store";
import { cn, formatCoins, formatSigned, formatDate } from "@/lib/format";
import { DepositModal } from "@/features/wallet/DepositModal";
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
    tone: "text-jade-300 bg-jade-500/12",
  },
  bet: {
    label: "Ставка",
    icon: ArrowUpRight,
    tone: "text-white/55 bg-white/[0.06]",
  },
  win: {
    label: "Выигрыш",
    icon: TrendingUp,
    tone: "text-gold-300 bg-gold-400/12",
  },
  bonus: {
    label: "Бонус",
    icon: Gift,
    tone: "text-orchid-300 bg-orchid-500/12",
  },
  adjust: {
    label: "Корректировка",
    icon: Settings2,
    tone: "text-sky-300 bg-sky-500/12",
  },
  achievement: {
    label: "Достижение",
    icon: Trophy,
    tone: "text-gold-300 bg-gold-400/12",
  },
  refund: {
    label: "Возврат",
    icon: ArrowDownLeft,
    tone: "text-sky-300 bg-sky-500/12",
  },
};

const FILTERS: { key: TxType | "all"; label: string }[] = [
  { key: "all", label: "Все" },
  { key: "deposit", label: "Пополнения" },
  { key: "bet", label: "Ставки" },
  { key: "win", label: "Выигрыши" },
  { key: "bonus", label: "Бонусы" },
  { key: "adjust", label: "Корректировки" },
];

export function WalletPage() {
  const balance = useStore((s) => s.balance);
  const transactions = useStore((s) => s.transactions);
  const stats = useStore((s) => s.stats);
  const setBalance = useStore((s) => s.setBalance);
  const [depositOpen, setDepositOpen] = useState(false);
  const [setOpen, setSetOpen] = useState(false);
  const [target, setTarget] = useState(balance);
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
    <div className="mx-auto max-w-[1560px] px-3 pb-12 sm:px-6">
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-b border-gold-400/15 pb-4">
        <div>
          <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-gold-300/70">
            Касса клуба
          </p>
          <h1 className="mt-1 flex items-center gap-2.5 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            <Wallet size={22} className="text-gold-300" /> Виртуальный кошелёк
          </h1>
          <p className="mt-0.5 text-[12px] text-white/40">
            Пополнения без лимита · только виртуальные монеты
          </p>
        </div>
        <div className="flex gap-2">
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

      <div className="mt-5 grid gap-5 lg:grid-cols-[380px_minmax(0,1fr)]">
        {/* CARD + TELEMETRY */}
        <div className="space-y-4">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="surface-gold relative overflow-hidden p-5"
          >
            <div
              className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full opacity-35 blur-3xl"
              style={{
                background:
                  "radial-gradient(circle, rgba(var(--gold-rgb),0.48), transparent 70%)",
              }}
            />
            <div className="relative">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-gold-300/75">
                    Баланс
                  </p>
                  <p className="num mt-1.5 font-display text-[34px] font-extrabold leading-none text-gold-100">
                    <AnimatedCoins value={balance} />
                  </p>
                  <p className="mt-1 text-[11px] text-white/40">
                    виртуальных монет
                  </p>
                </div>
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-gold-grad text-[15px] font-black text-[#1d1405] shadow-goldglow">
                  L
                </span>
              </div>
              <div className="mt-5 grid grid-cols-2 divide-x divide-gold-400/20 border-t border-gold-400/20 pt-3">
                <div className="pr-3">
                  <p className="text-[10px] uppercase tracking-wider text-white/35">
                    Всего пополнено
                  </p>
                  <p className="num text-[13px] font-bold text-white/80">
                    {formatCoins(totalDeposits)}
                  </p>
                </div>
                <div className="pl-3 text-right">
                  <p className="text-[10px] uppercase tracking-wider text-white/35">
                    Оборот
                  </p>
                  <p className="num text-[13px] font-bold text-white/80">
                    {formatCoins(stats.totalWagered)}
                  </p>
                </div>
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

          <div className="flex items-start gap-2 border-t border-gold-400/15 pt-3 text-[11.5px] leading-relaxed text-white/40">
            <Info size={14} className="mt-0.5 shrink-0 text-gold-300/60" />
            <p>
              Монеты начисляются мгновенно и не имеют денежной стоимости. Карты,
              криптовалюта и вывод средств не используются.
            </p>
          </div>
        </div>

        {/* TRANSACTIONS LEDGER */}
        <div className="surface overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 border-b border-gold-400/15 px-4 py-3">
            <h2 className="font-display text-[13px] font-bold uppercase tracking-[0.16em] text-gold-300/80">
              История операций
            </h2>
            <div className="relative ml-auto">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gold-300/45"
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
          <div className="scrollbar-none flex gap-1 overflow-x-auto border-b border-white/[0.06] px-3 py-2">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={cn(
                  "tap h-9 shrink-0 rounded-lg px-3 text-[11.5px] font-semibold transition-colors sm:h-8",
                  filter === f.key
                    ? "bg-gold-400/15 text-gold-200"
                    : "text-white/40 hover:text-white/80",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="max-h-[560px] overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="py-12 text-center text-[12.5px] text-white/30">
                Операций не найдено
              </p>
            ) : (
              filtered.map((t) => {
                const meta = TX_META[t.type];
                const Icon = meta.icon;
                return (
                  <div
                    key={t.id}
                    className="flex items-center gap-3 border-b border-white/[0.04] px-4 py-2.5 last:border-0 hover:bg-gold-400/[0.025]"
                  >
                    <span
                      className={cn(
                        "grid h-8 w-8 shrink-0 place-items-center rounded-lg",
                        meta.tone,
                      )}
                    >
                      <Icon size={14} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-semibold text-white/85">
                        {t.note}
                      </p>
                      <p className="text-[10.5px] text-white/35">
                        {meta.label} · {formatDate(t.createdAt, { time: true })}
                      </p>
                    </div>
                    <div className="text-right">
                      <p
                        className={cn(
                          "num text-[12.5px] font-bold",
                          t.amount >= 0 ? "text-jade-300" : "text-white/55",
                        )}
                      >
                        {t.amount >= 0 ? "+" : "−"}
                        {formatCoins(Math.abs(t.amount))}
                      </p>
                      <p className="num text-[10px] text-white/30">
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
          <p className="text-[11px] text-white/35">
            Разница будет записана в историю операций как «Корректировка
            баланса».
          </p>
        </div>
      </Modal>
    </div>
  );
}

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
import { StatTile, Modal, AmountInput } from "@/components/ui";
import { sfx } from "@/lib/sound";

const TX_META: Record<
  TxType,
  { label: string; icon: typeof Wallet; tone: string }
> = {
  deposit: {
    label: "Пополнение",
    icon: ArrowDownLeft,
    tone: "text-win bg-win/12",
  },
  bet: {
    label: "Ставка",
    icon: ArrowUpRight,
    tone: "text-text-2 bg-overlay",
  },
  win: {
    label: "Выигрыш",
    icon: TrendingUp,
    tone: "text-money bg-money/12",
  },
  bonus: {
    label: "Бонус",
    icon: Gift,
    tone: "text-brand bg-brand/12",
  },
  adjust: {
    label: "Корректировка",
    icon: Settings2,
    tone: "text-info bg-info/12",
  },
  achievement: {
    label: "Достижение",
    icon: Trophy,
    tone: "text-money bg-money/12",
  },
  refund: {
    label: "Возврат",
    icon: ArrowDownLeft,
    tone: "text-info bg-info/12",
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
    <div className="mx-auto max-w-[1500px] px-3 pb-10 sm:px-5">
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight text-text-1 sm:text-3xl">
            <Wallet size={22} className="text-money" /> Виртуальный кошелёк
          </h1>
          <p className="mt-1 text-body-sm text-text-3">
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
            className="btn-line py-2.5"
          >
            <Settings2 size={15} /> Установить баланс
          </button>
          <button
            type="button"
            onClick={() => setDepositOpen(true)}
            className="btn-brand py-2.5"
          >
            <Plus size={16} /> Пополнить
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-[380px_minmax(0,1fr)]">
        {/* CARD */}
        <div className="space-y-3">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative overflow-hidden rounded-2xl border border-line-strong bg-gradient-to-br from-raised via-surface to-base p-5"
          >
            <div
              className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full opacity-40 blur-3xl"
              style={{
                background:
                  "radial-gradient(circle, rgba(var(--brand-rgb),0.6), transparent 70%)",
              }}
            />
            <div className="pointer-events-none absolute inset-0 opacity-[0.06]">
              <div className="absolute -left-6 top-8 h-32 w-32 rotate-12 rounded-3xl border border-white" />
              <div className="absolute right-4 top-20 h-20 w-20 -rotate-12 rounded-2xl border border-white" />
            </div>
            <div className="relative">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-caption font-bold uppercase tracking-[0.2em] text-text-3">
                    Баланс
                  </p>
                  <p className="num mt-1.5 font-display text-h1 font-extrabold leading-none text-text-1">
                    {formatCoins(balance)}
                  </p>
                  <p className="mt-1 text-caption text-text-3">
                    виртуальных монет
                  </p>
                </div>
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-money/15 text-body font-black text-money shadow-e2">
                  L
                </span>
              </div>
              <div className="mt-5 flex items-end justify-between">
                <div>
                  <p className="text-caption sm:text-caption uppercase tracking-wider text-text-3">
                    Всего пополнено
                  </p>
                  <p className="num text-body-sm font-bold text-text-2">
                    {formatCoins(totalDeposits)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-caption sm:text-caption uppercase tracking-wider text-text-3">
                    Оборот
                  </p>
                  <p className="num text-body-sm font-bold text-text-2">
                    {formatCoins(stats.totalWagered)}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>

          <div className="grid grid-cols-2 gap-2.5">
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

          <div className="flex items-start gap-2 rounded-xl border border-line-strong bg-overlay p-3">
            <Info size={14} className="mt-0.5 shrink-0 text-text-3" />
            <p className="text-caption leading-relaxed text-text-3">
              Монеты начисляются мгновенно и не имеют денежной стоимости. Карты,
              криптовалюта и вывод средств не используются.
            </p>
          </div>
        </div>

        {/* TRANSACTIONS */}
        <div className="surface overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 border-b border-line-strong px-4 py-3">
            <h2 className="font-display text-body font-bold uppercase tracking-[0.12em] text-text-2">
              История операций
            </h2>
            <div className="relative ml-auto">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-3"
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
                className="input h-8 w-36 py-1 pl-7 text-body-sm"
              />
            </div>
          </div>
          <div className="scrollbar-none flex gap-1 overflow-x-auto border-b border-line-strong px-3 py-2">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={cn(
                  "shrink-0 rounded-lg px-2.5 py-1 text-body-sm font-semibold transition-colors",
                  filter === f.key
                    ? "bg-overlay text-text-1"
                    : "text-text-3 hover:text-text-2",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="max-h-[560px] overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="py-12 text-center text-body-sm text-text-3">
                Операций не найдено
              </p>
            ) : (
              filtered.map((t) => {
                const meta = TX_META[t.type];
                const Icon = meta.icon;
                return (
                  <div
                    key={t.id}
                    className="flex items-center gap-3 border-b border-line-strong px-4 py-2.5 last:border-0"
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
                      <p className="truncate text-body-sm font-semibold text-text-1">
                        {t.note}
                      </p>
                      <p className="text-caption text-text-3">
                        {meta.label} · {formatDate(t.createdAt, { time: true })}
                      </p>
                    </div>
                    <div className="text-right">
                      <p
                        className={cn(
                          "num text-body-sm font-bold",
                          t.amount >= 0 ? "text-win" : "text-text-2",
                        )}
                      >
                        {t.amount >= 0 ? "+" : "−"}
                        {formatCoins(Math.abs(t.amount))}
                      </p>
                      <p className="num text-caption text-text-3">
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
            className="btn-brand w-full py-3" data-primary-action=""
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
                className="tap btn-quiet py-2 text-body-sm"
              >
                {v === 0 ? "Обнулить" : formatCoins(v, { compact: true })}
              </button>
            ))}
          </div>
          <p className="text-caption text-text-3">
            Разница будет записана в историю операций как «Корректировка
            баланса».
          </p>
        </div>
      </Modal>
    </div>
  );
}

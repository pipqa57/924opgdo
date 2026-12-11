import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Gift,
  Infinity as InfinityIcon,
  Plus,
  Sparkles,
  Wallet,
} from "lucide-react";
import { Modal, AmountInput } from "@/components/ui";
import { useStore } from "@/store/store";
import { cn, formatCoins } from "@/lib/format";
import { sfx } from "@/lib/sound";

const QUICK = [1000, 5000, 10000, 50000, 100000, 1000000];

export function DepositModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const deposit = useStore((s) => s.deposit);
  const balance = useStore((s) => s.balance);
  const [amount, setAmount] = useState(10000);
  const [custom, setCustom] = useState("");
  const [tab, setTab] = useState<"add" | "set">("add");

  useEffect(() => {
    if (open) {
      setAmount(10000);
      setCustom("");
      setTab("add");
    }
  }, [open]);

  const add = (value: number) => {
    const v = Math.max(1, Math.floor(value));
    deposit(v, v >= 100000 ? "Крупное пополнение" : "Пополнение баланса");
    sfx.coin();
    onClose();
  };

  const parsedCustom = useMemo(() => {
    const n = Number(custom.replace(/\s/g, "").replace(",", "."));
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  }, [custom]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Виртуальный кошелёк"
      subtitle="Пополнение мгновенное · без ограничений · без реальных платежей"
      maxWidth="max-w-xl"
      footer={
        tab === "add" ? (
          <button
            type="button"
            className="btn-brand w-full py-3" data-primary-action=""
            onClick={() => add(amount)}
            disabled={amount <= 0}
          >
            <Plus size={16} /> Зачислить {formatCoins(amount)} монет
          </button>
        ) : (
          <button
            type="button"
            className="btn-brand w-full py-3" data-primary-action=""
            disabled={!parsedCustom}
            onClick={() => {
              useStore.getState().setBalance(parsedCustom);
              sfx.coin();
              onClose();
            }}
          >
            <Wallet size={16} /> Установить{" "}
            {parsedCustom ? formatCoins(parsedCustom) : "баланс"}
          </button>
        )
      }
    >
      <div className="space-y-5">
        <div className="relative overflow-hidden rounded-xl border border-line-strong bg-gradient-to-br from-white/[0.06] to-transparent p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-caption font-semibold uppercase tracking-[0.16em] text-text-3">
                Текущий баланс
              </p>
              <p className="num mt-1 font-display text-2xl font-extrabold text-text-1">
                {formatCoins(balance)}
              </p>
            </div>
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-money/15 text-money shadow-e2">
              <Wallet size={22} />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1 rounded-xl border border-line-strong bg-black/30 p-1">
          {[
            { key: "add" as const, label: "Пополнить", icon: Plus },
            { key: "set" as const, label: "Задать баланс", icon: Wallet },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setTab(key);
                sfx.click();
              }}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-lg py-2 text-body-sm font-semibold transition-colors",
                tab === key
                  ? "bg-overlay text-text-1"
                  : "text-text-2 hover:text-text-1",
              )}
              aria-pressed={tab === key}
            >
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>

        {tab === "add" ? (
          <>
            <div>
              <label className="label">Быстрое пополнение</label>
              <div className="grid grid-cols-2 gap-2 min-[380px]:grid-cols-3">
                {QUICK.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => {
                      setAmount(v);
                      sfx.click();
                    }}
                    aria-label={`Пополнить на ${formatCoins(v)}`}
                    aria-pressed={amount === v}
                    className={cn(
                      "num tap rounded-xl border py-3 text-body font-bold transition-all active:scale-[0.98]",
                      amount === v
                        ? "border-brand/50 bg-brand/12 text-brand"
                        : "border-line-strong bg-overlay text-text-2 hover:border-line-strong hover:text-text-1",
                    )}
                  >
                    +{formatCoins(v, { compact: true })}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="label">Своя сумма</label>
              <AmountInput
                value={amount}
                onChange={setAmount}
                min={1}
                step={500}
                max={99_999_999_999}
              />
              <p className="mt-1.5 flex items-center gap-1.5 text-caption text-text-3">
                <InfinityIcon size={12} /> Максимального лимита нет — пополняйте
                сколько нужно
              </p>
            </div>
          </>
        ) : (
          <div>
            <label className="label">Точная сумма баланса</label>
            <input
              className="input num"
              inputMode="numeric"
              placeholder="Например 500000"
              value={custom}
              onChange={(e) =>
                setCustom(e.target.value.replace(/[^\d\s]/g, ""))
              }
            />
            <p className="mt-1.5 text-caption text-text-3">
              Полезно, чтобы протестировать конкретную сумму — баланс станет
              ровно таким
            </p>
          </div>
        )}

        <div className="flex items-start gap-2.5 rounded-xl border border-brand/20 bg-brand/[0.07] p-3">
          <Sparkles size={15} className="mt-0.5 shrink-0 text-brand" />
          <p className="text-body-sm leading-relaxed text-text-2">
            Это симулятор. Монеты не имеют стоимости, карты и криптовалюта не
            используются, вывод средств отсутствует.
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-center justify-center gap-1.5 text-caption text-text-3"
        >
          <Gift size={12} /> Ежедневный бонус увеличивает серию и баланс
        </motion.div>
      </div>
    </Modal>
  );
}

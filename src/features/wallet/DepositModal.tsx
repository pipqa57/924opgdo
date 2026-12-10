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
            className="btn-primary tap w-full py-3.5 text-[14px]"
            onClick={() => add(amount)}
            disabled={amount <= 0}
          >
            <Plus size={16} /> Зачислить {formatCoins(amount)} монет
          </button>
        ) : (
          <button
            type="button"
            className="btn-primary tap w-full py-3.5 text-[14px]"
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
        <div className="edge-light relative overflow-hidden rounded-xl border border-white/[0.08] bg-gradient-to-br from-white/[0.06] to-transparent p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/35">
                Текущий баланс
              </p>
              <p className="num mt-1 font-display text-2xl font-extrabold text-white">
                {formatCoins(balance)}
              </p>
            </div>
            <div className="grid h-12 w-12 place-items-center rounded-lg bg-gold-grad text-[#2a1e08] shadow-goldglow">
              <Wallet size={22} />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1 rounded-lg border border-white/[0.08] bg-black/30 p-1">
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
                "tap flex min-h-[40px] items-center justify-center gap-1.5 rounded-md py-2 text-[12.5px] font-semibold transition-colors",
                tab === key
                  ? "bg-white/[0.08] text-white"
                  : "text-white/45 hover:text-white/75",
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
                      "num tap rounded-lg border py-3 text-[13.5px] font-bold transition-all active:scale-[0.98]",
                      amount === v
                        ? "border-accent/50 bg-accent/12 text-accent"
                        : "border-white/[0.07] bg-white/[0.03] text-white/60 hover:border-white/20 hover:text-white",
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
              <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-white/30">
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
            <p className="mt-1.5 text-[11px] text-white/30">
              Полезно, чтобы протестировать конкретную сумму — баланс станет
              ровно таким
            </p>
          </div>
        )}

        <div className="flex items-start gap-2.5 rounded-lg border border-orchid-400/20 bg-orchid-500/[0.07] p-3">
          <Sparkles size={15} className="mt-0.5 shrink-0 text-orchid-300" />
          <p className="text-[11.5px] leading-relaxed text-white/50">
            Это симулятор. Монеты не имеют стоимости, карты и криптовалюта не
            используются, вывод средств отсутствует.
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-center justify-center gap-1.5 text-[11px] text-white/30"
        >
          <Gift size={12} /> Ежедневный бонус увеличивает серию и баланс
        </motion.div>
      </div>
    </Modal>
  );
}

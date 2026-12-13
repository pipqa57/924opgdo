import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Coins,
  Gift,
  History,
  Infinity as InfinityIcon,
  Plus,
  Shirt,
  Sparkles,
  Wallet,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Modal, AmountInput } from "@/components/ui";
import { FoxLogo3D } from "@/components/FoxLogo3D";
import {
  foxCashbackFromEquipped,
  MAX_FOX_CASHBACK_PCT,
} from "@/data/foxWardrobe";
import { useStore } from "@/store/store";
import { cn, formatCoins } from "@/lib/format";
import { sfx } from "@/lib/sound";

const QUICK = [1000, 5000, 10000, 50000, 100000, 1000000];

type CashTab = "add" | "withdraw";
type PayMethod = "instant" | "crypto";

export function DepositModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const deposit = useStore((s) => s.deposit);
  const balance = useStore((s) => s.balance);
  const foxEquipped = useStore((s) => s.foxWardrobe?.equipped);
  const foxCashbackPct = useMemo(
    () => foxCashbackFromEquipped(foxEquipped),
    [foxEquipped],
  );
  const [amount, setAmount] = useState(10000);
  const [custom, setCustom] = useState("");
  const [tab, setTab] = useState<CashTab>("add");
  const [method, setMethod] = useState<PayMethod>("instant");

  useEffect(() => {
    if (open) {
      setAmount(10000);
      setCustom("");
      setTab("add");
      setMethod("instant");
    }
  }, [open]);

  const { cryptoBonus, foxBonus, effectiveCredit } = useMemo(() => {
    const base = Math.max(1, Math.floor(amount));
    const cryptoB = method === "crypto" ? Math.round(base * 0.05) : 0;
    const foxB =
      foxCashbackPct > 0 ? Math.round(base * (foxCashbackPct / 100)) : 0;
    return {
      cryptoBonus: cryptoB,
      foxBonus: foxB,
      effectiveCredit: base + cryptoB + foxB,
    };
  }, [amount, method, foxCashbackPct]);

  const add = () => {
    const v = effectiveCredit;
    const parts: string[] = [];
    if (method === "crypto") parts.push("+5% крипто");
    if (foxCashbackPct > 0) parts.push(`+${foxCashbackPct}% кешбек лисы`);
    const suffix = parts.length ? ` (${parts.join(", ")})` : "";
    deposit(
      v,
      (method === "crypto"
        ? "Крипто-симулятор"
        : v >= 100000
          ? "Крупное пополнение"
          : "Пополнение баланса") + suffix,
    );
    sfx.coin();
    onClose();
  };

  const parsedCustom = useMemo(() => {
    const n = Number(custom.replace(/\s/g, "").replace(",", "."));
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  }, [custom]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Виртуальный кошелёк"
      subtitle="Касса казино LUMEN · мгновенное зачисление без ограничений"
      maxWidth="max-w-xl"
      footer={
        tab === "add" ? (
          <button
            type="button"
            className="btn-primary tap w-full py-3.5 text-[14px]"
            onClick={add}
            disabled={amount <= 0}
          >
            <Plus size={16} strokeWidth={2.8} /> Зачислить{" "}
            {formatCoins(effectiveCredit)} монет
          </button>
        ) : (
          <button
            type="button"
            className="btn-primary tap w-full py-3.5 text-[14px]"
            disabled={custom.trim() === ""}
            onClick={() => {
              useStore.getState().setBalance(parsedCustom);
              sfx.coin();
              onClose();
            }}
          >
            <Wallet size={16} /> Установить{" "}
            {custom.trim() !== "" ? formatCoins(parsedCustom) : "баланс"}
          </button>
        )
      }
    >
      <div className="space-y-4">
        {/* Промо-баннер как на референсе Dragon Money */}
        <div className="relative overflow-hidden rounded-2xl border border-[#FFA200]/35 bg-gradient-to-br from-[#1B1D29] via-[#261E19] to-[#4A2506] p-4 shadow-[0_14px_30px_-14px_rgba(255,136,0,0.45)] sm:p-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-[#FFA200]/30 blur-2xl"
          />
          {/* Декоративная золотая монета справа */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-6 -right-4 grid h-28 w-28 rotate-12 place-items-center rounded-full border-[5px] border-[#FFB830]/60 bg-gradient-to-br from-[#FFA200]/35 to-[#E57200]/20 shadow-[0_0_25px_rgba(255,162,0,0.4)]"
          >
            <span className="font-display text-4xl font-black text-[#FFD675]/80">
              L
            </span>
          </div>

          <div className="relative z-10 max-w-[82%]">
            <p className="font-display text-[10px] font-black uppercase tracking-[0.18em] text-white/80">
              LUMEN CASINO
            </p>
            <div className="mt-1.5 flex items-baseline gap-2.5">
              <span className="font-display text-[42px] font-black leading-none tracking-tight text-[#FFA200] drop-shadow-[0_4px_14px_rgba(255,140,0,0.45)]">
                +5%
              </span>
              <span className="font-display text-[17px] font-extrabold uppercase leading-tight text-white sm:text-[19px]">
                за крипто
                <br />
                симулятор
              </span>
            </div>
            <div className="mt-2.5 inline-block rounded-lg bg-[#13151F]/80 px-2.5 py-1 text-[11px] font-medium text-[#D6DDF0] backdrop-blur-sm">
              без вейджера и лимитов на игры в зале
            </div>
          </div>
        </div>

        {/* Переключатель Пополнение / Вывод + кнопка истории */}
        <div className="flex items-stretch gap-2">
          <div className="grid flex-1 grid-cols-2 rounded-xl border border-white/10 bg-[#141722] p-1">
            <button
              type="button"
              onClick={() => {
                setTab("add");
                sfx.click();
              }}
              aria-pressed={tab === "add"}
              className={cn(
                "tap flex h-10 items-center justify-center gap-1.5 rounded-lg text-[13px] font-extrabold transition-all",
                tab === "add"
                  ? "bg-[#FFA200] text-[#140D02] shadow-[0_4px_14px_-4px_rgba(255,162,0,0.7)]"
                  : "text-[#8F96B2] hover:text-white",
              )}
            >
              <ArrowDownLeft size={15} /> Пополнение
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("withdraw");
                sfx.click();
              }}
              aria-pressed={tab === "withdraw"}
              className={cn(
                "tap flex h-10 items-center justify-center gap-1.5 rounded-lg text-[13px] font-extrabold transition-all",
                tab === "withdraw"
                  ? "bg-[#FFA200] text-[#140D02] shadow-[0_4px_14px_-4px_rgba(255,162,0,0.7)]"
                  : "text-[#8F96B2] hover:text-white",
              )}
            >
              <ArrowUpRight size={15} /> Вывод / Сброс
            </button>
          </div>

          <Link
            to="/wallet"
            onClick={onClose}
            aria-label="История кассы"
            title="История операций"
            className="grid w-12 shrink-0 place-items-center rounded-xl border border-[#FFA200]/55 bg-[#202434] text-[#FFA200] transition-colors hover:bg-[#FFA200]/15"
          >
            <History size={18} />
          </Link>
        </div>

        {/* Текущий баланс + кешбек от наряда лисы */}
        <div className="space-y-2">
          <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#161925] px-4 py-3">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#8F96B2]">
                Текущий баланс
              </p>
              <p className="num mt-0.5 font-display text-xl font-extrabold text-white">
                {formatCoins(balance)} <span className="text-[#FFA200]">L</span>
              </p>
            </div>
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#FFA200]/15 text-[#FFA200]">
              <Wallet size={18} />
            </div>
          </div>

          {tab === "add" && (
            <div className="flex items-center justify-between gap-2.5 rounded-xl border border-[#FFA200]/30 bg-[#1B1F2E] px-3 py-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <FoxLogo3D size={38} className="rounded-lg" />
                <div className="min-w-0">
                  <p className="font-mono text-[10.5px] font-extrabold uppercase tracking-wider text-[#FFC65C]">
                    Кешбек от лисы: +{foxCashbackPct}%
                  </p>
                  <p className="truncate text-[11.5px] text-[#B6BFE0]">
                    {foxBonus > 0
                      ? `+${formatCoins(foxBonus)} L сверху к этому пополнению${cryptoBonus > 0 ? ` (+${formatCoins(cryptoBonus)} крипто)` : ""}`
                      : `Украшайте лису в магазине — до +${MAX_FOX_CASHBACK_PCT}% к пополнению`}
                  </p>
                </div>
              </div>
              <Link
                to="/fox-shop"
                onClick={onClose}
                className="tap flex h-9 shrink-0 items-center gap-1 rounded-lg border border-[#FFA200]/40 bg-[#FFA200]/14 px-2.5 text-[11px] font-bold text-[#FFC65C] hover:bg-[#FFA200]/24"
              >
                <Shirt size={13} /> Наряды
              </Link>
            </div>
          )}
        </div>

        {tab === "add" ? (
          <>
            {/* Плитки выбора способа как на скриншоте */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => {
                  setMethod("instant");
                  sfx.click();
                }}
                className={cn(
                  "tap relative flex min-h-[104px] flex-col justify-between rounded-2xl border p-3 text-left transition-all",
                  method === "instant"
                    ? "border-[#FFC44D] bg-gradient-to-br from-[#FFB000] to-[#EE7A00] text-[#140D02] shadow-[0_12px_24px_-10px_rgba(255,162,0,0.7)]"
                    : "border-white/10 bg-[#202434] text-white hover:border-white/25",
                )}
              >
                <span
                  className={cn(
                    "inline-block w-fit rounded-md px-2 py-0.5 font-mono text-[10px] font-extrabold",
                    method === "instant"
                      ? "bg-[#181B27]/85 text-white"
                      : "bg-white/10 text-[#C5CCE2]",
                  )}
                >
                  0%
                </span>
                <div className="flex items-center justify-center gap-1.5 py-1 text-[13px] font-extrabold">
                  <span>Пополнение</span>
                  <span
                    className={cn(
                      "grid h-5 w-5 place-items-center rounded-full font-mono text-[10px] font-black",
                      method === "instant"
                        ? "bg-white text-[#E57200]"
                        : "bg-[#FFA200] text-[#140D02]",
                    )}
                  >
                    L
                  </span>
                </div>
                <p
                  className={cn(
                    "text-center font-mono text-[10.5px] font-bold",
                    method === "instant" ? "text-[#140D02]/80" : "text-[#8F96B2]",
                  )}
                >
                  от 100 L
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMethod("crypto");
                  sfx.click();
                }}
                className={cn(
                  "tap relative flex min-h-[104px] flex-col justify-between rounded-2xl border p-3 text-left transition-all",
                  method === "crypto"
                    ? "border-[#FFC44D] bg-gradient-to-br from-[#FFB000] to-[#EE7A00] text-[#140D02] shadow-[0_12px_24px_-10px_rgba(255,162,0,0.7)]"
                    : "border-white/10 bg-[#202434] text-white hover:border-white/25",
                )}
              >
                <span
                  className={cn(
                    "inline-block w-fit rounded-md px-2 py-0.5 font-mono text-[10px] font-extrabold",
                    method === "crypto"
                      ? "bg-[#181B27]/85 text-[#10D981]"
                      : "bg-[#FFA200]/18 text-[#FFA200]",
                  )}
                >
                  +5% БОНУС
                </span>
                <div className="text-center">
                  <p className="font-display text-[12.5px] font-extrabold tracking-wide">
                    КРИПТА
                  </p>
                  <div className="mt-1 flex items-center justify-center gap-1.5 font-mono text-[10px] font-bold opacity-90">
                    <span className="rounded-full bg-black/25 px-1.5 py-0.5">
                      ₮
                    </span>
                    <span className="rounded-full bg-black/25 px-1.5 py-0.5">
                      ₿
                    </span>
                    <span className="rounded-full bg-black/25 px-1.5 py-0.5">
                      Ξ
                    </span>
                  </div>
                </div>
                <p
                  className={cn(
                    "text-center font-mono text-[10.5px] font-bold",
                    method === "crypto" ? "text-[#140D02]/80" : "text-[#8F96B2]",
                  )}
                >
                  симулятор +5%
                </p>
              </button>

              <div className="col-span-2 flex flex-col justify-between rounded-2xl border border-white/10 bg-[#1B1E2B] p-3 sm:col-span-1">
                <span className="inline-flex w-fit items-center gap-1 rounded-md bg-[#10D981]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#10D981]">
                  <Coins size={11} /> Мгновенно
                </span>
                <p className="text-[11.5px] font-semibold leading-snug text-[#D6DDF0]">
                  Без лимитов и карт — зачисление в 1 клик
                </p>
                <span className="font-mono text-[10px] text-[#8F96B2]">
                  CSPRNG Mode
                </span>
              </div>
            </div>

            <div>
              <label className="label">Быстрое пополнение</label>
              <div className="grid grid-cols-2 gap-2 min-[380px]:grid-cols-3">
                {QUICK.map((v) => {
                  const active = amount === v;
                  return (
                    <button
                      key={v}
                      type="button"
                      onClick={() => {
                        setAmount(v);
                        sfx.click();
                      }}
                      aria-label={`Пополнить на ${formatCoins(v)}`}
                      aria-pressed={active}
                      className={cn(
                        "num tap rounded-xl border py-3 font-mono text-[13px] font-bold transition-all active:scale-[0.98]",
                        active
                          ? "border-[#FFA200] bg-[#FFA200]/18 text-white shadow-[0_0_16px_-6px_rgba(255,162,0,0.65)]"
                          : "border-white/10 bg-[#202434] text-[#C5CCE2] hover:border-white/25 hover:text-white",
                      )}
                    >
                      +{formatCoins(v, { compact: true })}
                    </button>
                  );
                })}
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
              <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[#8F96B2]">
                <InfinityIcon size={12} className="text-[#FFA200]" />{" "}
                Максимального лимита нет — пополняйте сколько нужно
              </p>
            </div>
          </>
        ) : (
          <div className="space-y-3">
            <label className="label">Точная сумма баланса (симулятор)</label>
            <input
              className="input num"
              inputMode="numeric"
              placeholder="Например 500000"
              value={custom}
              onChange={(e) =>
                setCustom(e.target.value.replace(/[^\d\s]/g, ""))
              }
            />
            <div className="grid grid-cols-4 gap-1.5">
              {[0, 10000, 100000, 1000000].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setCustom(String(v))}
                  className="tap rounded-xl border border-white/10 bg-[#202434] py-2 font-mono text-[11.5px] font-bold text-[#D6DDF0] hover:border-[#FFA200]"
                >
                  {v === 0 ? "0 L" : formatCoins(v, { compact: true })}
                </button>
              ))}
            </div>
            <p className="text-[11.5px] text-[#8F96B2]">
              В симуляторе отсутствует вывод реальных средств — здесь вы
              можете выставить точный виртуальный баланс для проверки стратегий.
            </p>
          </div>
        )}

        <div className="flex items-start gap-2.5 border-t border-white/[0.08] pt-3">
          <Sparkles size={15} className="mt-0.5 shrink-0 text-[#FFA200]" />
          <p className="text-[11.5px] leading-relaxed text-[#8F96B2]">
            Это учебно-развлекательный симулятор казино. Виртуальные монеты не
            имеют денежной стоимости, карты и реальная криптовалюта не
            используются.
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-center justify-center gap-1.5 text-[11px] text-[#8F96B2]"
        >
          <Gift size={12} className="text-[#FFA200]" /> Ежедневный бонус
          увеличивает серию и баланс
        </motion.div>
      </div>
    </Modal>
  );
}

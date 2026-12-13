import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Check,
  Coins,
  Crown,
  Eye,
  Shirt,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import { FoxLogo3D } from "@/components/FoxLogo3D";
import { DepositModal } from "@/features/wallet/DepositModal";
import {
  FOX_ITEMS,
  FOX_ITEMS_BY_ID,
  FOX_OUTFIT_SETS,
  FOX_SLOTS,
  MAX_FOX_CASHBACK_PCT,
  foxCashbackBreakdown,
  foxCashbackFromEquipped,
  type FoxItem,
  type FoxItemTier,
  type FoxOutfitSet,
} from "@/data/foxWardrobe";
import { useStore } from "@/store/store";
import { cn, formatCoins } from "@/lib/format";
import { sfx } from "@/lib/sound";
import type { FoxSlot } from "@/types";

const TIER_BADGE: Record<FoxItemTier, string> = {
  Базовый: "border-white/15 bg-white/[0.06] text-[#C5CCE2]",
  Стильный: "border-[#38C0FF]/40 bg-[#38C0FF]/12 text-[#7DD3FC]",
  Люкс: "border-[#FFA200]/50 bg-[#FFA200]/16 text-[#FFC65C]",
  Легендарный:
    "border-[#10D981]/50 bg-gradient-to-r from-[#10D981]/20 to-[#FFA200]/20 text-[#6EE7B7]",
};

export function FoxShopPage() {
  const balance = useStore((s) => s.balance);
  const wardrobe = useStore((s) => s.foxWardrobe) ?? {
    owned: [],
    equipped: {},
  };
  const buyFoxItem = useStore((s) => s.buyFoxItem);
  const equipFoxItem = useStore((s) => s.equipFoxItem);

  const [slotFilter, setSlotFilter] = useState<FoxSlot | "all">("all");
  const [previewItem, setPreviewItem] = useState<FoxItem | null>(null);
  const [celebrateKey, setCelebrateKey] = useState(0);
  const [depositOpen, setDepositOpen] = useState(false);

  const currentBreakdown = useMemo(
    () => foxCashbackBreakdown(wardrobe.equipped),
    [wardrobe.equipped],
  );
  const currentCashback = currentBreakdown.totalPct;

  const displayEquipped = useMemo(() => {
    if (!previewItem) return wardrobe.equipped;
    return {
      ...wardrobe.equipped,
      [previewItem.slot]: previewItem.id,
    };
  }, [previewItem, wardrobe.equipped]);

  const previewCashback = useMemo(
    () => foxCashbackFromEquipped(displayEquipped),
    [displayEquipped],
  );

  const filteredItems = useMemo(() => {
    const base =
      slotFilter === "all"
        ? FOX_ITEMS
        : FOX_ITEMS.filter((i) => i.slot === slotFilter);
    return [...base].sort((a, b) => a.price - b.price);
  }, [slotFilter]);

  const handleBuy = (item: FoxItem) => {
    const res = buyFoxItem(item.id);
    if (res.ok) {
      sfx.jackpot();
      setPreviewItem(null);
      setCelebrateKey((c) => c + 1);
    } else {
      sfx.error();
    }
  };

  const handleEquipToggle = (item: FoxItem) => {
    const isEquipped = wardrobe.equipped[item.slot] === item.id;
    equipFoxItem(item.slot, isEquipped ? null : item.id);
    setPreviewItem(null);
    sfx.click();
    setCelebrateKey((c) => c + 1);
  };

  const handleEquipSet = (set: FoxOutfitSet) => {
    set.items.forEach((id) => {
      const item = FOX_ITEMS_BY_ID[id];
      if (item && wardrobe.owned.includes(id)) {
        equipFoxItem(item.slot, id);
      }
    });
    setPreviewItem(null);
    sfx.jackpot();
    setCelebrateKey((c) => c + 1);
  };

  return (
    <div className="mx-auto max-w-[1460px] px-4 pb-12 sm:px-6 lg:px-8">
      {/* Шапка страницы */}
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div>
          <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.22em] text-[#FFA200]">
            Стиль и бонусы кассы
          </p>
          <h1 className="mt-1 flex items-center gap-2.5 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            <Shirt size={22} className="text-[#FFA200]" /> Магазин лисы
          </h1>
          <p className="mt-0.5 text-[12.5px] text-[#8F96B2]">
            Украшайте 3D-лису нарядами и получайте до +{MAX_FOX_CASHBACK_PCT}%
            кешбека к каждому пополнению
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            sfx.chip();
            setDepositOpen(true);
          }}
          className="btn-primary tap py-2.5"
        >
          <Coins size={15} /> Пополнить (+{currentCashback}% кешбек)
        </button>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
        {/* Левая витрина: живая 3D-лиса + активные слоты + шкала кешбека */}
        <div className="space-y-4">
          <motion.section
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="surface-gold relative overflow-hidden p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#FFA200]/40 bg-[#FFA200]/15 px-2.5 py-1 font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#FFC65C]">
                <Sparkles size={12} /> 3D Витрина
              </span>
              <span className="num rounded-md bg-[#10D981]/15 px-2.5 py-1 font-mono text-[11px] font-extrabold text-[#10D981]">
                Кешбек +{previewCashback}%
              </span>
            </div>

            <div className="mt-4 flex flex-col items-center">
              <FoxLogo3D
                size={200}
                celebrateKey={celebrateKey}
                equipped={displayEquipped}
                className="rounded-2xl border-2 border-[#FFA200]/55 shadow-[0_18px_40px_-14px_rgba(255,162,0,0.45)]"
              />

              {previewItem ? (
                <div className="mt-3 flex w-full items-center justify-between gap-2 rounded-xl border border-[#38C0FF]/40 bg-[#38C0FF]/12 px-3 py-2 text-[12px]">
                  <span className="truncate font-semibold text-[#BAE6FD]">
                    Примерка: {previewItem.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewItem(null)}
                    className="tap flex h-9 shrink-0 items-center gap-1 rounded-lg bg-white/10 px-2.5 text-[11px] font-bold text-white"
                  >
                    <X size={12} /> Сбросить
                  </button>
                </div>
              ) : (
                <p className="mt-3 text-center text-[11.5px] text-[#8F96B2]">
                  Нажмите на лису или наденьте новый предмет — она обновится и в
                  правом углу шапки
                </p>
              )}
            </div>

            {/* Прогресс кешбека */}
            <div className="mt-4 rounded-xl border border-white/[0.08] bg-[#141722]/90 p-3.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#C5CCE2]">
                  Кешбек при пополнении
                </span>
                <span className="num font-display text-lg font-extrabold text-[#FFA200]">
                  +{currentCashback}%{" "}
                  <span className="text-[11px] font-semibold text-[#8F96B2]">
                    / {MAX_FOX_CASHBACK_PCT}%
                  </span>
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#FFA200] to-[#10D981] transition-all duration-300"
                  style={{
                    width: `${Math.max(4, (currentCashback / MAX_FOX_CASHBACK_PCT) * 100)}%`,
                  }}
                />
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-[#8F96B2]">
                {currentBreakdown.activeSet
                  ? `Сет «${currentBreakdown.activeSet.name}» активен: +${currentBreakdown.itemsPct}% вещи и +${currentBreakdown.setPct}% бонус сета.`
                  : "Соберите и наденьте готовый сет из нескольких вещей для дополнительного бонуса кешбека."}
              </p>
            </div>
          </motion.section>

          {/* Текущий наряд (4 слота) */}
          <section className="surface p-4">
            <h2 className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#C5CCE2]">
              Надето сейчас
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {FOX_SLOTS.map((slot) => {
                const eqId = wardrobe.equipped[slot.id];
                const eqItem = eqId ? FOX_ITEMS_BY_ID[eqId] : undefined;
                return (
                  <div
                    key={slot.id}
                    className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#161925] p-2.5"
                  >
                    <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#8F96B2]">
                      {slot.label}
                    </p>
                    {eqItem ? (
                      <>
                        <p className="mt-1 truncate text-[12px] font-bold text-white">
                          {eqItem.name}
                        </p>
                        <div className="mt-1.5 flex items-center justify-between gap-1">
                          <span className="num font-mono text-[10.5px] font-bold text-[#10D981]">
                            +{eqItem.cashbackPct}%
                          </span>
                          <button
                            type="button"
                            onClick={() => handleEquipToggle(eqItem)}
                            className="tap h-9 rounded-md bg-white/[0.06] px-2 text-[10.5px] font-semibold text-[#C5CCE2] hover:text-white"
                          >
                            Снять
                          </button>
                        </div>
                      </>
                    ) : (
                      <p className="mt-1 text-[11.5px] text-white/35">Пусто</p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Правая часть: Каталог магазина */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/[0.08] bg-[#181B27] p-2">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSlotFilter("all");
                  sfx.click();
                }}
                className={cn(
                  "tap h-9 rounded-xl px-3.5 text-[12px] font-bold transition-all",
                  slotFilter === "all"
                    ? "bg-[#FFA200] text-[#140D02]"
                    : "text-[#9BA3BE] hover:bg-white/[0.05] hover:text-white",
                )}
              >
                Все ({FOX_ITEMS.length})
              </button>
              {FOX_SLOTS.map((slot) => (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => {
                    setSlotFilter(slot.id);
                    sfx.click();
                  }}
                  className={cn(
                    "tap h-9 rounded-xl px-3.5 text-[12px] font-bold transition-all",
                    slotFilter === slot.id
                      ? "bg-[#FFA200] text-[#140D02]"
                      : "text-[#9BA3BE] hover:bg-white/[0.05] hover:text-white",
                  )}
                >
                  {slot.label}
                </button>
              ))}
            </div>

            <div className="px-2 font-mono text-[11px] font-bold text-[#C5CCE2]">
              Баланс:{" "}
              <span className="num text-[#FFA200]">
                {formatCoins(balance)} L
              </span>
            </div>
          </div>

          {/* Готовые сеты нарядов */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {FOX_OUTFIT_SETS.map((set) => {
              const ownedCount = set.items.filter((id) =>
                wardrobe.owned.includes(id),
              ).length;
              const allOwned = ownedCount === set.items.length;
              const isActive = currentBreakdown.activeSet?.id === set.id;
              return (
                <div
                  key={set.id}
                  className={cn(
                    "rounded-2xl border p-3.5 transition-colors",
                    isActive
                      ? "border-[#10D981]/55 bg-[#10D981]/[0.07]"
                      : "border-white/[0.08] bg-[#171A26]",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-[13.5px] font-extrabold text-white">
                      {set.name}
                    </span>
                    <span className="num rounded-md bg-[#FFA200]/16 px-2 py-0.5 font-mono text-[10.5px] font-extrabold text-[#FFA200]">
                      +{set.bonusPct}% сет
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-[#8F96B2]">
                    {set.description}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <span className="num font-mono text-[10.5px] font-bold text-[#C5CCE2]">
                      Собрано: {ownedCount}/{set.items.length}
                    </span>
                    {isActive ? (
                      <span className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#10D981]/15 px-2.5 font-mono text-[11px] font-bold text-[#10D981]">
                        <Check size={12} /> Надет
                      </span>
                    ) : allOwned ? (
                      <button
                        type="button"
                        onClick={() => handleEquipSet(set)}
                        className="btn-emerald tap h-9 px-3 text-[11.5px]"
                      >
                        Надеть сет
                      </button>
                    ) : (
                      <span className="font-mono text-[10.5px] text-[#8F96B2]">
                        Ещё {set.items.length - ownedCount} шт.
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {filteredItems.map((item) => {
              const owned = wardrobe.owned.includes(item.id);
              const equipped = wardrobe.equipped[item.slot] === item.id;
              const isPreviewing = previewItem?.id === item.id;
              const canAfford = balance >= item.price;

              return (
                <motion.div
                  key={item.id}
                  layout
                  className={cn(
                    "surface flex flex-col justify-between p-4 transition-colors",
                    equipped
                      ? "border-[#10D981]/55 bg-[#10D981]/[0.06]"
                      : isPreviewing
                        ? "border-[#38C0FF]/55 bg-[#38C0FF]/[0.06]"
                        : "hover:border-white/20",
                  )}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={cn(
                          "rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold uppercase",
                          TIER_BADGE[item.tier],
                        )}
                      >
                        {item.tier}
                      </span>
                      <span className="num rounded-md bg-[#10D981]/14 px-2 py-0.5 font-mono text-[11px] font-extrabold text-[#10D981]">
                        +{item.cashbackPct}% кешбек
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-3">
                      <span
                        className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/15 shadow-inner"
                        style={{
                          background: `linear-gradient(135deg, ${item.swatch}, ${item.accent})`,
                        }}
                      >
                        <Crown
                          size={18}
                          className="text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]"
                        />
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate font-display text-[15px] font-extrabold text-white">
                          {item.name}
                        </h3>
                        <p className="font-mono text-[10.5px] text-[#8F96B2]">
                          {FOX_SLOTS.find((s) => s.id === item.slot)?.label}
                        </p>
                      </div>
                    </div>

                    <p className="mt-2.5 text-[12px] leading-relaxed text-[#9BA3BE]">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-4 border-t border-white/[0.08] pt-3">
                    {owned ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#10D981]">
                          <Check size={13} /> В гардеробе
                        </span>
                        <button
                          type="button"
                          onClick={() => handleEquipToggle(item)}
                          className={cn(
                            "tap px-4 py-2 text-[12.5px] font-extrabold",
                            equipped ? "btn-ghost" : "btn-emerald",
                          )}
                        >
                          {equipped ? "Снять" : "Надеть"}
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            sfx.click();
                            setPreviewItem(isPreviewing ? null : item);
                          }}
                          className={cn(
                            "tap flex h-9 items-center gap-1 rounded-xl border px-3 text-[11.5px] font-bold transition-colors",
                            isPreviewing
                              ? "border-[#38C0FF] bg-[#38C0FF]/18 text-[#BAE6FD]"
                              : "border-white/12 bg-white/[0.04] text-[#C5CCE2] hover:text-white",
                          )}
                        >
                          <Eye size={13} />
                          {isPreviewing ? "Скрыть" : "Примерка"}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleBuy(item)}
                          disabled={!canAfford}
                          className="btn-primary tap flex-1 py-2 text-[12.5px]"
                        >
                          <ShoppingBag size={14} />{" "}
                          {formatCoins(item.price)} L
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>
      </div>

      <DepositModal open={depositOpen} onClose={() => setDepositOpen(false)} />
    </div>
  );
}

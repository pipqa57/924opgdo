import { motion } from "framer-motion";
import type { Card } from "./deck";
import { isRed } from "./deck";
import { cn } from "@/lib/format";

export function PlayingCard({
  card,
  hidden,
  delay = 0,
  small,
  dimmed,
}: {
  card?: Card;
  hidden?: boolean;
  delay?: number;
  small?: boolean;
  dimmed?: boolean;
}) {
  const w = small ? "w-[56px] sm:w-[64px]" : "w-[70px] sm:w-[80px]";
  const h = small ? "h-[80px] sm:h-[92px]" : "h-[100px] sm:h-[114px]";

  if (hidden || !card) {
    return (
      <motion.div
        initial={{ opacity: 0, y: -32, rotateY: 180, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, rotateY: 0, scale: 1 }}
        transition={{ delay, type: "spring", stiffness: 260, damping: 24 }}
        className={cn(
          "card-back relative shrink-0 rounded-xl border border-[#FFA200]/50",
          w,
          h,
        )}
      >
        <div className="pointer-events-none absolute inset-1.5 rounded-lg border border-[#FFA200]/30" />
        <div className="pointer-events-none absolute inset-2.5 rounded border border-white/10" />
        <div className="absolute inset-0 grid place-items-center">
          <div className="grid h-7 w-7 rotate-45 place-items-center rounded-md border border-[#FFA200]/70 bg-[#13151F] shadow-[0_0_12px_rgba(255,162,0,0.3)]">
            <span className="-rotate-45 font-display text-[13px] font-black text-[#FFA200]">
              L
            </span>
          </div>
        </div>
      </motion.div>
    );
  }

  const red = isRed(card.suit);

  return (
    <motion.div
      initial={{ opacity: 0, y: -36, rotate: -6, scale: 0.92 }}
      animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
      transition={{ delay, type: "spring", stiffness: 280, damping: 22 }}
      className={cn(
        "card-face relative shrink-0 rounded-xl border border-white/60",
        w,
        h,
        dimmed && "opacity-50 saturate-50",
      )}
    >
      <div className="pointer-events-none absolute inset-1 rounded-lg border border-[#FFA200]/20" />
      <div
        className={cn(
          "absolute left-1.5 top-1 leading-none",
          red ? "text-[#b81d38]" : "text-[#14151a]",
        )}
      >
        <div className={cn("font-display font-extrabold", small ? "text-[13px]" : "text-[15px]")}>
          {card.rank}
        </div>
        <div className={cn(small ? "text-[11px]" : "text-[13px]")}>
          {card.suit}
        </div>
      </div>
      <div
        className={cn(
          "absolute inset-0 grid place-items-center",
          red ? "text-[#b81d38]" : "text-[#14151a]",
        )}
      >
        <span
          className={cn(
            "drop-shadow-[0_1px_0_rgba(255,255,255,0.5)]",
            small ? "text-[24px]" : "text-[30px]",
          )}
        >
          {card.suit}
        </span>
      </div>
      <div
        className={cn(
          "absolute bottom-1 right-1.5 rotate-180 leading-none",
          red ? "text-[#b81d38]" : "text-[#14151a]",
        )}
      >
        <div className={cn("font-display font-extrabold", small ? "text-[13px]" : "text-[15px]")}>
          {card.rank}
        </div>
        <div className={cn(small ? "text-[11px]" : "text-[13px]")}>
          {card.suit}
        </div>
      </div>
    </motion.div>
  );
}

export function CardRow({
  cards,
  hideSecond,
  small,
  dimmed,
}: {
  cards: Card[];
  hideSecond?: boolean;
  small?: boolean;
  dimmed?: boolean;
}) {
  return (
    <div className="flex items-end -space-x-3 sm:-space-x-4">
      {cards.map((c, i) => (
        <PlayingCard
          key={c.id}
          card={c}
          hidden={hideSecond && i === 1}
          delay={i * 0.08}
          small={small}
          dimmed={dimmed}
        />
      ))}
    </div>
  );
}

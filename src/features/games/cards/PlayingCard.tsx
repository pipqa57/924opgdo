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
  const w = small ? "w-[54px] sm:w-[62px]" : "w-[68px] sm:w-[78px]";
  const h = small ? "h-[78px] sm:h-[88px]" : "h-[98px] sm:h-[112px]";

  if (hidden || !card) {
    return (
      <motion.div
        initial={{ opacity: 0, y: -32, rotateY: 180, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, rotateY: 0, scale: 1 }}
        transition={{ delay, type: "spring", stiffness: 260, damping: 24 }}
        className={cn(
          "card-back relative shrink-0 rounded-lg border border-line-strong",
          w,
          h,
        )}
      >
        <div className="absolute inset-1 rounded-md border border-line-subtle" />
        <div className="absolute inset-0 grid place-items-center">
          <span className="font-display text-lg font-extrabold text-win/50">
            L
          </span>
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
        "card-face relative shrink-0 rounded-lg border border-black/20",
        w,
        h,
        dimmed && "opacity-50 saturate-50",
      )}
    >
      <div
        className={cn(
          "absolute left-1.5 top-1 leading-none",
          red ? "text-[color:var(--loss)]" : "text-[color:var(--bg-base)]",
        )}
      >
        <div className={cn("font-bold", small ? "text-body" : "text-body")}>
          {card.rank}
        </div>
        <div className={cn(small ? "text-caption" : "text-body")}>
          {card.suit}
        </div>
      </div>
      <div
        className={cn(
          "absolute inset-0 grid place-items-center",
          red ? "text-[color:var(--loss)]" : "text-[color:var(--bg-base)]",
        )}
      >
        <span className={small ? "text-h2" : "text-h1"}>
          {card.suit}
        </span>
      </div>
      <div
        className={cn(
          "absolute bottom-1 right-1.5 rotate-180 leading-none",
          red ? "text-[color:var(--loss)]" : "text-[color:var(--bg-base)]",
        )}
      >
        <div className={cn("font-bold", small ? "text-body" : "text-body")}>
          {card.rank}
        </div>
        <div className={cn(small ? "text-caption" : "text-body")}>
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

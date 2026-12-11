import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  TrendingUp,
  Gift,
  Trophy,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { useStore } from "@/store/store";
import { cn, formatCoins } from "@/lib/format";

const variantStyles = {
  win: "border-win/30 from-win/20",
  lose: "border-loss/30 from-loss/20",
  info: "border-line-subtle from-white/10",
  achievement: "border-money/30 from-money/20",
  level: "border-brand/30 from-brand/20",
  deposit: "border-win/30 from-win/25",
} as const;

export function Toasts() {
  const toasts = useStore((s) => s.toasts);
  const dismiss = useStore((s) => s.dismissToast);

  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-[200] flex flex-col items-center gap-2 px-4 sm:bottom-auto sm:right-5 sm:top-20 sm:items-end sm:px-0"
      style={{ bottom: "calc(var(--tabbar-total) + 12px)" }}
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => {
          const variant = t.variant ?? "info";
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
              className={cn(
                "pointer-events-auto w-full max-w-sm overflow-hidden rounded-xl border bg-gradient-to-br to-surface/95 backdrop-blur-xl",
                variantStyles[variant],
              )}
              style={{ boxShadow: "0 20px 50px -20px rgba(0,0,0,0.95)" }}
            >
              <div className="flex items-start gap-3 p-3.5">
                <div
                  className={cn(
                    "grid h-9 w-9 shrink-0 place-items-center rounded-lg",
                    variant === "win" || variant === "deposit"
                      ? "bg-win/20 text-win"
                      : variant === "lose"
                        ? "bg-loss/20 text-loss"
                        : variant === "achievement"
                          ? "bg-money/20 text-money"
                          : variant === "level"
                            ? "bg-brand/20 text-brand"
                            : "bg-overlay text-text-2",
                  )}
                >
                  {variant === "level" ? (
                    <TrendingUp size={17} />
                  ) : variant === "achievement" ? (
                    <Trophy size={17} />
                  ) : variant === "deposit" ? (
                    <Gift size={17} />
                  ) : variant === "lose" ? (
                    <AlertCircle size={17} />
                  ) : (
                    <Sparkles size={17} />
                  )}
                </div>
                <div className="min-w-0 flex-1 pt-0.5">
                  <p className="truncate text-body font-bold text-text-1">
                    {t.title}
                  </p>
                  {t.description && (
                    <p className="mt-0.5 text-xs leading-snug text-text-2">
                      {t.description}
                    </p>
                  )}
                  {t.amount !== undefined && (
                    <p className="num mt-1 text-sm font-bold text-win">
                      +{formatCoins(t.amount)}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Скрыть"
                  onClick={() => dismiss(t.id)}
                  className="rounded-md p-1 text-text-3 transition-colors hover:bg-overlay hover:text-text-1"
                >
                  <X size={13} />
                </button>
              </div>
              <motion.div
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{
                  duration: (t.duration ?? 4200) / 1000,
                  ease: "linear",
                }}
                className="h-0.5 origin-left bg-overlay"
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

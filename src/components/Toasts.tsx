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
  win: "border-jade-400/30 from-jade-500/20",
  lose: "border-ruby-400/30 from-ruby-500/20",
  info: "border-white/12 from-white/10",
  achievement: "border-gold-400/30 from-gold-500/20",
  level: "border-orchid-400/30 from-orchid-500/20",
  deposit: "border-jade-400/30 from-jade-500/25",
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
                "pointer-events-auto w-full max-w-sm overflow-hidden rounded-xl border bg-gradient-to-br to-[#0a0c12]/97 shadow-e3 backdrop-blur-xl",
                variantStyles[variant],
              )}
              style={{ boxShadow: "0 20px 50px -20px rgba(0,0,0,0.95)" }}
            >
              <div className="flex items-start gap-3 p-3.5">
                <div
                  className={cn(
                    "grid h-9 w-9 shrink-0 place-items-center rounded-lg",
                    variant === "win" || variant === "deposit"
                      ? "bg-jade-500/20 text-jade-300"
                      : variant === "lose"
                        ? "bg-ruby-500/20 text-ruby-400"
                        : variant === "achievement"
                          ? "bg-gold-500/20 text-gold-300"
                          : variant === "level"
                            ? "bg-orchid-500/20 text-orchid-300"
                            : "bg-white/10 text-white/70",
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
                  <p className="truncate text-[13px] font-bold text-white">
                    {t.title}
                  </p>
                  {t.description && (
                    <p className="mt-0.5 text-xs leading-snug text-white/50">
                      {t.description}
                    </p>
                  )}
                  {t.amount !== undefined && (
                    <p className="num mt-1 text-sm font-bold text-jade-300">
                      +{formatCoins(t.amount)}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Скрыть"
                  onClick={() => dismiss(t.id)}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-white/30 transition-colors hover:bg-white/10 hover:text-white"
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
                className="h-0.5 origin-left bg-white/20"
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

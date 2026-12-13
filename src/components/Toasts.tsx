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
  win: "border-[#10E88A]/45 shadow-[0_14px_34px_rgba(16,232,138,0.14)]",
  lose: "border-ruby-400/45 shadow-[0_14px_34px_rgba(255,92,108,0.12)]",
  info: "border-[#F1F5FF]/20 shadow-[0_14px_34px_rgba(0,0,0,0.45)]",
  achievement:
    "border-gold-400/50 shadow-[0_14px_34px_rgba(255,193,69,0.16)]",
  level: "border-[#B47EFF]/50 shadow-[0_14px_34px_rgba(180,126,255,0.16)]",
  deposit: "border-[#10E88A]/45 shadow-[0_14px_34px_rgba(16,232,138,0.14)]",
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
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 32, scale: 0.97 }}
              transition={{ duration: 0.2 }}
              className={cn(
                "pointer-events-auto w-full max-w-sm overflow-hidden rounded-2xl border bg-[#1B1E2B]/95 backdrop-blur-xl",
                variantStyles[variant],
              )}
            >
              <div className="flex items-start gap-3 p-3.5">
                <div
                  className={cn(
                    "grid h-10 w-10 shrink-0 place-items-center rounded-xl border",
                    variant === "win" || variant === "deposit"
                      ? "border-[#10D981]/35 bg-[#10D981]/15 text-[#10D981]"
                      : variant === "lose"
                        ? "border-ruby-400/35 bg-ruby-500/15 text-ruby-400"
                        : variant === "achievement"
                          ? "border-gold-400/35 bg-gold-500/15 text-gold-300"
                          : variant === "level"
                            ? "border-[#9F88FF]/35 bg-[#9F88FF]/15 text-[#9F88FF]"
                            : "border-white/15 bg-white/5 text-[#F5F7FC]/80",
                  )}
                >
                  {variant === "level" ? (
                    <TrendingUp size={16} />
                  ) : variant === "achievement" ? (
                    <Trophy size={16} />
                  ) : variant === "deposit" ? (
                    <Gift size={16} />
                  ) : variant === "lose" ? (
                    <AlertCircle size={16} />
                  ) : (
                    <Sparkles size={16} />
                  )}
                </div>
                <div className="min-w-0 flex-1 pt-0.5">
                  <p className="truncate font-display text-[13.5px] font-bold text-[#F5F7FC]">
                    {t.title}
                  </p>
                  {t.description && (
                    <p className="mt-0.5 text-xs leading-snug text-[#8F96B2]">
                      {t.description}
                    </p>
                  )}
                  {t.amount !== undefined && (
                    <p className="num mt-1 font-mono text-sm font-bold text-[#10D981]">
                      +{formatCoins(t.amount)} L
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Скрыть"
                  onClick={() => dismiss(t.id)}
                  className="rounded-lg p-1.5 text-[#8F96B2] transition-colors hover:bg-white/10 hover:text-white"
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
                className="h-0.5 origin-left bg-[#FFA200]/80"
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

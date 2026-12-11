import type { ReactNode } from "react";
import { cn } from "@/lib/format";

/**
 * Статус раунда: заменяет «нарядную, но мёртвую» основную кнопку.
 * Пока идёт полёт или идёт пауза, игрок видит текст и таймер, а не кнопку.
 */
export function StatusBar({
  tone = "neutral",
  children,
  icon,
  className,
}: {
  tone?: "neutral" | "brand" | "win" | "loss";
  children: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  const tones = {
    neutral: "border-line-strong bg-raised text-text-2",
    brand: "border-brand/35 bg-brand/10 text-brand",
    win: "border-win/35 bg-win/10 text-win",
    loss: "border-loss/35 bg-loss/10 text-loss",
  };
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex w-full items-center justify-center gap-2 rounded-sm border px-3 py-3 text-body font-semibold",
        tones[tone],
        className,
      )}
    >
      {icon}
      {children}
    </div>
  );
}

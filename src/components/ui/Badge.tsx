import type { ReactNode } from "react";
import { cn } from "@/lib/format";

const TONES = {
  neutral: "border-line-strong bg-raised text-text-2",
  brand: "border-brand/40 bg-brand/10 text-brand",
  win: "border-win/35 bg-win/10 text-win",
  loss: "border-loss/35 bg-loss/10 text-loss",
  money: "border-money/35 bg-money/10 text-money",
  info: "border-info/35 bg-info/10 text-info",
} as const;

export function Badge({
  tone = "neutral",
  children,
  className,
  dot,
}: {
  tone?: keyof typeof TONES;
  children: ReactNode;
  className?: string;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-caption font-semibold",
        TONES[tone],
        className,
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

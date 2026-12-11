import { useEffect, useRef, useState } from "react";
import { cn, formatCoins } from "@/lib/format";

/**
 * Баланс в шапке: плавно «докручивается» до нового значения и подсвечивается
 * зелёным при росте / красным при списании. tabular-nums гарантирует, что
 * цифры не дёргают ширину строки во время анимации.
 */
export function AnimatedBalance({
  value,
  hidden,
  className,
}: {
  value: number;
  hidden?: boolean;
  className?: string;
}) {
  const [display, setDisplay] = useState(value);
  const [pulse, setPulse] = useState<"up" | "down" | null>(null);
  const fromRef = useRef(value);
  const rafRef = useRef(0);

  useEffect(() => {
    if (!Number.isFinite(value)) return;
    const from = fromRef.current;
    const diff = value - from;
    if (Math.abs(diff) < 0.005) {
      fromRef.current = value;
      setDisplay(value);
      return;
    }
    setPulse(diff > 0 ? "up" : "down");
    const start = performance.now();
    const duration = Math.min(900, 340 + Math.abs(diff) * 0.6);
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // easeOutCubic — быстрый старт и мягкое торможение
      const eased = 1 - Math.pow(1 - t, 3);
      const next = from + diff * eased;
      setDisplay(next);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        fromRef.current = value;
        setDisplay(value);
      }
    };
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(tick);
    const clear = window.setTimeout(() => setPulse(null), duration + 260);
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.clearTimeout(clear);
    };
  }, [value]);

  return (
    <span
      className={cn(
        "num inline-block transition-colors duration-300",
        pulse === "up" && "text-jade-300",
        pulse === "down" && "text-ruby-400",
        className,
      )}
      aria-live="polite"
    >
      {hidden ? "••••••" : formatCoins(display)}
    </span>
  );
}

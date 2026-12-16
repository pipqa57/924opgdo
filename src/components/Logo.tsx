import { cn } from "@/lib/format";

export function Logo({
  compact = false,
  withText = true,
  textClassName,
  className,
}: {
  size?: number;
  compact?: boolean;
  withText?: boolean;
  with3D?: boolean;
  celebrateKey?: number;
  textClassName?: string;
  className?: string;
}) {
  if (!withText) return null;

  return (
    <div className={cn("flex items-center", className)}>
      <div className={cn("leading-none", textClassName)}>
        <div className="flex items-center gap-1.5">
          <span
            className={cn(
              "font-display font-extrabold tracking-[0.12em] text-white",
              compact ? "hidden text-[16px] sm:inline sm:text-[20px]" : "text-[20px]",
            )}
          >
            LUMEN
          </span>
          <span
            className={cn(
              "rounded-md bg-gradient-to-r from-[#FFB830] to-[#EE7A00] px-1.5 py-0.5 font-mono text-[9.5px] font-black uppercase tracking-wider text-[#140D02] shadow-sm",
              compact && "hidden sm:inline-block",
            )}
          >
            CASINO
          </span>
        </div>
        <div
          className={cn(
            "mt-1 font-mono text-[9.5px] font-semibold uppercase tracking-[0.18em] text-[#8F96B2]",
            compact && "hidden sm:block",
          )}
        >
          ОНЛАЙН-КАЗИНО · 16 ИГР
        </div>
      </div>
    </div>
  );
}

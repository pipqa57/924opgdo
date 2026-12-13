import { cn } from "@/lib/format";
import { FoxLogo3D } from "./FoxLogo3D";

export function Logo({
  size = 46,
  withText = true,
  with3D = true,
  celebrateKey = 0,
  textClassName,
  className,
}: {
  size?: number;
  withText?: boolean;
  with3D?: boolean;
  celebrateKey?: number;
  textClassName?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      {with3D ? (
        <FoxLogo3D size={size} celebrateKey={celebrateKey} />
      ) : (
        <div
          className="grid shrink-0 place-items-center rounded-xl border border-[#FFA200]/40 bg-gradient-to-br from-[#232738] to-[#13151F] p-1"
          style={{ width: size, height: size }}
        >
          <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
            <polygon points="15,28 11,8 27,18" fill="#FF9800" />
            <polygon points="49,28 53,8 37,18" fill="#FF9800" />
            <polygon
              points="12,28 32,16 52,28 45,45 32,53 19,45"
              fill="#FFA81F"
            />
            <polygon points="13,29 27,39 32,52 19,45" fill="#FFF4E8" />
            <polygon points="51,29 37,39 32,52 45,45" fill="#FFF4E8" />
            <polygon points="20,31 26,33 23,36" fill="#10D981" />
            <polygon points="44,31 38,33 41,36" fill="#10D981" />
            <polygon points="29,46 35,46 32,51" fill="#141720" />
          </svg>
        </div>
      )}

      {withText && (
        <div className={cn("leading-none", textClassName)}>
          <div className="flex items-center gap-1.5">
            <span className="font-display text-[20px] font-extrabold tracking-[0.12em] text-white">
              LUMEN
            </span>
            <span className="rounded bg-[#FFA200] px-1.5 py-0.5 font-mono text-[9.5px] font-black uppercase tracking-wider text-[#140D02]">
              CASINO
            </span>
          </div>
          <div className="mt-1 font-mono text-[9.5px] font-semibold uppercase tracking-[0.18em] text-[#8F96B2]">
            ОНЛАЙН-КАЗИНО · 15 ИГР
          </div>
        </div>
      )}
    </div>
  );
}

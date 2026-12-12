import { useId } from "react";
import { cn } from "@/lib/format";

export function Logo({
  size = 36,
  withText = true,
  className,
}: {
  size?: number;
  withText?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const bgId = `lumen-bg-${uid}`;
  const brassId = `lumen-brass-${uid}`;
  const lightId = `lumen-light-${uid}`;
  const jewelId = `lumen-jewel-${uid}`;

  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
          <defs>
            <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#1A1524" />
              <stop offset="0.55" stopColor="#0D0A12" />
              <stop offset="1" stopColor="#070609" />
            </linearGradient>
            <linearGradient id={brassId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#FFF5D6" />
              <stop offset="0.45" stopColor="#E5BF73" />
              <stop offset="1" stopColor="#A67421" />
            </linearGradient>
            <linearGradient id={lightId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#FFF9E6" />
              <stop offset="0.55" stopColor="#F0CF86" />
              <stop offset="1" stopColor="#C8963E" />
            </linearGradient>
            <linearGradient id={jewelId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#7CFFD0" />
              <stop offset="1" stopColor="#00C978" />
            </linearGradient>
          </defs>

          {/* Основание из тёмного обсидиана с латунной гранью */}
          <rect
            x="1"
            y="1"
            width="62"
            height="62"
            rx="16"
            fill={`url(#${bgId})`}
            stroke={`url(#${brassId})`}
            strokeOpacity="0.65"
            strokeWidth="1.5"
          />

          {/* Внутренняя восьмиугольная рамка салонного медальона */}
          <path
            d="M32 6.5 L50 14 L57.5 32 L50 50 L32 57.5 L14 50 L6.5 32 L14 14 Z"
            fill="none"
            stroke={`url(#${brassId})`}
            strokeOpacity="0.28"
            strokeWidth="1"
          />

          {/* Архитектурная монограмма L со скошенными гранями */}
          <path
            d="M19 16.5 H27.5 L26.5 18.5 V40.5 H41.5 L45.5 47 H19 V16.5 Z"
            fill={`url(#${brassId})`}
          />

          {/* Тонкая световая кромка на перекладине L */}
          <path
            d="M20.5 18 H24.8 V42 H42.5"
            fill="none"
            stroke="#FFF9E8"
            strokeOpacity="0.38"
            strokeWidth="1"
          />

          {/* Звезда LUMEN (4-лучевая призма света) в правом верхнем поле */}
          <path
            d="M41.5 13 L43.9 20.6 L51.5 23 L43.9 25.4 L41.5 33 L39.1 25.4 L31.5 23 L39.1 20.6 Z"
            fill={`url(#${lightId})`}
          />

          {/* Изумрудная грань в сердце призмы */}
          <polygon
            points="41.5,20.3 44.2,23 41.5,25.7 38.8,23"
            fill={`url(#${jewelId})`}
          />
        </svg>

        <div
          className="pointer-events-none absolute inset-0 rounded-[16px] opacity-35 blur-lg"
          style={{
            background:
              "radial-gradient(circle, rgba(229,191,115,0.38), transparent 72%)",
          }}
        />
      </div>

      {withText && (
        <div className="leading-none">
          <div className="font-display text-[19px] font-extrabold tracking-[0.18em] text-white">
            LUMEN
          </div>
          <div className="mt-1 text-[11px] sm:text-[9px] font-semibold uppercase tracking-[0.26em] text-gold-300/65">
            Privé Casino
          </div>
        </div>
      )}
    </div>
  );
}

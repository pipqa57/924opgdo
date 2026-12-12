import { useId } from "react";
import type { SlotSymbol } from "./config";

/**
 * Векторные иллюстрации символов игрового автомата.
 * Высококонтрастные градиентные иконки с бликами вместо системных эмодзи.
 */
export function SlotSymbolArt({
  symbol,
  highlighted = false,
  className = "h-12 w-12 sm:h-14 sm:w-14",
}: {
  symbol: SlotSymbol;
  highlighted?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const id = symbol.id;

  const filterGlow = highlighted
    ? `drop-shadow(0 0 12px ${symbol.glow ?? symbol.color})`
    : "drop-shadow(0 4px 8px rgba(0,0,0,0.65))";

  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      style={{ filter: filterGlow }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`gold-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFF7DB" />
          <stop offset="45%" stopColor="#F2CE74" />
          <stop offset="100%" stopColor="#9A6818" />
        </linearGradient>
        <linearGradient id={`ruby-${uid}`} x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#FDA4AF" />
          <stop offset="45%" stopColor="#E11D48" />
          <stop offset="100%" stopColor="#881337" />
        </linearGradient>
        <linearGradient id={`ice-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F0F9FF" />
          <stop offset="45%" stopColor="#7DD3FC" />
          <stop offset="100%" stopColor="#0369A1" />
        </linearGradient>
        <linearGradient id={`jade-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#CCFBF1" />
          <stop offset="48%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#065F46" />
        </linearGradient>
        <linearGradient id={`plum-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#EDE9FE" />
          <stop offset="45%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#4C1D95" />
        </linearGradient>
        <linearGradient id={`chrome-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="50%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
      </defs>

      {/* СЕМЁРКА (Золотая или Синяя) */}
      {(id === "seven" || id === "sevenblue") && (
        <g>
          <path
            d="M14 14 H52 L31 54 H18 L37 23 H14 Z"
            fill={id === "sevenblue" ? `url(#ice-${uid})` : `url(#gold-${uid})`}
            stroke={id === "sevenblue" ? "#E0F2FE" : "#FFF6D6"}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M17 17 H47 L44 21 H17 Z"
            fill="#FFFFFF"
            opacity="0.45"
          />
        </g>
      )}

      {/* BAR (Слиток) */}
      {id === "bar" && (
        <g>
          <rect
            x="6"
            y="18"
            width="52"
            height="28"
            rx="6"
            fill="#141118"
            stroke={`url(#gold-${uid})`}
            strokeWidth="3"
          />
          <rect
            x="10"
            y="22"
            width="44"
            height="20"
            rx="3.5"
            fill={`url(#gold-${uid})`}
            opacity="0.16"
          />
          <text
            x="32"
            y="38.5"
            textAnchor="middle"
            fontSize="18"
            fontWeight="900"
            letterSpacing="1.5"
            fill={`url(#gold-${uid})`}
          >
            BAR
          </text>
        </g>
      )}

      {/* MEGA (Wild эмблема) */}
      {id === "mega" && (
        <g>
          <polygon
            points="32,6 56,19 56,45 32,58 8,45 8,19"
            fill="#06291E"
            stroke={`url(#jade-${uid})`}
            strokeWidth="3"
          />
          <text
            x="32"
            y="39"
            textAnchor="middle"
            fontSize="24"
            fontWeight="900"
            fill={`url(#jade-${uid})`}
          >
            M
          </text>
        </g>
      )}

      {/* КОЛОКОЛ */}
      {id === "bell" && (
        <g>
          <circle cx="32" cy="11" r="4" fill={`url(#gold-${uid})`} />
          <path
            d="M18 39 C18 22 22 14 32 14 C42 14 46 22 46 39 L51 46 H13 Z"
            fill={`url(#gold-${uid})`}
            stroke="#FFF4CC"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M24 22 C24 19 27 17 29 17"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.65"
          />
          <circle cx="32" cy="50" r="4.5" fill="#B47B1A" stroke="#FDE68A" strokeWidth="1.5" />
        </g>
      )}

      {/* ВИШНИ */}
      {id === "cherry" && (
        <g>
          <path
            d="M22 36 C24 22 33 14 40 10 C39 20 42 29 44 37"
            fill="none"
            stroke="#4ADE80"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M40 10 C47 10 52 14 50 18 C45 19 41 16 40 10 Z"
            fill="#22C55E"
          />
          <circle
            cx="21"
            cy="43"
            r="10.5"
            fill={`url(#ruby-${uid})`}
            stroke="#FDA4AF"
            strokeWidth="1.4"
          />
          <circle cx="17.5" cy="39" r="3" fill="#FFFFFF" opacity="0.55" />
          <circle
            cx="43"
            cy="45"
            r="10.5"
            fill={`url(#ruby-${uid})`}
            stroke="#FDA4AF"
            strokeWidth="1.4"
          />
          <circle cx="39.5" cy="41" r="3" fill="#FFFFFF" opacity="0.55" />
        </g>
      )}

      {/* ЛИМОН / АПЕЛЬСИН */}
      {(id === "lemon" || id === "orange") && (
        <g>
          <ellipse
            cx="32"
            cy="34"
            rx={id === "orange" ? 18 : 20}
            ry={id === "orange" ? 18 : 14}
            transform={id === "lemon" ? "rotate(-18 32 34)" : undefined}
            fill={id === "orange" ? "#FB923C" : "#FACC15"}
            stroke="#FEF9C3"
            strokeWidth="2"
          />
          <path
            d="M23 26 C28 22 36 22 40 25"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.6"
            strokeLinecap="round"
            opacity="0.55"
          />
          <path
            d="M34 15 C38 9 47 10 46 16 C41 18 36 17 34 15 Z"
            fill="#22C55E"
          />
        </g>
      )}

      {/* ВИНОГРАД / СЛИВА */}
      {(id === "plum" || id === "grape") && (
        <g>
          <path
            d="M32 10 V18"
            stroke="#4ADE80"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {[
            [24, 25],
            [32, 24],
            [40, 25],
            [27, 34],
            [37, 34],
            [32, 44],
          ].map(([cx, cy], idx) => (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r="7.5"
              fill={`url(#plum-${uid})`}
              stroke="#DDD6FE"
              strokeWidth="1.3"
            />
          ))}
        </g>
      )}

      {/* АРБУЗ */}
      {id === "melon" && (
        <g>
          <path
            d="M10 26 C12 46 52 46 54 26 Z"
            fill="#16A34A"
            stroke="#86EFAC"
            strokeWidth="2"
          />
          <path d="M14 27 C17 42 47 42 50 27 Z" fill={`url(#ruby-${uid})`} />
          <circle cx="25" cy="33" r="1.4" fill="#111" />
          <circle cx="32" cy="36" r="1.4" fill="#111" />
          <circle cx="39" cy="33" r="1.4" fill="#111" />
        </g>
      )}

      {/* КЛУБНИКА */}
      {id === "straw" && (
        <g>
          <path
            d="M17 24 C17 16 47 16 47 24 C47 38 37 52 32 54 C27 52 17 38 17 24 Z"
            fill={`url(#ruby-${uid})`}
            stroke="#FECDD3"
            strokeWidth="1.6"
          />
          <path
            d="M22 18 L32 12 L42 18 L36 22 L32 18 L28 22 Z"
            fill="#22C55E"
          />
          <circle cx="27" cy="30" r="1.3" fill="#FDE68A" />
          <circle cx="37" cy="30" r="1.3" fill="#FDE68A" />
          <circle cx="32" cy="38" r="1.3" fill="#FDE68A" />
        </g>
      )}

      {/* ЗВЕЗДА */}
      {id === "star" && (
        <polygon
          points="32,8 39,23 55,25 43,37 46,53 32,45 18,53 21,37 9,25 25,23"
          fill={`url(#gold-${uid})`}
          stroke="#FFF8DC"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      )}

      {/* АЛМАЗ / КРИСТАЛЛ / КАПЛЯ / ОСКОЛОК / СКАТТЕР */}
      {(id === "diamond" ||
        id === "ice" ||
        id === "drop" ||
        id === "shard" ||
        id === "gem") && (
        <g>
          <polygon
            points="18,14 46,14 56,28 32,54 8,28"
            fill={`url(#ice-${uid})`}
            stroke="#E0F2FE"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <polyline
            points="8,28 56,28 32,54 22,28 32,14 42,28 32,54"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.4"
            opacity="0.55"
          />
        </g>
      )}

      {/* КОРОНА */}
      {id === "crown" && (
        <g>
          <path
            d="M11 45 L14 20 L25 31 L32 15 L39 31 L50 20 L53 45 Z"
            fill={`url(#gold-${uid})`}
            stroke="#FFF4CC"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect
            x="12"
            y="45"
            width="40"
            height="6"
            rx="2"
            fill={`url(#gold-${uid})`}
          />
          <circle cx="32" cy="36" r="3" fill={`url(#ruby-${uid})`} />
        </g>
      )}

      {/* КОЛЬЦО */}
      {id === "ring" && (
        <g>
          <circle
            cx="32"
            cy="36"
            r="16"
            fill="none"
            stroke={`url(#gold-${uid})`}
            strokeWidth="6"
          />
          <polygon
            points="25,13 39,13 43,21 32,27 21,21"
            fill={`url(#ice-${uid})`}
            stroke="#FFF"
            strokeWidth="1.4"
          />
        </g>
      )}

      {/* КЛЕВЕР */}
      {id === "clover" && (
        <g>
          <path
            d="M32 34 C32 45 36 50 40 53"
            fill="none"
            stroke="#16A34A"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <circle cx="24" cy="24" r="9" fill={`url(#jade-${uid})`} />
          <circle cx="40" cy="24" r="9" fill={`url(#jade-${uid})`} />
          <circle cx="24" cy="38" r="9" fill={`url(#jade-${uid})`} />
          <circle cx="40" cy="38" r="9" fill={`url(#jade-${uid})`} />
          <circle cx="32" cy="31" r="4" fill="#A7F3D0" />
        </g>
      )}

      {/* МОНЕТА */}
      {id === "coin" && (
        <g>
          <circle
            cx="32"
            cy="32"
            r="20"
            fill={`url(#gold-${uid})`}
            stroke="#FFF6D6"
            strokeWidth="2.2"
          />
          <circle
            cx="32"
            cy="32"
            r="14"
            fill="none"
            stroke="#8A5A12"
            strokeWidth="1.6"
            opacity="0.65"
          />
          <text
            x="32"
            y="38"
            textAnchor="middle"
            fontSize="18"
            fontWeight="900"
            fill="#5E3C08"
          >
            L
          </text>
        </g>
      )}

      {/* НЕОН / КИБЕРПАНК СИМВОЛЫ */}
      {id === "glitch" && (
        <g>
          <polygon
            points="32,8 54,32 32,56 10,32"
            fill="#1D1135"
            stroke={`url(#plum-${uid})`}
            strokeWidth="3"
          />
          <text
            x="32"
            y="39"
            textAnchor="middle"
            fontSize="22"
            fontWeight="900"
            fill="#DDD6FE"
          >
            W
          </text>
        </g>
      )}

      {id === "skull" && (
        <g>
          <path
            d="M17 29 C17 17 47 17 47 29 C47 36 42 40 41 44 V50 H23 V44 C22 40 17 36 17 29 Z"
            fill="#F472B6"
            stroke="#FCE7F3"
            strokeWidth="1.8"
          />
          <circle cx="26" cy="30" r="3.8" fill="#14081A" />
          <circle cx="38" cy="30" r="3.8" fill="#14081A" />
          <path d="M28 45 V50 M32 45 V50 M36 45 V50" stroke="#14081A" strokeWidth="2" />
        </g>
      )}

      {id === "pad" && (
        <g>
          <polygon
            points="32,10 51,21 51,43 32,54 13,43 13,21"
            fill="#0A232E"
            stroke="#22D3EE"
            strokeWidth="2.8"
          />
          <circle cx="32" cy="32" r="7" fill="#22D3EE" opacity="0.85" />
        </g>
      )}

      {id === "arrow" && (
        <polygon
          points="14,16 52,32 14,48 24,32"
          fill={`url(#plum-${uid})`}
          stroke="#EDE9FE"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      )}

      {id === "dot" && (
        <g>
          <circle
            cx="32"
            cy="32"
            r="17"
            fill="#1E1B4B"
            stroke="#818CF8"
            strokeWidth="3"
          />
          <circle cx="32" cy="32" r="7" fill="#C7D2FE" />
        </g>
      )}

      {id === "plus" && (
        <path
          d="M26 12 H38 V26 H52 V38 H38 V52 H26 V38 H12 V26 H26 Z"
          fill={`url(#chrome-${uid})`}
          stroke="#E2E8F0"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      )}

      {id === "bolt" && (
        <polygon
          points="36,8 16,35 30,35 26,56 48,28 34,28"
          fill="#FDE047"
          stroke="#FEF9C3"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

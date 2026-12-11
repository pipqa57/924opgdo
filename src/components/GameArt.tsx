import type { GameArtKind, AccentKey } from "@/types";

const ACCENT_HEX: Record<AccentKey, string> = {
  jade: "#00E58A",
  gold: "#E5BF73",
  orchid: "#A78BFA",
  ruby: "#FB7185",
  sky: "#38BDF8",
};

interface ArtProps {
  kind: GameArtKind;
  accent: AccentKey;
  seed?: number;
  className?: string;
}

/** Архитектурная графика в стиле частного салона: обсидиан, латунь и чистые эмблемы. */
export function GameArt({ kind, accent, seed = 1, className }: ArtProps) {
  const c = ACCENT_HEX[accent];
  const id = `ga-${kind}-${accent}-${seed}`;
  return (
    <svg
      viewBox="0 0 400 240"
      className={className}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${id}-bg`} cx="50%" cy="28%" r="86%">
          <stop offset="0%" stopColor={c} stopOpacity="0.22" />
          <stop offset="48%" stopColor="#1d1712" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#070609" stopOpacity="0.98" />
        </radialGradient>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FBF0D1" />
          <stop offset="50%" stopColor="#E5BF73" />
          <stop offset="100%" stopColor="#9E7324" />
        </linearGradient>
        <linearGradient id={`${id}-hull`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFF8EB" />
          <stop offset="55%" stopColor="#D7B46A" />
          <stop offset="100%" stopColor="#7C5A1B" />
        </linearGradient>
        <linearGradient id={`${id}-line`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#E5BF73" stopOpacity="0.25" />
          <stop offset="65%" stopColor="#FBF0D1" stopOpacity="0.9" />
          <stop offset="100%" stopColor={c} />
        </linearGradient>
        <filter id={`${id}-glow`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="5" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <pattern
          id={`${id}-grid`}
          width="32"
          height="32"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M32 0H0V32"
            fill="none"
            stroke="#E5BF73"
            strokeOpacity="0.065"
            strokeWidth="0.75"
          />
        </pattern>
      </defs>
      <rect width="400" height="240" fill={`url(#${id}-bg)`} />
      <rect width="400" height="240" fill={`url(#${id}-grid)`} />
      {/* тонкая латунная рамка внутри иллюстрации */}
      <rect
        x="10"
        y="10"
        width="380"
        height="220"
        rx="10"
        fill="none"
        stroke="#E5BF73"
        strokeOpacity="0.12"
        strokeWidth="1"
      />
      <Body kind={kind} c={c} id={id} seed={seed} />
    </svg>
  );
}

function Body({
  kind,
  c,
  id,
  seed,
}: {
  kind: GameArtKind;
  c: string;
  id: string;
  seed: number;
}) {
  const s = seed;
  switch (kind) {
    case "plinko":
      return (
        <g>
          {/* Треугольная тень пирамиды */}
          <polygon
            points="200,32 340,180 60,180"
            fill="rgba(229,191,115,0.04)"
            stroke="rgba(229,191,115,0.12)"
            strokeWidth="1"
          />
          {[0, 1, 2, 3, 4, 5].map((row) =>
            Array.from({ length: row + 3 }).map((_, i) => (
              <circle
                key={`${row}-${i}`}
                cx={200 + (i - (row + 2) / 2) * 26}
                cy={48 + row * 21}
                r="2.8"
                fill="#E5BF73"
                fillOpacity={0.65}
              />
            )),
          )}
          <g>
            {["26×", "4×", "1.5×", "0.4×", "1.5×", "4×", "26×"].map((m, i) => (
              <g key={i}>
                <rect
                  x={22 + i * 51}
                  y={184}
                  width="46"
                  height="28"
                  rx="6"
                  fill={
                    i === 0 || i === 6
                      ? "rgba(229,191,115,0.22)"
                      : i === 3
                        ? "rgba(244,63,94,0.2)"
                        : "rgba(255,255,255,0.045)"
                  }
                  stroke={
                    i === 0 || i === 6
                      ? "rgba(229,191,115,0.6)"
                      : "rgba(255,255,255,0.12)"
                  }
                />
                <text
                  x={45 + i * 51}
                  y={202}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill="#FBF0D1"
                >
                  {m}
                </text>
              </g>
            ))}
          </g>
          <path
            d={`M194 34 Q206 75 ${198 + (s % 3) * 14 - 14} 118`}
            fill="none"
            stroke="#FBF0D1"
            strokeOpacity="0.4"
            strokeDasharray="3 5"
            strokeWidth="1.6"
          />
          <circle
            cx={198 + (s % 3) * 14 - 14}
            cy="122"
            r="9"
            fill={c}
            filter={`url(#${id}-glow)`}
          />
          <circle
            cx={196 + (s % 3) * 14 - 14}
            cy="119"
            r="3"
            fill="#fff"
            opacity="0.9"
          />
        </g>
      );

    case "rocket":
      return (
        <g>
          {Array.from({ length: 24 }).map((_, i) => (
            <circle
              key={i}
              cx={((i * 89) % 360) + 20}
              cy={((i * 47) % 150) + 20}
              r={i % 4 === 0 ? 1.8 : 0.9}
              fill="#FBF0D1"
              opacity={0.14 + (i % 4) * 0.12}
            />
          ))}
          <path
            d="M36 202 C110 198 160 165 210 132 C258 100 288 70 318 48"
            fill="none"
            stroke={`url(#${id}-line)`}
            strokeWidth="3"
          />
          <path
            d="M36 202 C110 198 160 165 210 132 C258 100 288 70 318 48 L318 202 Z"
            fill="url(#ga-rocket-ruby-1-bg)"
            opacity="0.35"
          />
          <g transform="translate(306 58) rotate(38)">
            {/* Пламя */}
            <path
              d="M-8 22 Q0 58 8 22 Z"
              fill="#F59E0B"
              filter={`url(#${id}-glow)`}
            />
            <path d="M-4 22 Q0 42 4 22 Z" fill="#FFFBEB" />
            {/* Стабилизаторы */}
            <path d="M-12 6 L-24 23 L-11 19 Z" fill="#E11D48" />
            <path d="M12 6 L24 23 L11 19 Z" fill="#E11D48" />
            {/* Корпус */}
            <path
              d="M0 -34 C11 -20 13 -2 12 18 L-12 18 C-13 -2 -11 -20 0 -34 Z"
              fill={`url(#${id}-hull)`}
            />
            <path
              d="M0 -34 C6 -25 9 -14 10 -6 L-10 -6 C-9 -14 -6 -25 0 -34 Z"
              fill="#E11D48"
            />
            <rect x="-8" y="18" width="16" height="4" rx="1" fill="#473A24" />
            <circle
              cx="0"
              cy="4"
              r="5.5"
              fill="#0E1726"
              stroke="#FBF0D1"
              strokeWidth="1.6"
            />
            <circle cx="-1.5" cy="2.5" r="1.5" fill="#7DD3FC" opacity="0.85" />
          </g>
          <text
            x="38"
            y="78"
            fontSize="40"
            fontWeight="800"
            fill="#FBF0D1"
            fontFamily="Manrope,sans-serif"
          >
            4.82×
          </text>
          <text
            x="40"
            y="98"
            fontSize="10"
            fontWeight="700"
            fill="#E5BF73"
            opacity="0.65"
            letterSpacing="2"
          >
            ОРБИТАЛЬНЫЙ ВЗЛЁТ
          </text>
        </g>
      );

    case "dice":
      return (
        <g>
          <path d="M40 120 H360" stroke="#E5BF73" strokeOpacity="0.18" strokeDasharray="3 6" />
          <g transform="translate(114 58) rotate(-11)">
            <rect
              width="82"
              height="82"
              rx="18"
              fill="#FAF3E3"
              stroke="#E5BF73"
              strokeWidth="2"
            />
            <g fill="#1A1308">
              <circle cx="22" cy="22" r="6" />
              <circle cx="60" cy="22" r="6" />
              <circle cx="41" cy="41" r="6" />
              <circle cx="22" cy="60" r="6" />
              <circle cx="60" cy="60" r="6" />
            </g>
          </g>
          <g transform="translate(212 94) rotate(12)">
            <rect
              width="82"
              height="82"
              rx="18"
              fill="#14111A"
              stroke={`url(#${id}-gold)`}
              strokeWidth="2.5"
            />
            <g fill="#FBF0D1">
              <circle cx="24" cy="24" r="6" />
              <circle cx="58" cy="58" r="6" />
              <circle cx="58" cy="24" r="6" />
              <circle cx="24" cy="58" r="6" />
            </g>
          </g>
        </g>
      );

    case "mines":
      return (
        <g>
          {Array.from({ length: 25 }).map((_, i) => {
            const col = i % 5;
            const row = Math.floor(i / 5);
            const isGem = i === 6 || i === 18;
            const isBomb = i === 12;
            return (
              <g key={i}>
                <rect
                  x={102 + col * 40}
                  y={28 + row * 37}
                  width="34"
                  height="31"
                  rx="7"
                  fill={
                    isGem
                      ? "rgba(0,229,138,0.16)"
                      : isBomb
                        ? "rgba(244,63,94,0.22)"
                        : "rgba(255,255,255,0.035)"
                  }
                  stroke={
                    isGem
                      ? "#00E58A"
                      : isBomb
                        ? "#FB7185"
                        : "rgba(229,191,115,0.16)"
                  }
                  strokeWidth={isGem || isBomb ? 1.6 : 0.9}
                />
                {isGem && (
                  <path
                    d={`M${102 + col * 40 + 17} ${28 + row * 37 + 6} L${102 + col * 40 + 26} ${28 + row * 37 + 15.5} L${102 + col * 40 + 17} ${28 + row * 37 + 25} L${102 + col * 40 + 8} ${28 + row * 37 + 15.5} Z`}
                    fill="#7BF0C0"
                  />
                )}
                {isBomb && (
                  <circle
                    cx={102 + col * 40 + 17}
                    cy={28 + row * 37 + 15.5}
                    r="6.5"
                    fill="#FB7185"
                  />
                )}
              </g>
            );
          })}
          <text
            x="336"
            y="84"
            textAnchor="middle"
            fontSize="24"
            fontWeight="800"
            fill="#FBF0D1"
          >
            3.42×
          </text>
          <text
            x="336"
            y="102"
            textAnchor="middle"
            fontSize="9"
            letterSpacing="1.6"
            fill="#E5BF73"
            opacity="0.65"
          >
            СЕЙФ
          </text>
        </g>
      );

    case "limbo":
      return (
        <g>
          <g transform="translate(268 124)">
            <circle r="74" fill="none" stroke="#E5BF73" strokeOpacity="0.2" strokeWidth="1.2" />
            <circle
              r="58"
              fill="none"
              stroke={c}
              strokeOpacity="0.45"
              strokeWidth="1.5"
              strokeDasharray="6 6"
            />
            <circle r="40" fill="none" stroke="#FBF0D1" strokeOpacity="0.18" />
            <line x1="-82" y1="0" x2="82" y2="0" stroke="#E5BF73" strokeOpacity="0.35" />
            <circle r="8" fill={c} filter={`url(#${id}-glow)`} />
          </g>
          <text
            x="36"
            y="96"
            fontSize="42"
            fontWeight="800"
            fill="#FBF0D1"
            fontFamily="Manrope,sans-serif"
          >
            24.5×
          </text>
          <text
            x="38"
            y="118"
            fontSize="10"
            fill="#E5BF73"
            opacity="0.7"
            letterSpacing="2"
          >
            АСТРОЛЯБИЯ ЦЕЛИ
          </text>
        </g>
      );

    case "keno": {
      const nums = Array.from({ length: 24 }, (_, i) => i + 1);
      const picked = new Set([3, 7, 12, 17, 21]);
      const drawn = new Set([5, 7, 11, 17, 19, 21]);
      return (
        <g>
          {nums.map((n, i) => {
            const col = i % 8;
            const row = Math.floor(i / 8);
            const isDrawn = drawn.has(n);
            const isPicked = picked.has(n);
            const cx = 66 + col * 38;
            const cy = 58 + row * 46;
            return (
              <g key={n}>
                <circle
                  cx={cx}
                  cy={cy}
                  r="16"
                  fill={
                    isDrawn && isPicked
                      ? "#E5BF73"
                      : isPicked
                        ? "rgba(167,139,250,0.22)"
                        : "rgba(255,255,255,0.04)"
                  }
                  stroke={
                    isDrawn
                      ? "#FBF0D1"
                      : isPicked
                        ? "#A78BFA"
                        : "rgba(229,191,115,0.16)"
                  }
                  strokeWidth={isDrawn ? 1.8 : 1}
                />
                <text
                  x={cx}
                  y={cy + 4}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  fill={isDrawn && isPicked ? "#191103" : "#FBF0D1"}
                  opacity={isDrawn || isPicked ? 1 : 0.55}
                >
                  {n}
                </text>
              </g>
            );
          })}
        </g>
      );
    }

    case "wheel": {
      const segments = 16;
      return (
        <g transform="translate(200 124)">
          <circle
            r="96"
            fill="#120E14"
            stroke={`url(#${id}-gold)`}
            strokeWidth="4"
          />
          {Array.from({ length: segments }).map((_, i) => {
            const a0 = (i / segments) * Math.PI * 2 - Math.PI / 2;
            const a1 = ((i + 1) / segments) * Math.PI * 2 - Math.PI / 2;
            const r = 88;
            const x0 = Math.cos(a0) * r;
            const y0 = Math.sin(a0) * r;
            const x1 = Math.cos(a1) * r;
            const y1 = Math.sin(a1) * r;
            const fill =
              i === 0
                ? "#E5BF73"
                : i % 4 === 0
                  ? "#009D61"
                  : i % 2 === 0
                    ? "#9F1239"
                    : "#1B1622";
            return (
              <path
                key={i}
                d={`M0 0 L${x0} ${y0} A${r} ${r} 0 0 1 ${x1} ${y1} Z`}
                fill={fill}
                stroke="#E5BF73"
                strokeOpacity="0.28"
                strokeWidth="1"
              />
            );
          })}
          <circle r="24" fill="#120E14" stroke="#E5BF73" strokeWidth="2.5" />
          <circle r="7" fill="#FBF0D1" />
          <path d="M-9 -104 L0 -84 L9 -104 Z" fill="#FBF0D1" />
        </g>
      );
    }

    case "hilo":
      return (
        <g>
          <g transform="translate(86 58) rotate(-8)">
            <rect width="74" height="108" rx="10" fill="#FFFDF8" stroke="#E5BF73" strokeWidth="1.6" />
            <text x="14" y="29" fontSize="20" fontWeight="800" style={{ fill: "#18130B" }}>
              7
            </text>
            <text x="37" y="69" textAnchor="middle" fontSize="32" style={{ fill: "#18130B" }}>
              ♠
            </text>
          </g>
          <path d="M180 112 H220" stroke="#E5BF73" strokeOpacity="0.65" strokeWidth="2" strokeDasharray="3 4" />
          <polygon points="200,72 214,92 186,92" fill="#00E58A" />
          <polygon points="200,152 214,132 186,132" fill="#FB7185" opacity="0.7" />
          <g transform="translate(238 56) rotate(7)">
            <rect width="74" height="108" rx="10" fill="#171219" stroke={`url(#${id}-gold)`} strokeWidth="2" />
            <text x="14" y="29" fontSize="20" fontWeight="800" fill="#FBF0D1">
              K
            </text>
            <text x="37" y="69" textAnchor="middle" fontSize="32" fill="#E5BF73">
              ♦
            </text>
          </g>
          <text x="200" y="206" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FBF0D1" opacity="0.75" letterSpacing="2">
            ВЫШЕ · НИЖЕ · 3.45×
          </text>
        </g>
      );

    case "tower":
      return (
        <g>
          {[0, 1, 2, 3, 4].map((floor) => {
            const y = 176 - floor * 33;
            return (
              <g key={floor}>
                {[0, 1, 2].map((col) => {
                  const x = 114 + col * 60;
                  const active = floor < 3 && col === (floor === 0 ? 1 : floor === 1 ? 2 : 0);
                  const current = floor === 3;
                  return (
                    <rect
                      key={col}
                      x={x}
                      y={y}
                      width="50"
                      height="25"
                      rx="6"
                      fill={
                        active
                          ? "rgba(0,229,138,0.22)"
                          : current
                            ? "rgba(229,191,115,0.18)"
                            : "rgba(255,255,255,0.04)"
                      }
                      stroke={
                        active
                          ? "#00E58A"
                          : current
                            ? "#E5BF73"
                            : "rgba(229,191,115,0.16)"
                      }
                      strokeWidth={active || current ? 1.5 : 0.9}
                    />
                  );
                })}
              </g>
            );
          })}
          <text x="200" y="34" textAnchor="middle" fontSize="11" fontWeight="800" fill="#FBF0D1" letterSpacing="2.2">
            БАШНЯ · 8 ЭТАЖЕЙ
          </text>
        </g>
      );

    case "coinflip":
      return (
        <g>
          <circle cx="200" cy="116" r="68" fill="#171219" stroke={`url(#${id}-gold)`} strokeWidth="4" />
          <circle cx="200" cy="116" r="56" fill="none" stroke="#FBF0D1" strokeOpacity="0.35" strokeDasharray="4 4" />
          <circle cx="200" cy="116" r="46" fill={`url(#${id}-gold)`} opacity="0.16" />
          <path d="M182 88 H194 V134 H222 V146 H182 Z" fill={`url(#${id}-gold)`} />
          <path d="M214 82 L217 91 L226 94 L217 97 L214 106 L211 97 L202 94 L211 91 Z" fill="#FFF8E3" />
          <text x="200" y="208" textAnchor="middle" fontSize="11" fontWeight="700" fill="#E5BF73" opacity="0.75" letterSpacing="2">
            ОРЁЛ · РЕШКА · 1.96×
          </text>
        </g>
      );

    case "vault":
      return (
        <g>
          <rect x="64" y="48" width="272" height="128" rx="16" fill="#0F0D14" stroke={`url(#${id}-gold)`} strokeWidth="2" />
          {[0, 1, 2].map((i) => {
            const cx = 118 + i * 82;
            const win = i === 1;
            return (
              <g key={i}>
                <rect
                  x={cx - 34}
                  y="66"
                  width="68"
                  height="92"
                  rx="10"
                  fill={win ? "rgba(56,189,248,0.16)" : "rgba(255,255,255,0.03)"}
                  stroke={win ? "#38BDF8" : "rgba(229,191,115,0.22)"}
                  strokeWidth={win ? 1.8 : 1}
                />
                <polygon
                  points={`${cx},88 ${cx + 16},110 ${cx},132 ${cx - 16},110`}
                  fill={win ? "#7DD3FC" : "#E5BF73"}
                  opacity={win ? 1 : 0.45}
                />
              </g>
            );
          })}
          <polygon points="200,44 206,56 194,56" fill="#FBF0D1" />
          <polygon points="200,180 206,168 194,168" fill="#FBF0D1" />
          <text x="200" y="206" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FBF0D1" opacity="0.75" letterSpacing="2">
            СЕЙФЫ · ДО 50×
          </text>
        </g>
      );

    case "roulette": {
      const pockets = 18;
      return (
        <g transform="translate(200 120)">
          <circle r="92" fill="#181014" stroke={`url(#${id}-gold)`} strokeWidth="4" />
          {Array.from({ length: pockets }).map((_, i) => {
            const a0 = (i / pockets) * Math.PI * 2 - Math.PI / 2;
            const a1 = ((i + 1) / pockets) * Math.PI * 2 - Math.PI / 2;
            const r = 82;
            const x0 = Math.cos(a0) * r;
            const y0 = Math.sin(a0) * r;
            const x1 = Math.cos(a1) * r;
            const y1 = Math.sin(a1) * r;
            const fill = i === 0 ? "#009D61" : i % 2 === 0 ? "#121017" : "#9F1239";
            return (
              <path
                key={i}
                d={`M0 0 L${x0} ${y0} A${r} ${r} 0 0 1 ${x1} ${y1} Z`}
                fill={fill}
                stroke="#E5BF73"
                strokeOpacity="0.35"
                strokeWidth="0.9"
              />
            );
          })}
          <circle r="44" fill="#120E14" stroke="#E5BF73" strokeWidth="2" />
          <line x1="-22" y1="0" x2="22" y2="0" stroke="#E5BF73" strokeWidth="2.2" />
          <line x1="0" y1="-22" x2="0" y2="22" stroke="#E5BF73" strokeWidth="2.2" />
          <circle r="8" fill="#FBF0D1" />
          <circle cx="48" cy="-36" r="5" fill="#FFFDF8" filter={`url(#${id}-glow)`} />
        </g>
      );
    }

    case "slots": {
      const symbols = ["7", "★", "♦"];
      return (
        <g>
          <rect
            x="76"
            y="40"
            width="248"
            height="156"
            rx="18"
            fill="#100D14"
            stroke={`url(#${id}-gold)`}
            strokeWidth="2"
          />
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect
                x={92 + i * 76}
                y="56"
                width="64"
                height="124"
                rx="10"
                fill="#07050A"
                stroke="rgba(229,191,115,0.22)"
              />
              <text
                x={124 + i * 76}
                y="132"
                textAnchor="middle"
                fontSize="44"
                fontWeight="800"
                fill={i === 0 ? "#FBF0D1" : c}
                filter={`url(#${id}-glow)`}
                fontFamily="Manrope,sans-serif"
              >
                {symbols[i]}
              </text>
            </g>
          ))}
          <line
            x1="82"
            y1="118"
            x2="318"
            y2="118"
            stroke="#E5BF73"
            strokeOpacity="0.35"
            strokeDasharray="4 4"
          />
        </g>
      );
    }

    case "baccarat":
    case "blackjack": {
      const isBj = kind === "blackjack";
      return (
        <g>
          {/* Дуга сукна Монте-Карло */}
          <path
            d="M36 218 A170 95 0 0 1 364 218"
            fill="rgba(0,157,97,0.12)"
            stroke="#E5BF73"
            strokeOpacity="0.35"
            strokeWidth="1.5"
          />
          <g transform="translate(106 46) rotate(-10)">
            <rect width="78" height="114" rx="10" fill="#FFFDF8" stroke="#E5BF73" strokeWidth="1.5" />
            <text x="14" y="30" fontSize="20" fontWeight="800" style={{ fill: "#18130B" }}>
              A
            </text>
            <text x="39" y="72" textAnchor="middle" fontSize="34" style={{ fill: "#18130B" }}>
              ♠
            </text>
          </g>
          <g transform="translate(174 54) rotate(5)">
            <rect width="78" height="114" rx="10" fill="#FFFDF8" stroke="#E5BF73" strokeWidth="1.5" />
            <text x="14" y="30" fontSize="20" fontWeight="800" style={{ fill: "#9F1239" }}>
              {isBj ? "K" : "9"}
            </text>
            <text x="39" y="72" textAnchor="middle" fontSize="34" style={{ fill: "#9F1239" }}>
              ♦
            </text>
          </g>
          <g transform="translate(248 56) rotate(-3)">
            <rect width="76" height="112" rx="10" fill="#171219" stroke="#E5BF73" strokeOpacity="0.6" strokeWidth="1.5" />
            <rect x="8" y="8" width="60" height="96" rx="6" fill="none" stroke="#E5BF73" strokeOpacity="0.28" />
            <text x="38" y="66" textAnchor="middle" fontSize="22" fontWeight="800" fill="#E5BF73">
              L
            </text>
          </g>
          <text
            x="200"
            y="206"
            textAnchor="middle"
            fontSize="11"
            fontWeight="700"
            fill="#F3DBA2"
            opacity="0.7"
            letterSpacing="2.4"
          >
            {isBj ? "BLACKJACK · 3 TO 2" : "ИГРОК · БАНКИР"}
          </text>
        </g>
      );
    }

    default:
      return null;
  }
}

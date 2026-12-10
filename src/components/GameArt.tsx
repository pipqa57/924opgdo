import type { GameArtKind, AccentKey } from "@/types";

const ACCENT_HEX: Record<AccentKey, string> = {
  jade: "#1FE39B",
  gold: "#EECB7A",
  orchid: "#8B7CF6",
  ruby: "#FB7185",
  sky: "#38BDF8",
};

/* Второй (комплементарный) цвет — даёт каждой игре собственный характер,
   но держит общий «дорогой» тон: акцент + холодный или тёплый контраст. */
const ACCENT_ALT: Record<AccentKey, string> = {
  jade: "#38BDF8",
  gold: "#FB7185",
  orchid: "#38BDF8",
  ruby: "#EECB7A",
  sky: "#8B7CF6",
};

interface ArtProps {
  kind: GameArtKind;
  accent: AccentKey;
  seed?: number;
  className?: string;
}

/** Уникальные векторные иллюстрации для каждой игры — без внешних ассетов. */
export function GameArt({ kind, accent, seed = 1, className }: ArtProps) {
  const c = ACCENT_HEX[accent];
  const alt = ACCENT_ALT[accent];
  const id = `ga-${kind}-${accent}-${seed}`;
  return (
    <svg
      viewBox="0 0 400 240"
      className={className}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${id}-bg`} cx="50%" cy="14%" r="92%">
          <stop offset="0%" stopColor={c} stopOpacity="0.4" />
          <stop offset="48%" stopColor={c} stopOpacity="0.09" />
          <stop offset="100%" stopColor="#05070c" stopOpacity="0.97" />
        </radialGradient>
        <radialGradient id={`${id}-alt`} cx="88%" cy="86%" r="70%">
          <stop offset="0%" stopColor={alt} stopOpacity="0.3" />
          <stop offset="100%" stopColor={alt} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-spot`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={c} stopOpacity="0.5" />
          <stop offset="70%" stopColor={c} stopOpacity="0.06" />
          <stop offset="100%" stopColor={c} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-line`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={c} stopOpacity="0.95" />
          <stop offset="100%" stopColor={c} stopOpacity="0.15" />
        </linearGradient>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FBEBBE" />
          <stop offset="100%" stopColor="#B98A32" />
        </linearGradient>
        <filter id={`${id}-glow`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <pattern
          id={`${id}-grid`}
          width="24"
          height="24"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M24 0H0V24"
            fill="none"
            stroke={c}
            strokeOpacity="0.07"
            strokeWidth="1"
          />
        </pattern>
      </defs>
      <rect width="400" height="240" fill={`url(#${id}-bg)`} />
      <rect width="400" height="240" fill={`url(#${id}-alt)`} />
      <rect width="400" height="240" fill={`url(#${id}-grid)`} />
      {/* «витринная» подсветка сцены */}
      <ellipse cx="200" cy="252" rx="190" ry="64" fill={`url(#${id}-spot)`} opacity="0.5" />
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
          <g fill={c} fillOpacity="0.55">
            {[0, 1, 2, 3, 4].map((row) =>
              Array.from({ length: row + 3 }).map((_, i) => (
                <circle
                  key={`${row}-${i}`}
                  cx={200 + (i - (row + 2) / 2) * 26}
                  cy={62 + row * 24}
                  r="3.2"
                />
              )),
            )}
          </g>
          <g>
            {["10×", "3×", "1.5×", "0.5×", "1.5×", "3×", "10×"].map((m, i) => (
              <g key={i}>
                <rect
                  x={22 + i * 51}
                  y={190}
                  width="46"
                  height="30"
                  rx="8"
                  fill={
                    i === 3
                      ? "rgba(244,63,94,0.28)"
                      : i === 0 || i === 6
                        ? "rgba(242,206,116,0.22)"
                        : "rgba(255,255,255,0.06)"
                  }
                  stroke={
                    i === 3 ? "rgba(244,63,94,0.45)" : "rgba(255,255,255,0.12)"
                  }
                />
                <text
                  x={45 + i * 51}
                  y={210}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  fill="#fff"
                  opacity="0.85"
                >
                  {m}
                </text>
              </g>
            ))}
          </g>
          <circle
            cx={200 + (s % 3) * 12 - 12}
            cy="132"
            r="9"
            fill={c}
            filter={`url(#${id}-glow)`}
          />
          <circle
            cx={200 + (s % 3) * 12 - 12}
            cy="132"
            r="4"
            fill="#fff"
            opacity="0.9"
          />
          <path
            d={`M${200 - 8} 40 L${200 + (s % 3) * 12 - 18} 118`}
            stroke={c}
            strokeOpacity="0.35"
            strokeDasharray="4 6"
            strokeWidth="2"
          />
        </g>
      );

    case "rocket":
      return (
        <g>
          {Array.from({ length: 22 }).map((_, i) => (
            <circle
              key={i}
              cx={((i * 97) % 380) + 10}
              cy={((i * 53) % 150) + 18}
              r={(i % 3) + 0.8}
              fill="#fff"
              opacity={0.12 + (i % 4) * 0.1}
            />
          ))}
          <path
            d="M40 200 C110 190 130 150 180 140 C230 130 260 86 330 44"
            fill="none"
            stroke={`url(#${id}-line)`}
            strokeWidth="3"
            strokeDasharray="7 6"
          />
          <path
            d="M40 200 C110 190 130 150 180 140 C230 130 260 86 330 44 L330 200 L40 200 Z"
            fill={c}
            opacity="0.08"
          />
          <g transform="translate(292 60) rotate(24) scale(1.15)">
            <path
              d="M0 -34 C12 -22 16 -6 16 10 L-16 10 C-16 -6 -12 -22 0 -34 Z"
              fill="#E9F6F1"
            />
            <path
              d="M0 -34 C6 -26 10 -16 11 -6 L-11 -6 C-10 -16 -6 -26 0 -34 Z"
              fill={c}
            />
            <circle
              cx="0"
              cy="-2"
              r="6"
              fill="#0B1411"
              stroke={c}
              strokeWidth="2"
            />
            <path d="M-16 2 L-27 18 L-16 14 Z" fill={c} opacity="0.9" />
            <path d="M16 2 L27 18 L16 14 Z" fill={c} opacity="0.9" />
            <path
              d="M-9 14 Q0 46 9 14 Z"
              fill="#F2CE74"
              filter={`url(#${id}-glow)`}
            />
            <path d="M-4 14 Q0 32 4 14 Z" fill="#fff" opacity="0.85" />
          </g>
          <text
            x="36"
            y="74"
            fontSize="44"
            fontWeight="800"
            fill="#fff"
            opacity="0.9"
            fontFamily="Manrope,sans-serif"
          >
            4.28×
          </text>
          <text
            x="38"
            y="96"
            fontSize="12"
            fontWeight="600"
            fill="#fff"
            opacity="0.4"
          >
            МНОЖИТЕЛЬ РАСТЁТ
          </text>
        </g>
      );

    case "dice":
      return (
        <g>
          <g transform="translate(112 66) rotate(-12)">
            <rect width="76" height="76" rx="18" fill={`url(#${id}-gold)`} />
            <g fill="#2A1E08">
              <circle cx="19" cy="19" r="5.5" />
              <circle cx="57" cy="19" r="5.5" />
              <circle cx="38" cy="38" r="5.5" />
              <circle cx="19" cy="57" r="5.5" />
              <circle cx="57" cy="57" r="5.5" />
            </g>
          </g>
          <g transform="translate(214 92) rotate(14)">
            <rect
              width="76"
              height="76"
              rx="18"
              fill="#16211D"
              stroke={c}
              strokeWidth="2"
            />
            <g fill={c}>
              <circle cx="19" cy="19" r="5.5" />
              <circle cx="57" cy="57" r="5.5" />
            </g>
          </g>
          <g stroke={c} strokeOpacity="0.3" strokeWidth="1.5">
            <path d="M40 30 H360" strokeDasharray="3 7" />
            <path d="M40 210 H360" strokeDasharray="3 7" />
          </g>
          <g fill={c}>
            <circle cx="152" cy="30" r="4" />
            <circle cx="252" cy="210" r="4" />
          </g>
        </g>
      );

    case "mines":
      return (
        <g>
          {Array.from({ length: 25 }).map((_, i) => {
            const col = i % 5;
            const row = Math.floor(i / 5);
            const isGem = i === 7;
            const isBomb = i === 13;
            return (
              <g key={i}>
                <rect
                  x={104 + col * 40}
                  y={30 + row * 38}
                  width="34"
                  height="32"
                  rx="9"
                  fill={
                    isGem
                      ? "rgba(0,229,138,0.22)"
                      : isBomb
                        ? "rgba(244,63,94,0.2)"
                        : "rgba(255,255,255,0.05)"
                  }
                  stroke={
                    isGem
                      ? c
                      : isBomb
                        ? "rgba(244,63,94,0.6)"
                        : "rgba(255,255,255,0.1)"
                  }
                  strokeWidth={isGem || isBomb ? 1.8 : 1}
                />
                {isGem && (
                  <path
                    d={`M${104 + col * 40 + 17} ${30 + row * 38 + 7} L${104 + col * 40 + 27} ${30 + row * 38 + 16} L${104 + col * 40 + 17} ${30 + row * 38 + 26} L${104 + col * 40 + 7} ${30 + row * 38 + 16} Z`}
                    fill={c}
                  />
                )}
                {isBomb && (
                  <g>
                    <circle
                      cx={104 + col * 40 + 17}
                      cy={30 + row * 38 + 16}
                      r="7"
                      fill="#F43F5E"
                    />
                    <path
                      d={`M${104 + col * 40 + 17} ${30 + row * 38 + 9} v-5`}
                      stroke="#F43F5E"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  </g>
                )}
              </g>
            );
          })}
          <text
            x="330"
            y="70"
            textAnchor="middle"
            fontSize="26"
            fontWeight="800"
            fill="#fff"
            opacity="0.9"
          >
            1.85×
          </text>
          <text
            x="330"
            y="90"
            textAnchor="middle"
            fontSize="10"
            fill="#fff"
            opacity="0.4"
          >
            СЛЕД. ЯЧЕЙКА
          </text>
        </g>
      );

    case "limbo":
      return (
        <g>
          <g stroke="#fff" strokeOpacity="0.07">
            {[0, 1, 2, 3].map((i) => (
              <path key={i} d={`M40 ${60 + i * 40} H360`} />
            ))}
          </g>
          <path
            d={`M40 190 C90 186 110 150 150 132 C190 114 210 90 250 74 C280 62 310 58 340 56`}
            fill="none"
            stroke={c}
            strokeWidth="3.5"
            filter={`url(#${id}-glow)`}
          />
          <path
            d={`M40 190 C90 186 110 150 150 132 C190 114 210 90 250 74 C280 62 310 58 340 56 L340 200 L40 200 Z`}
            fill={c}
            opacity="0.12"
          />
          <circle cx="340" cy="56" r="7" fill={c} />
          <circle cx="340" cy="56" r="14" fill={c} opacity="0.18" />
          <text
            x="42"
            y="52"
            fontSize="34"
            fontWeight="800"
            fill="#fff"
            fontFamily="Manrope,sans-serif"
          >
            18.46×
          </text>
          <text
            x="44"
            y="72"
            fontSize="10"
            fill="#fff"
            opacity="0.4"
            letterSpacing="2"
          >
            РЕЗУЛЬТАТ РАУНДА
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
            return (
              <g key={n}>
                <rect
                  x={54 + col * 38}
                  y={38 + row * 44}
                  width="32"
                  height="34"
                  rx="9"
                  fill={
                    isDrawn && isPicked
                      ? c
                      : isPicked
                        ? "rgba(255,255,255,0.12)"
                        : isDrawn
                          ? "rgba(255,255,255,0.16)"
                          : "rgba(255,255,255,0.04)"
                  }
                  stroke={isDrawn ? c : "rgba(255,255,255,0.1)"}
                  strokeWidth={isDrawn ? 1.6 : 1}
                />
                <text
                  x={70 + col * 38}
                  y={60 + row * 44}
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="700"
                  fill={isDrawn && isPicked ? "#04120C" : "#fff"}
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
      const segments = 12;
      const colors = [c, "rgba(255,255,255,0.08)"];
      return (
        <g>
          <g transform="translate(200 120)">
            <circle
              r="94"
              fill="#0B1210"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="2"
            />
            {Array.from({ length: segments }).map((_, i) => {
              const a0 = (i / segments) * Math.PI * 2 - Math.PI / 2;
              const a1 = ((i + 1) / segments) * Math.PI * 2 - Math.PI / 2;
              const r = 88;
              const x0 = Math.cos(a0) * r;
              const y0 = Math.sin(a0) * r;
              const x1 = Math.cos(a1) * r;
              const y1 = Math.sin(a1) * r;
              const fill = i % 4 === 0 ? "#F2CE74" : colors[i % 2];
              return (
                <path
                  key={i}
                  d={`M0 0 L${x0} ${y0} A${r} ${r} 0 0 1 ${x1} ${y1} Z`}
                  fill={fill}
                  opacity={i % 4 === 0 ? 0.9 : 1}
                  stroke="#060908"
                  strokeWidth="1.5"
                />
              );
            })}
            <circle r="26" fill="#0B1210" stroke={c} strokeWidth="2" />
            <circle r="8" fill={c} />
            <g transform="rotate(18)">
              <path d="M-11 -100 L0 -84 L11 -100 Z" fill="#fff" />
            </g>
          </g>
        </g>
      );
    }

    case "slots": {
      const symbols = ["7", "★", "◆"];
      return (
        <g>
          <rect
            x="78"
            y="46"
            width="244"
            height="150"
            rx="22"
            fill="#0A100E"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth="2"
          />
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect
                x={94 + i * 78}
                y="62"
                width="62"
                height="118"
                rx="14"
                fill="rgba(255,255,255,0.04)"
                stroke="rgba(255,255,255,0.08)"
              />
              <text
                x={125 + i * 78}
                y="136"
                textAnchor="middle"
                fontSize="46"
                fontWeight="800"
                fill={i === 1 ? "#F2CE74" : c}
                filter={`url(#${id}-glow)`}
                fontFamily="Manrope,sans-serif"
              >
                {symbols[i]}
              </text>
              <path
                d={`M${103 + i * 78} 152 H${147 + i * 78}`}
                stroke={c}
                strokeOpacity="0.35"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>
          ))}
          <g>
            {["◆", "★", "7", "★", "◆"].map((sym, i) => (
              <text
                key={i}
                x={112 + i * 44}
                y="196"
                textAnchor="middle"
                fontSize="16"
                fill="#fff"
                opacity={i === 2 ? 0.75 : 0.25}
                fontWeight="700"
              >
                {sym}
              </text>
            ))}
          </g>
        </g>
      );
    }

    case "baccarat":
    case "blackjack": {
      const isBj = kind === "blackjack";
      return (
        <g>
          <g transform="translate(96 54) rotate(-9)">
            <rect
              width="78"
              height="112"
              rx="11"
              className="card-face"
              fill="#F3F8F6"
            />
            <text
              x="14"
              y="30"
              fontSize="20"
              fontWeight="800"
              style={{ fill: "#16211D" }}
            >
              A
            </text>
            <text
              x="24"
              y="52"
              fontSize="24"
              style={{ fill: isBj ? "#0f766e" : "#b91c1c" }}
            >
              ♠
            </text>
          </g>
          <g transform="translate(168 62) rotate(5)">
            <rect
              width="78"
              height="112"
              rx="11"
              className="card-face"
              fill="#F3F8F6"
            />
            <text
              x="14"
              y="30"
              fontSize="20"
              fontWeight="800"
              style={{ fill: "#16211D" }}
            >
              K
            </text>
            <text x="24" y="52" fontSize="24" style={{ fill: "#b91c1c" }}>
              ♥
            </text>
          </g>
          <g transform="translate(246 58) rotate(-4)">
            <rect width="78" height="112" rx="11" className="card-back" />
            <rect
              x="8"
              y="8"
              width="62"
              height="96"
              rx="7"
              fill="none"
              stroke="rgba(0,229,138,0.4)"
            />
            <text
              x="39"
              y="66"
              textAnchor="middle"
              fontSize="24"
              fontWeight="800"
              fill="#00E58A"
              opacity="0.7"
            >
              L
            </text>
          </g>
          <text
            x={isBj ? 84 : 84}
            y="206"
            fontSize="13"
            fontWeight="700"
            fill="#fff"
            opacity="0.5"
            letterSpacing="1.5"
          >
            {isBj ? "21 · BLACKJACK" : "ИГРОК · БАНКИР"}
          </text>
          <g transform="translate(300 170)">
            <circle r="26" fill={c} opacity="0.16" />
            <circle r="26" fill="none" stroke={c} strokeWidth="1.5" />
            <text
              y="7"
              textAnchor="middle"
              fontSize="18"
              fontWeight="800"
              fill={c}
            >
              {isBj ? "21" : "9"}
            </text>
          </g>
        </g>
      );
    }

    default:
      return null;
  }
}

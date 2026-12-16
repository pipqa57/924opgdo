import type { GameArtKind, AccentKey } from "@/types";

const ACCENT_HEX: Record<AccentKey, string> = {
  jade: "#10D981",
  gold: "#FFA200",
  orchid: "#9F88FF",
  ruby: "#EF4444",
  sky: "#38C0FF",
};

interface ArtProps {
  kind: GameArtKind;
  accent: AccentKey;
  seed?: number;
  className?: string;
}

/** Яркая игровая графика сцены: объёмный градиент, радиальная подсветка акцента и чёткие игровые объекты. */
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
        <radialGradient id={`${id}-glow`} cx="50%" cy="46%" r="65%">
          <stop offset="0%" stopColor={c} stopOpacity="0.3" />
          <stop offset="55%" stopColor="#1E2334" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#131622" stopOpacity="1" />
        </radialGradient>
        <pattern
          id={`${id}-dots`}
          width="24"
          height="24"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="12" cy="12" r="1" fill="rgba(255,255,255,0.08)" />
        </pattern>
      </defs>
      <rect width="400" height="240" fill="#131622" />
      <rect width="400" height="240" fill={`url(#${id}-glow)`} />
      <rect width="400" height="240" fill={`url(#${id}-dots)`} />
      <Body kind={kind} c={c} seed={seed} />
    </svg>
  );
}

function Body({
  kind,
  c,
  seed,
}: {
  kind: GameArtKind;
  c: string;
  seed: number;
}) {
  const s = seed;
  switch (kind) {
    case "plinko":
      return (
        <g>
          <polygon
            points="200,30 338,178 62,178"
            fill={c}
            fillOpacity="0.06"
            stroke={c}
            strokeOpacity="0.25"
            strokeWidth="1.2"
          />
          {[0, 1, 2, 3, 4, 5].map((row) =>
            Array.from({ length: row + 3 }).map((_, i) => (
              <circle
                key={`${row}-${i}`}
                cx={200 + (i - (row + 2) / 2) * 26}
                cy={48 + row * 21}
                r="2.8"
                fill="#F4F7FF"
                fillOpacity={0.8}
              />
            )),
          )}
          {["26×", "4×", "1.5×", "0.4×", "1.5×", "4×", "26×"].map((m, i) => (
            <g key={i}>
              <rect
                x={24 + i * 50.5}
                y={186}
                width="46"
                height="26"
                rx="6"
                fill={i === 0 || i === 6 ? c : "#141B2E"}
                stroke={i === 0 || i === 6 ? "#FFFFFF" : "rgba(186,206,255,0.22)"}
                strokeOpacity={i === 0 || i === 6 ? 0.5 : 1}
              />
              <text
                x={47 + i * 50.5}
                y={203}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="800"
                fontFamily="JetBrains Mono,monospace"
                fill={i === 0 || i === 6 ? "#04170E" : "#F4F7FF"}
              >
                {m}
              </text>
            </g>
          ))}
          <path
            d={`M200 28 Q206 72 ${198 + (s % 3) * 14 - 14} 120`}
            fill="none"
            stroke={c}
            strokeDasharray="4 4"
            strokeWidth="2"
          />
          <circle
            cx={198 + (s % 3) * 14 - 14}
            cy="120"
            r="13"
            fill={c}
            fillOpacity="0.25"
          />
          <circle
            cx={198 + (s % 3) * 14 - 14}
            cy="120"
            r="8.5"
            fill={c}
            stroke="#FFFFFF"
            strokeWidth="1.5"
          />
        </g>
      );

    case "rocket":
      return (
        <g>
          <path
            d="M32 204 Q145 182 220 132 T326 44 L326 204 Z"
            fill={c}
            opacity="0.18"
          />
          <path
            d="M32 204 Q145 182 220 132 T326 44"
            fill="none"
            stroke={c}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <g transform="translate(324 46) rotate(42)">
            <path d="M-9 16 L0 50 L9 16 Z" fill="#FF8444" />
            <path d="M-5 16 L0 36 L5 16 Z" fill="#FFE28A" />
            <path
              d="M0 -30 C10 -12 12 6 11 16 L-11 16 C-12 6 -10 -12 0 -30 Z"
              fill="#F4F7FF"
            />
            <circle cx="0" cy="0" r="4.5" fill="#0B0F1C" stroke={c} strokeWidth="1.5" />
          </g>
          <text
            x="36"
            y="84"
            fontSize="44"
            fontWeight="800"
            fill="#FFFFFF"
            fontFamily="Tektur,JetBrains Mono,monospace"
          >
            4.82×
          </text>
          <rect x="38" y="96" width="124" height="22" rx="6" fill={c} fillOpacity="0.16" />
          <text
            x="48"
            y="111"
            fontSize="10"
            fontWeight="800"
            fontFamily="JetBrains Mono,monospace"
            fill={c}
            letterSpacing="1.6"
          >
            LIVE CRASH
          </text>
        </g>
      );

    case "dice":
      return (
        <g>
          <g transform="translate(106 60) rotate(-9)">
            <rect
              width="82"
              height="82"
              rx="16"
              fill="#F4F7FF"
              stroke="rgba(255,255,255,0.8)"
              strokeWidth="2"
            />
            <g fill="#090D18">
              <circle cx="23" cy="23" r="6" />
              <circle cx="59" cy="23" r="6" />
              <circle cx="41" cy="41" r="6" />
              <circle cx="23" cy="59" r="6" />
              <circle cx="59" cy="59" r="6" />
            </g>
          </g>
          <g transform="translate(210 92) rotate(10)">
            <rect
              width="82"
              height="82"
              rx="16"
              fill="#151C31"
              stroke={c}
              strokeWidth="2.5"
            />
            <g fill={c}>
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
            const isGem = i === 6 || i === 18 || i === 3;
            const isBomb = i === 12;
            return (
              <g key={i}>
                <rect
                  x={78 + col * 38}
                  y={30 + row * 36}
                  width="32"
                  height="30"
                  rx="7"
                  fill={isGem ? c : isBomb ? "#FF5C75" : "#161E34"}
                  fillOpacity={isGem || isBomb ? 0.24 : 1}
                  stroke={
                    isGem
                      ? c
                      : isBomb
                        ? "#FF5C75"
                        : "rgba(186,206,255,0.2)"
                  }
                  strokeWidth={isGem || isBomb ? 1.6 : 1}
                />
                {isGem && (
                  <polygon
                    points={`${78 + col * 38 + 16},${30 + row * 36 + 6} ${78 + col * 38 + 25},${30 + row * 36 + 15} ${78 + col * 38 + 16},${30 + row * 36 + 24} ${78 + col * 38 + 7},${30 + row * 36 + 15}`}
                    fill={c}
                  />
                )}
                {isBomb && (
                  <circle
                    cx={78 + col * 38 + 16}
                    cy={30 + row * 36 + 15}
                    r="6"
                    fill="#FF5C75"
                  />
                )}
              </g>
            );
          })}
          <text
            x="332"
            y="112"
            textAnchor="middle"
            fontSize="26"
            fontWeight="800"
            fontFamily="Tektur,JetBrains Mono,monospace"
            fill="#FFFFFF"
          >
            3.42×
          </text>
          <text
            x="332"
            y="133"
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fontFamily="JetBrains Mono,monospace"
            letterSpacing="1.6"
            fill={c}
          >
            5×5 MINES
          </text>
        </g>
      );

    case "limbo":
      return (
        <g>
          <g transform="translate(282 120)">
            <circle r="76" fill={c} fillOpacity="0.06" stroke="rgba(186,206,255,0.22)" strokeWidth="1.2" />
            <circle r="54" fill="none" stroke={c} strokeWidth="2.5" strokeDasharray="7 5" />
            <line x1="-84" y1="0" x2="84" y2="0" stroke="rgba(186,206,255,0.3)" />
            <line x1="0" y1="-84" x2="0" y2="84" stroke="rgba(186,206,255,0.2)" />
            <rect x="-8" y="-8" width="16" height="16" rx="3" transform="rotate(45)" fill={c} />
          </g>
          <text
            x="34"
            y="108"
            fontSize="46"
            fontWeight="800"
            fill="#FFFFFF"
            fontFamily="Tektur,JetBrains Mono,monospace"
          >
            24.5×
          </text>
          <text
            x="36"
            y="132"
            fontSize="10.5"
            fontWeight="700"
            fontFamily="JetBrains Mono,monospace"
            fill={c}
            letterSpacing="2"
          >
            HYPER TARGET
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
            const x = 52 + col * 38;
            const y = 48 + row * 48;
            return (
              <g key={n}>
                <rect
                  x={x - 15}
                  y={y - 15}
                  width="30"
                  height="30"
                  rx="7"
                  fill={
                    isDrawn && isPicked
                      ? c
                      : isPicked
                        ? "rgba(186,206,255,0.16)"
                        : "#141B2E"
                  }
                  stroke={
                    isDrawn
                      ? "#FFFFFF"
                      : isPicked
                        ? c
                        : "rgba(186,206,255,0.18)"
                  }
                  strokeWidth={isDrawn && isPicked ? 1.5 : 1}
                />
                <text
                  x={x}
                  y={y + 4}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="800"
                  fontFamily="JetBrains Mono,monospace"
                  fill={isDrawn && isPicked ? "#04170E" : "#F4F7FF"}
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
        <g transform="translate(200 122)">
          <circle r="92" fill="#13192B" stroke={c} strokeOpacity="0.45" strokeWidth="2.5" />
          {Array.from({ length: segments }).map((_, i) => {
            const a0 = (i / segments) * Math.PI * 2 - Math.PI / 2;
            const a1 = ((i + 1) / segments) * Math.PI * 2 - Math.PI / 2;
            const r = 82;
            const x0 = Math.cos(a0) * r;
            const y0 = Math.sin(a0) * r;
            const x1 = Math.cos(a1) * r;
            const y1 = Math.sin(a1) * r;
            const fill =
              i === 0 || i === 8
                ? c
                : i % 4 === 0
                  ? "#FF6B2B"
                  : i % 2 === 0
                    ? "#1E2845"
                    : "#111728";
            return (
              <path
                key={i}
                d={`M0 0 L${x0} ${y0} A${r} ${r} 0 0 1 ${x1} ${y1} Z`}
                fill={fill}
                stroke="rgba(255,255,255,0.16)"
                strokeWidth="1"
              />
            );
          })}
          <circle r="22" fill="#090D18" stroke="#FFFFFF" strokeWidth="2.2" />
          <polygon points="-8,-100 0,-78 8,-100" fill={c} />
        </g>
      );
    }

    case "hilo":
      return (
        <g>
          <g transform="translate(86 48) rotate(-8)">
            <rect width="78" height="112" rx="10" fill="#F4F7FF" />
            <text x="14" y="30" fontSize="22" fontWeight="800" fill="#090D18">
              7
            </text>
            <text x="39" y="72" textAnchor="middle" fontSize="34" fill="#090D18">
              ♠
            </text>
          </g>
          <polygon points="200,72 216,94 184,94" fill={c} />
          <polygon points="200,152 216,130 184,130" fill="#FF5C75" />
          <g transform="translate(236 52) rotate(7)">
            <rect width="78" height="112" rx="10" fill="#161E34" stroke={c} strokeWidth="2.5" />
            <text x="14" y="30" fontSize="22" fontWeight="800" fill="#FFFFFF">
              K
            </text>
            <text x="39" y="72" textAnchor="middle" fontSize="34" fill={c}>
              ♦
            </text>
          </g>
          <text
            x="200"
            y="206"
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="800"
            fontFamily="JetBrains Mono,monospace"
            fill="#F4F7FF"
            opacity="0.82"
            letterSpacing="2"
          >
            HIGH · LOW · 3.45×
          </text>
        </g>
      );

    case "tower":
      return (
        <g>
          {[0, 1, 2, 3, 4].map((floor) => {
            const y = 174 - floor * 32;
            return (
              <g key={floor}>
                {[0, 1, 2].map((col) => {
                  const x = 112 + col * 62;
                  const active = floor < 3 && col === (floor === 0 ? 1 : floor === 1 ? 2 : 0);
                  const current = floor === 3;
                  return (
                    <rect
                      key={col}
                      x={x}
                      y={y}
                      width="52"
                      height="24"
                      rx="6"
                      fill={active ? c : current ? "rgba(255,255,255,0.16)" : "#151D32"}
                      fillOpacity={active ? 0.3 : 1}
                      stroke={active ? c : current ? "#FFFFFF" : "rgba(186,206,255,0.2)"}
                      strokeWidth={active || current ? 1.5 : 1}
                    />
                  );
                })}
              </g>
            );
          })}
          <text
            x="200"
            y="34"
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="800"
            fontFamily="JetBrains Mono,monospace"
            fill={c}
            letterSpacing="2"
          >
            TOWER · 8 FLOORS
          </text>
        </g>
      );

    case "coinflip":
      return (
        <g>
          <circle cx="200" cy="112" r="68" fill={c} fillOpacity="0.14" />
          <circle cx="200" cy="112" r="58" fill="#151D32" stroke={c} strokeWidth="3.5" />
          <circle cx="200" cy="112" r="46" fill="none" stroke="rgba(255,255,255,0.28)" strokeDasharray="5 5" />
          <path d="M184 86 H195 V126 H220 V137 H184 Z" fill="#FFFFFF" />
          <text
            x="200"
            y="206"
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="800"
            fontFamily="JetBrains Mono,monospace"
            fill={c}
            letterSpacing="2"
          >
            HEADS · TAILS · 1.96×
          </text>
        </g>
      );

    case "vault":
      return (
        <g>
          <rect x="64" y="46" width="272" height="128" rx="14" fill="#13192B" stroke="rgba(186,206,255,0.28)" strokeWidth="1.5" />
          {[0, 1, 2].map((i) => {
            const cx = 118 + i * 82;
            const win = i === 1;
            return (
              <g key={i}>
                <rect
                  x={cx - 32}
                  y="64"
                  width="64"
                  height="92"
                  rx="9"
                  fill={win ? "rgba(56,192,255,0.2)" : "#19223A"}
                  stroke={win ? c : "rgba(186,206,255,0.2)"}
                  strokeWidth={win ? 2 : 1}
                />
                <polygon
                  points={`${cx},88 ${cx + 15},110 ${cx},132 ${cx - 15},110`}
                  fill={win ? c : "rgba(255,255,255,0.45)"}
                />
              </g>
            );
          })}
          <text
            x="200"
            y="206"
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="800"
            fontFamily="JetBrains Mono,monospace"
            fill={c}
            letterSpacing="2"
          >
            VAULT · UP TO 50×
          </text>
        </g>
      );

    case "roulette": {
      const pockets = 18;
      return (
        <g transform="translate(200 120)">
          <circle r="92" fill="#141A2C" stroke={c} strokeOpacity="0.55" strokeWidth="2.5" />
          {Array.from({ length: pockets }).map((_, i) => {
            const a0 = (i / pockets) * Math.PI * 2 - Math.PI / 2;
            const a1 = ((i + 1) / pockets) * Math.PI * 2 - Math.PI / 2;
            const r = 82;
            const x0 = Math.cos(a0) * r;
            const y0 = Math.sin(a0) * r;
            const x1 = Math.cos(a1) * r;
            const y1 = Math.sin(a1) * r;
            const fill = i === 0 ? "#10E88A" : i % 2 === 0 ? "#161E34" : "#E52E4D";
            return (
              <path
                key={i}
                d={`M0 0 L${x0} ${y0} A${r} ${r} 0 0 1 ${x1} ${y1} Z`}
                fill={fill}
                stroke="rgba(255,255,255,0.2)"
                strokeWidth="1"
              />
            );
          })}
          <circle r="38" fill="#090D18" stroke="#FFFFFF" strokeWidth="2" />
          <line x1="-18" y1="0" x2="18" y2="0" stroke="#F5C451" strokeWidth="2.5" />
          <line x1="0" y1="-18" x2="0" y2="18" stroke="#F5C451" strokeWidth="2.5" />
          <circle cx="48" cy="-36" r="6" fill="#FFFFFF" />
        </g>
      );
    }

    case "slots": {
      const symbols = ["7", "★", "♦"];
      return (
        <g>
          <rect
            x="72"
            y="40"
            width="256"
            height="156"
            rx="16"
            fill="#141B2E"
            stroke={c}
            strokeOpacity="0.45"
            strokeWidth="2"
          />
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect
                x={88 + i * 76}
                y="56"
                width="64"
                height="124"
                rx="10"
                fill="#090D18"
                stroke="rgba(186,206,255,0.22)"
              />
              <text
                x={120 + i * 76}
                y="134"
                textAnchor="middle"
                fontSize="44"
                fontWeight="800"
                fill={i === 1 ? "#FF6B2B" : c}
                fontFamily="Tektur,JetBrains Mono,monospace"
              >
                {symbols[i]}
              </text>
            </g>
          ))}
          <line
            x1="80"
            y1="118"
            x2="320"
            y2="118"
            stroke={c}
            strokeOpacity="0.65"
            strokeWidth="2"
            strokeDasharray="5 5"
          />
        </g>
      );
    }

    case "doghouse": {
      return (
        <g>
          {/* Голубое небо и зелёный газон */}
          <rect x="0" y="0" width="400" height="175" fill="#5CC4F5" fillOpacity="0.22" />
          <path d="M0 175 Q200 162 400 175 L400 240 L0 240 Z" fill="#2A7A1D" fillOpacity="0.65" />
          {/* Деревянная будка 5x3 */}
          <polygon points="78,52 200,16 322,52" fill="#8C421C" stroke="#F59E0B" strokeWidth="2.5" />
          <rect x="86" y="52" width="228" height="134" rx="12" fill="#5C2810" stroke="#D97706" strokeWidth="2.5" />
          {/* Косточка THE DOG HOUSE */}
          <rect x="128" y="34" width="144" height="24" rx="12" fill="#E6A570" stroke="#7C2D12" strokeWidth="1.8" />
          <text
            x="200"
            y="50"
            textAnchor="middle"
            fontSize="11.5"
            fontWeight="900"
            fill="#FDE047"
            stroke="#5C2810"
            strokeWidth="0.6"
            fontFamily="Tektur,sans-serif"
          >
            THE DOG HOUSE
          </text>
          {/* 3 клетки: Rottweiler / 3X Wild / Ruby Paw */}
          <rect x="100" y="68" width="58" height="104" rx="8" fill="#1D6FD8" stroke="#93C5FD" strokeWidth="1.5" />
          <circle cx="129" cy="112" r="20" fill="#271E1D" />
          <ellipse cx="129" cy="122" rx="14" ry="10" fill="#D97706" />
          <circle cx="122" cy="108" r="3" fill="#FFF" />
          <circle cx="136" cy="108" r="3" fill="#FFF" />
          <rect x="169" y="64" width="62" height="112" rx="10" fill="#F59E0B" stroke="#FEF08A" strokeWidth="2" />
          <text
            x="200"
            y="124"
            textAnchor="middle"
            fontSize="26"
            fontWeight="900"
            fill="#451A03"
            fontFamily="Tektur,sans-serif"
          >
            3X
          </text>
          <text
            x="200"
            y="156"
            textAnchor="middle"
            fontSize="10"
            fontWeight="900"
            fill="#FEF08A"
            fontFamily="JetBrains Mono,monospace"
          >
            WILD
          </text>
          <rect x="242" y="68" width="58" height="104" rx="8" fill="#881337" stroke="#FDA4AF" strokeWidth="1.5" />
          <circle cx="271" cy="116" r="18" fill="#F59E0B" />
          <circle cx="271" cy="120" r="10" fill="#E11D48" />
          <text
            x="271"
            y="158"
            textAnchor="middle"
            fontSize="9.5"
            fontWeight="900"
            fill="#FDE047"
            fontFamily="JetBrains Mono,monospace"
          >
            BONUS
          </text>
        </g>
      );
    }

    case "baccarat":
    case "blackjack": {
      const isBj = kind === "blackjack";
      return (
        <g>
          <g transform="translate(102 44) rotate(-9)">
            <rect width="80" height="116" rx="10" fill="#F4F7FF" />
            <text x="14" y="30" fontSize="22" fontWeight="800" fill="#090D18">
              A
            </text>
            <text x="40" y="74" textAnchor="middle" fontSize="34" fill="#090D18">
              ♠
            </text>
          </g>
          <g transform="translate(172 52) rotate(4)">
            <rect width="80" height="116" rx="10" fill="#F4F7FF" stroke="rgba(9,13,24,0.18)" />
            <text x="14" y="30" fontSize="22" fontWeight="800" fill="#E52E4D">
              {isBj ? "K" : "9"}
            </text>
            <text x="40" y="74" textAnchor="middle" fontSize="34" fill="#E52E4D">
              ♦
            </text>
          </g>
          <g transform="translate(246 54) rotate(-2)">
            <rect width="76" height="112" rx="10" fill="#161E34" stroke={c} strokeWidth="2" />
            <text x="38" y="68" textAnchor="middle" fontSize="24" fontWeight="800" fill={c}>
              L
            </text>
          </g>
          <text
            x="200"
            y="206"
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="800"
            fontFamily="JetBrains Mono,monospace"
            fill={c}
            letterSpacing="2"
          >
            {isBj ? "BLACKJACK · 3 TO 2" : "PLAYER · BANKER"}
          </text>
        </g>
      );
    }

    default:
      return null;
  }
}

import { useId } from "react";
import type { DogCell } from "./dogHouseMath";

/**
 * Детализированная векторная графика символов «The Dog House»:
 * 4 собаки в цветных деревянных рамках, ошейник, косточка,
 * объёмные 3D-буквы A/K/Q/J/10, золотая будка WILD (2X/3X) и рубиновая лапка BONUS.
 */
export function DogSymbolArt({
  cell,
  highlighted = false,
  sticky = false,
  className = "h-full w-full",
}: {
  cell: DogCell;
  highlighted?: boolean;
  sticky?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const id = cell.id;

  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      aria-hidden="true"
      style={{
        filter: highlighted
          ? "drop-shadow(0 0 10px rgba(255, 214, 70, 0.9))"
          : "drop-shadow(0 3px 5px rgba(0, 0, 0, 0.55))",
      }}
    >
      <defs>
        <linearGradient id={`gold-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFF7C2" />
          <stop offset="45%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id={`wood-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#854D0E" />
          <stop offset="100%" stopColor="#422006" />
        </linearGradient>
        <linearGradient id={`ruby-${uid}`} x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#FDA4AF" />
          <stop offset="45%" stopColor="#E11D48" />
          <stop offset="100%" stopColor="#881337" />
        </linearGradient>
      </defs>

      {/* 1. РОТВЕЙЛЕР (синяя рамка) */}
      {id === "rottweiler" && (
        <g>
          <rect x="6" y="6" width="88" height="88" rx="10" fill="#1D4ED8" stroke="#60A5FA" strokeWidth="3.5" />
          <rect x="11" y="11" width="78" height="78" rx="6" fill="#0F295C" />
          {/* уши */}
          <path d="M16 32 C12 20 22 14 34 22 L28 42 Z" fill="#18181B" stroke="#09090B" strokeWidth="1.8" />
          <path d="M84 32 C88 20 78 14 66 22 L72 42 Z" fill="#18181B" stroke="#09090B" strokeWidth="1.8" />
          {/* шея и грудь */}
          <path d="M22 89 C22 68 78 68 78 89 Z" fill="#18181B" />
          <path d="M32 89 C32 76 68 76 68 89 Z" fill="#D97706" />
          {/* ошейник с шипами */}
          <path d="M26 74 Q50 83 74 74 L74 82 Q50 91 26 82 Z" fill="#991B1B" stroke="#FCA5A5" strokeWidth="1" />
          {[34, 44, 56, 66].map((cx) => (
            <circle key={cx} cx={cx} cy="81" r="2.2" fill="#E5E7EB" />
          ))}
          {/* голова */}
          <ellipse cx="50" cy="48" rx="28" ry="26" fill="#1E1B18" stroke="#09090B" strokeWidth="2" />
          {/* рыжие щёки и морда */}
          <ellipse cx="34" cy="54" rx="10" ry="9" fill="#D97706" />
          <ellipse cx="66" cy="54" rx="10" ry="9" fill="#D97706" />
          <ellipse cx="50" cy="56" rx="16" ry="13" fill="#B45309" />
          {/* рыжие брови */}
          <ellipse cx="38" cy="34" rx="5.5" ry="3" fill="#F59E0B" transform="rotate(-14 38 34)" />
          <ellipse cx="62" cy="34" rx="5.5" ry="3" fill="#F59E0B" transform="rotate(14 62 34)" />
          {/* глаза */}
          <circle cx="38" cy="42" r="6" fill="#FFFFFF" />
          <circle cx="62" cy="42" r="6" fill="#FFFFFF" />
          <circle cx="39" cy="42" r="3.4" fill="#451A03" />
          <circle cx="61" cy="42" r="3.4" fill="#451A03" />
          <circle cx="40" cy="40.5" r="1.3" fill="#FFFFFF" />
          <circle cx="62" cy="40.5" r="1.3" fill="#FFFFFF" />
          {/* нос и улыбка с языком */}
          <ellipse cx="50" cy="51" rx="8" ry="5.5" fill="#09090B" />
          <ellipse cx="48" cy="49.5" rx="2.5" ry="1.3" fill="#FFFFFF" opacity="0.4" />
          <path d="M36 59 Q50 70 64 59" fill="#3F1D0B" stroke="#09090B" strokeWidth="1.6" />
          <path d="M44 62 Q50 76 56 62 Z" fill="#FB7185" stroke="#BE123C" strokeWidth="1.2" />
        </g>
      )}

      {/* 2. ЙОРКШИР С РОЗОВЫМ БАНТОМ (розовая рамка) */}
      {id === "yorkie" && (
        <g>
          <rect x="6" y="6" width="88" height="88" rx="10" fill="#BE185D" stroke="#F472B6" strokeWidth="3.5" />
          <rect x="11" y="11" width="78" height="78" rx="6" fill="#500724" />
          {/* пышная грива и уши */}
          <path d="M20 89 C20 62 80 62 80 89 Z" fill="#D6B499" />
          <path d="M18 44 C15 24 30 22 36 36 Z" fill="#78350F" />
          <path d="M82 44 C85 24 70 22 64 36 Z" fill="#78350F" />
          {/* пышная светлая мордочка */}
          <ellipse cx="50" cy="52" rx="26" ry="24" fill="#E7C9AE" stroke="#9A6B47" strokeWidth="1.8" />
          <ellipse cx="50" cy="58" rx="20" ry="16" fill="#FDE8D7" />
          {/* розовый бант на макушке */}
          <path d="M50 22 L34 14 L38 28 Z" fill="#EC4899" stroke="#FBCFE8" strokeWidth="1.2" />
          <path d="M50 22 L66 14 L62 28 Z" fill="#EC4899" stroke="#FBCFE8" strokeWidth="1.2" />
          <circle cx="50" cy="22" r="4.5" fill="#F472B6" stroke="#FDF2F8" strokeWidth="1.2" />
          {/* блестящие глазки */}
          <circle cx="38" cy="46" r="5.5" fill="#18181B" />
          <circle cx="62" cy="46" r="5.5" fill="#18181B" />
          <circle cx="39.5" cy="44" r="2" fill="#FFFFFF" />
          <circle cx="63.5" cy="44" r="2" fill="#FFFFFF" />
          {/* носик и улыбка */}
          <ellipse cx="50" cy="55" rx="5.5" ry="4" fill="#18181B" />
          <path d="M43 62 Q50 67 57 62" fill="none" stroke="#78350F" strokeWidth="2" strokeLinecap="round" />
          <path d="M47 64 Q50 71 53 64 Z" fill="#FB7185" />
          {/* жемчужный ошейник */}
          <path d="M30 78 Q50 86 70 78" fill="none" stroke="#F472B6" strokeWidth="4" strokeLinecap="round" />
          <circle cx="50" cy="83" r="4" fill="#FDE047" stroke="#B45309" strokeWidth="1" />
        </g>
      )}

      {/* 3. МОПС (оливково-зелёная рамка) */}
      {id === "pug" && (
        <g>
          <rect x="6" y="6" width="88" height="88" rx="10" fill="#4D7C0F" stroke="#A3E635" strokeWidth="3.5" />
          <rect x="11" y="11" width="78" height="78" rx="6" fill="#233809" />
          {/* тело */}
          <path d="M24 89 C24 67 76 67 76 89 Z" fill="#E7C99C" />
          <path d="M30 75 Q50 83 70 75" fill="none" stroke="#DC2626" strokeWidth="5" strokeLinecap="round" />
          <circle cx="50" cy="81" r="4" fill="#FBBF24" />
          {/* голова и висячие тёмные уши */}
          <ellipse cx="50" cy="50" rx="26" ry="23" fill="#EBD2A9" stroke="#854D0E" strokeWidth="1.8" />
          <path d="M24 38 C17 44 19 60 27 56 Z" fill="#27272A" />
          <path d="M76 38 C83 44 81 60 73 56 Z" fill="#27272A" />
          {/* складка и тёмная маска */}
          <path d="M36 35 Q50 31 64 35" fill="none" stroke="#A16207" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="50" cy="57" rx="15" ry="12" fill="#27272A" />
          {/* большие глаза */}
          <circle cx="33" cy="46" r="6.5" fill="#FFFFFF" />
          <circle cx="67" cy="46" r="6.5" fill="#FFFFFF" />
          <circle cx="34" cy="46" r="4" fill="#18181B" />
          <circle cx="66" cy="46" r="4" fill="#18181B" />
          <circle cx="35.5" cy="44" r="1.5" fill="#FFFFFF" />
          <circle cx="67.5" cy="44" r="1.5" fill="#FFFFFF" />
          {/* нос и розовый язычок */}
          <ellipse cx="50" cy="53" rx="6" ry="4" fill="#09090B" />
          <path d="M45 62 Q50 74 55 62 Z" fill="#FB7185" stroke="#BE123C" strokeWidth="1" />
        </g>
      )}

      {/* 4. ТАКСА (бирюзовая рамка) */}
      {id === "dachshund" && (
        <g>
          <rect x="6" y="6" width="88" height="88" rx="10" fill="#0F766E" stroke="#2DD4BF" strokeWidth="3.5" />
          <rect x="11" y="11" width="78" height="78" rx="6" fill="#062E2B" />
          {/* тело и фиолетовый ошейник */}
          <path d="M28 89 C28 69 72 69 72 89 Z" fill="#B45309" />
          <path d="M33 74 Q50 82 67 74" fill="none" stroke="#9333EA" strokeWidth="5" strokeLinecap="round" />
          <circle cx="50" cy="80" r="3.5" fill="#FDE047" />
          {/* длинные уши */}
          <ellipse cx="24" cy="54" rx="9" ry="19" fill="#78350F" transform="rotate(10 24 54)" />
          <ellipse cx="76" cy="54" rx="9" ry="19" fill="#78350F" transform="rotate(-10 76 54)" />
          {/* морда */}
          <ellipse cx="50" cy="46" rx="22" ry="22" fill="#C26418" stroke="#78350F" strokeWidth="1.6" />
          <ellipse cx="50" cy="56" rx="15" ry="12" fill="#F59E0B" />
          {/* глаза */}
          <circle cx="40" cy="42" r="5.5" fill="#FFFFFF" />
          <circle cx="60" cy="42" r="5.5" fill="#FFFFFF" />
          <circle cx="41" cy="42" r="3.2" fill="#271406" />
          <circle cx="59" cy="42" r="3.2" fill="#271406" />
          <circle cx="42" cy="40.5" r="1.2" fill="#FFFFFF" />
          <circle cx="60" cy="40.5" r="1.2" fill="#FFFFFF" />
          {/* нос и улыбка */}
          <ellipse cx="50" cy="52" rx="6" ry="4.2" fill="#18181B" />
          <path d="M40 60 Q50 67 60 60" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}

      {/* 5. ЗЕЛЁНЫЙ ОШЕЙНИК */}
      {id === "collar" && (
        <g>
          <ellipse cx="50" cy="47" rx="34" ry="20" fill="none" stroke="#10B981" strokeWidth="13" />
          <ellipse cx="50" cy="47" rx="34" ry="20" fill="none" stroke="#6EE7B7" strokeWidth="3" strokeDasharray="3 5" />
          {/* пряжка */}
          <rect x="66" y="34" width="14" height="22" rx="4" fill="none" stroke="#CBD5E1" strokeWidth="3.5" />
          <line x1="72" y1="45" x2="82" y2="45" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
          {/* золотой медальон */}
          <circle cx="42" cy="70" r="11" fill={`url(#gold-${uid})`} stroke="#FEF08A" strokeWidth="2" />
          <path d="M38 70 H46 M42 66 V74" stroke="#92400E" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}

      {/* 6. КОСТОЧКА */}
      {id === "bone" && (
        <g transform="rotate(-22 50 50)">
          <circle cx="22" cy="42" r="10" fill="#FEF3C7" stroke="#D97706" strokeWidth="2.4" />
          <circle cx="22" cy="58" r="10" fill="#FEF3C7" stroke="#D97706" strokeWidth="2.4" />
          <circle cx="78" cy="42" r="10" fill="#FEF3C7" stroke="#D97706" strokeWidth="2.4" />
          <circle cx="78" cy="58" r="10" fill="#FEF3C7" stroke="#D97706" strokeWidth="2.4" />
          <rect x="22" y="42" width="56" height="16" fill="#FEF3C7" />
          <line x1="25" y1="42" x2="75" y2="42" stroke="#D97706" strokeWidth="2.4" />
          <line x1="25" y1="58" x2="75" y2="58" stroke="#D97706" strokeWidth="2.4" />
          <path d="M30 47 H70" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
        </g>
      )}

      {/* 7. КАРТОЧНЫЕ СИМВОЛЫ A / K / Q / J / 10 */}
      {id === "a" && (
        <g>
          <text
            x="50"
            y="73"
            textAnchor="middle"
            fontSize="66"
            fontWeight="900"
            fontFamily="Tektur, Onest, sans-serif"
            fill="#DC2626"
            stroke="#FED7AA"
            strokeWidth="3"
          >
            A
          </text>
        </g>
      )}
      {id === "k" && (
        <text
          x="50"
          y="73"
          textAnchor="middle"
          fontSize="66"
          fontWeight="900"
          fontFamily="Tektur, Onest, sans-serif"
          fill="#F59E0B"
          stroke="#FEF08A"
          strokeWidth="3"
        >
          K
        </text>
      )}
      {id === "q" && (
        <text
          x="50"
          y="72"
          textAnchor="middle"
          fontSize="64"
          fontWeight="900"
          fontFamily="Tektur, Onest, sans-serif"
          fill="#C026D3"
          stroke="#F5D0FE"
          strokeWidth="3"
        >
          Q
        </text>
      )}
      {id === "j" && (
        <text
          x="50"
          y="73"
          textAnchor="middle"
          fontSize="66"
          fontWeight="900"
          fontFamily="Tektur, Onest, sans-serif"
          fill="#0284C7"
          stroke="#BAE6FD"
          strokeWidth="3"
        >
          J
        </text>
      )}
      {id === "t" && (
        <text
          x="50"
          y="70"
          textAnchor="middle"
          fontSize="54"
          fontWeight="900"
          fontFamily="Tektur, Onest, sans-serif"
          fill="#16A34A"
          stroke="#BBF7D0"
          strokeWidth="3"
        >
          10
        </text>
      )}

      {/* 8. ЗОЛОТАЯ БУДКА WILD (2X / 3X) */}
      {id === "wild" && (
        <g>
          {/* свечение */}
          <rect x="10" y="24" width="80" height="66" rx="8" fill="#78350F" stroke={`url(#gold-${uid})`} strokeWidth="3.5" />
          {/* арка входа */}
          <path d="M26 88 V52 C26 36 74 36 74 52 V88 Z" fill="#450A0A" stroke={`url(#gold-${uid})`} strokeWidth="3" />
          {/* золотая крыша будки */}
          <polygon points="4,36 50,6 96,36 88,42 50,16 12,42" fill={`url(#gold-${uid})`} stroke="#FFFBEB" strokeWidth="2" />
          {/* надпись множителя 2X / 3X */}
          <text
            x="50"
            y="66"
            textAnchor="middle"
            fontSize="28"
            fontWeight="900"
            fontFamily="Tektur, sans-serif"
            fill={`url(#gold-${uid})`}
            stroke="#451A03"
            strokeWidth="2.2"
          >
            {cell.multiplier ?? 2}X
          </text>
          {/* плашка WILD */}
          <rect x="20" y="74" width="60" height="16" rx="4" fill="#FACC15" stroke="#78350F" strokeWidth="1.5" />
          <text
            x="50"
            y="86"
            textAnchor="middle"
            fontSize="11"
            fontWeight="900"
            letterSpacing="1.2"
            fill="#451A03"
          >
            {sticky ? "STICKY" : "WILD"}
          </text>
          {sticky && (
            <circle cx="84" cy="18" r="9" fill="#10B981" stroke="#ECFDF5" strokeWidth="2" />
          )}
          {sticky && (
            <path d="M80 18 L83 21 L88 15" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          )}
        </g>
      )}

      {/* 9. РУБИНОВАЯ ЛАПКА BONUS SCATTER */}
      {id === "bonus" && (
        <g>
          <circle cx="50" cy="46" r="36" fill={`url(#gold-${uid})`} stroke="#FFFBEB" strokeWidth="2.5" />
          <circle cx="50" cy="46" r="29" fill="#B45309" stroke="#FDE047" strokeWidth="1.5" />
          {/* 4 пальчика рубиновой лапы */}
          <ellipse cx="32" cy="34" rx="5.5" ry="7" transform="rotate(-22 32 34)" fill={`url(#ruby-${uid})`} stroke="#FFE4E6" strokeWidth="1.2" />
          <ellipse cx="44" cy="27" rx="5.5" ry="7" transform="rotate(-6 44 27)" fill={`url(#ruby-${uid})`} stroke="#FFE4E6" strokeWidth="1.2" />
          <ellipse cx="57" cy="27" rx="5.5" ry="7" transform="rotate(8 57 27)" fill={`url(#ruby-${uid})`} stroke="#FFE4E6" strokeWidth="1.2" />
          <ellipse cx="68" cy="35" rx="5.5" ry="7" transform="rotate(24 68 35)" fill={`url(#ruby-${uid})`} stroke="#FFE4E6" strokeWidth="1.2" />
          {/* центральная подушечка */}
          <path
            d="M35 52 C35 42 65 42 65 52 C65 62 56 64 50 61 C44 64 35 62 35 52 Z"
            fill={`url(#ruby-${uid})`}
            stroke="#FFE4E6"
            strokeWidth="1.4"
          />
          {/* лента BONUS */}
          <rect x="14" y="69" width="72" height="21" rx="6" fill="#F59E0B" stroke="#FFFBEB" strokeWidth="2" />
          <text
            x="50"
            y="84"
            textAnchor="middle"
            fontSize="14.5"
            fontWeight="900"
            letterSpacing="1"
            fill="#450A0A"
          >
            BONUS
          </text>
        </g>
      )}
    </svg>
  );
}

/** Вывеска THE DOG HOUSE в виде деревянной косточки (как на крыше домика на скриншотах) */
export function DogHouseBonePlaque({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className="relative mx-auto inline-flex items-center justify-center select-none"
      aria-label="The Dog House"
    >
      <svg
        viewBox="0 0 320 68"
        className={compact ? "h-9 w-auto sm:h-11" : "h-12 w-auto sm:h-14"}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="plaqueWood" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#D99B66" />
            <stop offset="50%" stopColor="#B8743E" />
            <stop offset="100%" stopColor="#854D1E" />
          </linearGradient>
        </defs>
        {/* косточка */}
        <circle cx="32" cy="22" r="15" fill="url(#plaqueWood)" stroke="#52290A" strokeWidth="3" />
        <circle cx="32" cy="46" r="15" fill="url(#plaqueWood)" stroke="#52290A" strokeWidth="3" />
        <circle cx="288" cy="22" r="15" fill="url(#plaqueWood)" stroke="#52290A" strokeWidth="3" />
        <circle cx="288" cy="46" r="15" fill="url(#plaqueWood)" stroke="#52290A" strokeWidth="3" />
        <rect x="30" y="13" width="260" height="42" rx="6" fill="url(#plaqueWood)" />
        <line x1="34" y1="13" x2="286" y2="13" stroke="#52290A" strokeWidth="3" />
        <line x1="34" y1="55" x2="286" y2="55" stroke="#52290A" strokeWidth="3" />
        {/* гвоздики */}
        <circle cx="32" cy="22" r="2.5" fill="#D1D5DB" />
        <circle cx="32" cy="46" r="2.5" fill="#D1D5DB" />
        <circle cx="288" cy="22" r="2.5" fill="#D1D5DB" />
        <circle cx="288" cy="46" r="2.5" fill="#D1D5DB" />
        <text
          x="160"
          y="42"
          textAnchor="middle"
          fontSize="24"
          fontWeight="900"
          fontFamily="Tektur, Onest, sans-serif"
          letterSpacing="1"
          fill="#FDE047"
          stroke="#451A03"
          strokeWidth="4"
          paintOrder="stroke"
        >
          THE DOG HOUSE
        </text>
      </svg>
    </div>
  );
}

/** 4 выглядывающих собачки на крыше домика (как на скриншоте 2) */
export function RoofPeekingDogs() {
  return (
    <svg viewBox="0 0 300 72" className="mx-auto h-12 w-auto sm:h-16" aria-hidden="true">
      {/* 1. Мопс */}
      <g transform="translate(22, 16)">
        <ellipse cx="26" cy="36" rx="20" ry="18" fill="#EBD2A9" stroke="#78350F" strokeWidth="2" />
        <path d="M8 26 L4 40 L14 36 Z" fill="#27272A" />
        <path d="M44 26 L48 40 L38 36 Z" fill="#27272A" />
        <ellipse cx="26" cy="41" rx="10" ry="8" fill="#27272A" />
        <circle cx="17" cy="32" r="4" fill="#FFF" />
        <circle cx="35" cy="32" r="4" fill="#FFF" />
        <circle cx="17" cy="32" r="2.5" fill="#111" />
        <circle cx="35" cy="32" r="2.5" fill="#111" />
        <path d="M23 44 Q26 52 29 44 Z" fill="#FB7185" />
      </g>
      {/* 2. Ротвейлер */}
      <g transform="translate(76, 4)">
        <ellipse cx="32" cy="42" rx="25" ry="24" fill="#18181B" stroke="#09090B" strokeWidth="2" />
        <ellipse cx="32" cy="48" rx="14" ry="11" fill="#B45309" />
        <circle cx="22" cy="34" r="4.5" fill="#FFF" />
        <circle cx="42" cy="34" r="4.5" fill="#FFF" />
        <circle cx="22" cy="34" r="2.5" fill="#451A03" />
        <circle cx="42" cy="34" r="2.5" fill="#451A03" />
        <ellipse cx="32" cy="43" rx="6" ry="4" fill="#09090B" />
        <path d="M26 52 Q32 62 38 52 Z" fill="#FB7185" />
      </g>
      {/* 3. Йоркшир с бантом */}
      <g transform="translate(148, 8)">
        <ellipse cx="28" cy="40" rx="21" ry="20" fill="#E7C9AE" stroke="#9A6B47" strokeWidth="2" />
        <path d="M28 18 L18 12 L21 22 Z" fill="#EC4899" />
        <path d="M28 18 L38 12 L35 22 Z" fill="#EC4899" />
        <circle cx="28" cy="18" r="3.5" fill="#F472B6" />
        <circle cx="21" cy="36" r="3.5" fill="#18181B" />
        <circle cx="35" cy="36" r="3.5" fill="#18181B" />
        <ellipse cx="28" cy="44" rx="4" ry="3" fill="#18181B" />
      </g>
      {/* 4. Такса */}
      <g transform="translate(212, 18)">
        <ellipse cx="24" cy="34" rx="18" ry="17" fill="#C26418" stroke="#78350F" strokeWidth="2" />
        <ellipse cx="9" cy="36" rx="5" ry="12" fill="#78350F" />
        <ellipse cx="39" cy="36" rx="5" ry="12" fill="#78350F" />
        <circle cx="18" cy="30" r="3.5" fill="#FFF" />
        <circle cx="30" cy="30" r="3.5" fill="#FFF" />
        <circle cx="18" cy="30" r="2" fill="#111" />
        <circle cx="30" cy="30" r="2" fill="#111" />
        <ellipse cx="24" cy="38" rx="4.5" ry="3" fill="#18181B" />
      </g>
    </svg>
  );
}

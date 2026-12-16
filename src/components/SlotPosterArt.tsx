import { Link } from "react-router-dom";
import { cn } from "@/lib/format";
import { sfx } from "@/lib/sound";

export type SlotPosterId =
  | "dog-house"
  | "sweet-bonanza"
  | "dragon-treasures"
  | "gates-lumen";

export interface FeaturedSlotCard {
  id: SlotPosterId;
  title: string;
  subtitle: string;
  provider: string;
  to: string;
  badge?: string;
}

export const FEATURED_SLOTS: FeaturedSlotCard[] = [
  {
    id: "dog-house",
    title: "THE DOG HOUSE",
    subtitle: "ДО 6 750× · WILD 3X",
    provider: "LUMEN ORIGINALS",
    to: "/game/dog-house",
    badge: "ХИТ",
  },
  {
    id: "sweet-bonanza",
    title: "SWEET BONANZA",
    subtitle: "ФРУКТОВЫЙ КАБИНЕТ",
    provider: "LUMEN SLOTS",
    to: "/game/slots-classic?slot=fruit",
  },
  {
    id: "dragon-treasures",
    title: "DRAGON TREASURES",
    subtitle: "ЗОЛОТЫЕ 777",
    provider: "LUMEN VIP",
    to: "/game/slots-classic?slot=lucky777",
  },
  {
    id: "gates-lumen",
    title: "DRAGON OF OLYMPUS",
    subtitle: "АЛМАЗНЫЙ ЗАЛ",
    provider: "LUMEN SLOTS",
    to: "/game/slots-classic?slot=diamond",
  },
];

export function SlotPosterSvg({ id }: { id: SlotPosterId }) {
  switch (id) {
    case "dog-house":
      return (
        <svg
          viewBox="0 0 180 240"
          className="h-full w-full"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="dh-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="65%" stopColor="#93E2FD" />
              <stop offset="100%" stopColor="#4ADE80" />
            </linearGradient>
            <linearGradient id="dh-gold" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="100%" stopColor="#EA580C" />
            </linearGradient>
          </defs>
          <rect width="180" height="240" fill="url(#dh-sky)" />
          <circle cx="38" cy="36" r="22" fill="#FFFFFF" fillOpacity="0.45" />
          <circle cx="56" cy="40" r="16" fill="#FFFFFF" fillOpacity="0.4" />
          <path d="M0 165 Q90 150 180 165 L180 240 L0 240 Z" fill="#228B22" />
          {/* Будка */}
          <polygon
            points="24,84 90,34 156,84"
            fill="#9A3412"
            stroke="#FDE047"
            strokeWidth="3"
          />
          <rect
            x="32"
            y="84"
            width="116"
            height="96"
            rx="12"
            fill="#5C2810"
            stroke="#F59E0B"
            strokeWidth="3"
          />
          {/* Значок 3X Wild внутри будки */}
          <polygon points="48,108 90,88 132,108 132,158 48,158" fill="#F59E0B" stroke="#FEF9C3" strokeWidth="2" />
          <text
            x="90"
            y="133"
            textAnchor="middle"
            fontSize="32"
            fontWeight="900"
            fill="#451A03"
            fontFamily="Tektur,sans-serif"
          >
            3X
          </text>
          {/* Голова ротвейлера на крыше */}
          <circle cx="90" cy="56" r="22" fill="#231F20" stroke="#78350F" strokeWidth="2" />
          <ellipse cx="90" cy="64" rx="14" ry="10" fill="#D97706" />
          <circle cx="82" cy="51" r="3.5" fill="#FFF" />
          <circle cx="98" cy="51" r="3.5" fill="#FFF" />
          <circle cx="82" cy="51" r="1.8" fill="#000" />
          <circle cx="98" cy="51" r="1.8" fill="#000" />
          <ellipse cx="90" cy="60" rx="5" ry="3.5" fill="#09090B" />
          <path d="M86 67 Q90 76 94 67 Z" fill="#FB7185" />
          <rect x="0" y="162" width="180" height="78" fill="#000000" fillOpacity="0.18" />
        </svg>
      );

    case "sweet-bonanza":
      return (
        <svg
          viewBox="0 0 180 240"
          className="h-full w-full"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="sb-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0EA5E9" />
              <stop offset="55%" stopColor="#67E8F9" />
              <stop offset="100%" stopColor="#F472B6" />
            </linearGradient>
          </defs>
          <rect width="180" height="240" fill="url(#sb-bg)" />
          <ellipse cx="90" cy="210" rx="110" ry="46" fill="#FBCFE8" />
          <ellipse cx="45" cy="195" rx="52" ry="26" fill="#F9A8D4" />
          {/* Леденец со спиралью */}
          <rect x="86" y="106" width="8" height="82" rx="4" fill="#FFFFFF" />
          <circle cx="90" cy="76" r="46" fill="#FFFFFF" stroke="#EC4899" strokeWidth="6" />
          <path
            d="M90 76 m0 -32 a32 32 0 1 1 -28 16 a22 22 0 1 1 20 14 a12 12 0 1 1 -8 -10"
            fill="none"
            stroke="#EC4899"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <circle cx="62" cy="54" r="7" fill="#FFFFFF" fillOpacity="0.65" />
          {/* Конфетки вокруг */}
          <circle cx="34" cy="126" r="11" fill="#F43F5E" stroke="#FFF" strokeWidth="2" />
          <circle cx="146" cy="116" r="10" fill="#A855F7" stroke="#FFF" strokeWidth="2" />
          <circle cx="140" cy="42" r="7" fill="#FACC15" />
        </svg>
      );

    case "dragon-treasures":
      return (
        <svg
          viewBox="0 0 180 240"
          className="h-full w-full"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="dt-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1B3B2B" />
              <stop offset="55%" stopColor="#2D1B12" />
              <stop offset="100%" stopColor="#140D0A" />
            </linearGradient>
            <linearGradient id="dt-gold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="100%" stopColor="#EA580C" />
            </linearGradient>
          </defs>
          <rect width="180" height="240" fill="url(#dt-bg)" />
          <circle cx="90" cy="96" r="68" fill="#FFA200" fillOpacity="0.18" />
          {/* Арки хранилища */}
          <rect x="26" y="24" width="128" height="145" rx="64" fill="none" stroke="#F59E0B" strokeOpacity="0.35" strokeWidth="3" />
          {/* Пиджак и красный галстук */}
          <path d="M34 220 L54 128 L126 128 L146 220 Z" fill="#18181B" stroke="#3F3F46" strokeWidth="2" />
          <polygon points="74,128 106,128 90,164" fill="#F8FAFC" />
          <polygon points="86,132 94,132 96,174 90,184 84,174" fill="#DC2626" />
          {/* Голова золотого дракона */}
          <ellipse cx="90" cy="96" rx="26" ry="30" fill="url(#dt-gold)" />
          <polygon points="70,84 82,88 74,94" fill="#18181B" />
          <polygon points="110,84 98,88 106,94" fill="#18181B" />
          {/* Цилиндр */}
          <rect x="58" y="64" width="64" height="8" rx="4" fill="#111827" stroke="#F59E0B" strokeWidth="1.5" />
          <rect x="68" y="34" width="44" height="32" rx="4" fill="#18181B" />
          <rect x="68" y="57" width="44" height="6" fill="#F59E0B" />
        </svg>
      );

    case "gates-lumen":
      return (
        <svg
          viewBox="0 0 180 240"
          className="h-full w-full"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="go-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4C1D95" />
              <stop offset="55%" stopColor="#9333EA" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
          </defs>
          <rect width="180" height="240" fill="url(#go-bg)" />
          <circle cx="90" cy="88" r="56" fill="#FDE047" fillOpacity="0.28" />
          {/* Колонны Олимпа */}
          <rect x="14" y="36" width="18" height="164" fill="#FDE68A" fillOpacity="0.3" />
          <rect x="148" y="36" width="18" height="164" fill="#FDE68A" fillOpacity="0.3" />
          {/* Коронованный алмаз / молния */}
          <polygon
            points="90,34 128,74 90,142 52,74"
            fill="#38BDF8"
            stroke="#FEF08A"
            strokeWidth="3"
          />
          <polygon points="90,34 110,74 90,142 70,74" fill="#BAE6FD" fillOpacity="0.45" />
          <polygon points="62,74 118,74 90,142" fill="#0284C7" fillOpacity="0.4" />
          {/* Корона сверху */}
          <polygon
            points="64,34 72,14 90,26 108,14 116,34"
            fill="#FACC15"
            stroke="#78350F"
            strokeWidth="2"
          />
        </svg>
      );
  }
}

export function SlotPosterCard({
  card,
  compact = false,
}: {
  card: FeaturedSlotCard;
  compact?: boolean;
}) {
  return (
    <Link
      to={card.to}
      onClick={() => sfx.click()}
      className={cn(
        "group relative block overflow-hidden rounded-xl border border-white/15 bg-[#1B1E2B] shadow-[0_12px_28px_rgba(0,0,0,0.65)] transition-transform duration-200 hover:-translate-y-1 hover:border-[#FFA200]/75",
        compact ? "aspect-[3/4] min-w-[74px] flex-1" : "aspect-[3/4]",
      )}
    >
      <SlotPosterSvg id={card.id} />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/95 via-black/25 to-transparent"
      />
      {card.badge && (
        <span className="absolute left-1.5 top-1.5 rounded-md bg-[#FFA200] px-1.5 py-0.5 font-mono text-[8.5px] font-black uppercase tracking-wider text-[#140D02] shadow">
          {card.badge}
        </span>
      )}
      <div className="absolute inset-x-0 bottom-0 p-1.5 text-center sm:p-2.5">
        <p className="truncate font-display text-[10px] font-black uppercase leading-tight tracking-tight text-white drop-shadow sm:text-[13px]">
          {card.title}
        </p>
        <p className="mt-0.5 truncate font-mono text-[7.5px] font-bold uppercase tracking-wider text-[#C5CCE2]/85 sm:text-[9px]">
          {card.provider}
        </p>
      </div>
    </Link>
  );
}

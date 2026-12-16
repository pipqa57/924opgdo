import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight, Users } from "lucide-react";
import { CASINO_ART } from "@/assets";
import { FEATURED_SLOTS, SlotPosterCard } from "@/components/SlotPosterArt";
import { cn } from "@/lib/format";
import { sfx } from "@/lib/sound";

interface PromoSlide {
  id: string;
  topLine: string;
  bottomLine: string;
  pillText: string;
  to: string;
  gradient: string;
  mascotKind: "winter-fox" | "dog-house" | "vault";
}

const SLIDES: PromoSlide[] = [
  {
    id: "winter-spin",
    topLine: "НОВОГОДНИЙ",
    bottomLine: "ДВИЖ",
    pillText: "на барабанах",
    to: "/game/dog-house",
    gradient:
      "linear-gradient(115deg, #F3F6FB 0%, #D9E4F5 48%, #B7C7E3 100%)",
    mascotKind: "winter-fox",
  },
  {
    id: "dog-house-hit",
    topLine: "THE DOG HOUSE",
    bottomLine: "ДО 6 750×",
    pillText: "липкие Wild 2X и 3X",
    to: "/game/dog-house",
    gradient:
      "linear-gradient(115deg, #FEF3C7 0%, #FDE68A 45%, #F59E0B 100%)",
    mascotKind: "dog-house",
  },
  {
    id: "vault-bonus",
    topLine: "КРУПНЫЙ КЭШ",
    bottomLine: "+15% БОНУС",
    pillText: "в кассе и VIP клубе",
    to: "/wallet",
    gradient:
      "linear-gradient(115deg, #1E2438 0%, #2C2117 55%, #6B3A0B 100%)",
    mascotKind: "vault",
  },
];

function MascotIllustration({ kind }: { kind: PromoSlide["mascotKind"] }) {
  if (kind === "winter-fox") {
    return (
      <svg
        viewBox="0 0 210 180"
        className="h-full w-full drop-shadow-[0_12px_20px_rgba(0,0,0,0.3)]"
        aria-hidden="true"
      >
        {/* Золотая монета сверху */}
        <ellipse cx="92" cy="14" rx="18" ry="12" fill="#F59E0B" stroke="#FEF08A" strokeWidth="2.5" />
        {/* Красная зимняя куртка */}
        <path
          d="M52 180 L66 112 Q115 98 168 114 L184 180 Z"
          fill="#B91C1C"
          stroke="#7F1D1D"
          strokeWidth="2.5"
        />
        <path d="M98 115 L128 115 L122 180 L102 180 Z" fill="#991B1B" />
        {/* Голова золотого дракона/лиса */}
        <ellipse cx="122" cy="78" rx="34" ry="32" fill="#FBBF24" stroke="#B45309" strokeWidth="2" />
        <path d="M95 88 Q122 108 148 86 Q124 100 95 88 Z" fill="#FFFFFF" />
        {/* Солнцезащитные очки */}
        <rect x="92" y="59" width="26" height="17" rx="5" fill="#111827" stroke="#E5E7EB" strokeWidth="2" />
        <rect x="123" y="59" width="27" height="17" rx="5" fill="#111827" stroke="#E5E7EB" strokeWidth="2" />
        <line x1="118" y1="65" x2="123" y2="65" stroke="#111827" strokeWidth="2.5" />
        <line x1="97" y1="63" x2="106" y2="71" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="2" />
        <line x1="128" y1="63" x2="137" y2="71" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="2" />
        {/* Красная новогодняя шапка с мехом */}
        <path
          d="M86 52 Q118 8 158 34 L172 52 Z"
          fill="#DC2626"
          stroke="#991B1B"
          strokeWidth="2"
        />
        <circle cx="174" cy="52" r="10" fill="#FFFFFF" />
        <rect x="84" y="46" width="76" height="14" rx="7" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1.5" />
        {/* Белая перчатка у очков */}
        <ellipse cx="76" cy="90" rx="14" ry="20" transform="rotate(-18 76 90)" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
        <rect x="64" y="104" width="24" height="14" rx="4" fill="#F1F5F9" />
      </svg>
    );
  }

  if (kind === "dog-house") {
    return (
      <svg
        viewBox="0 0 210 180"
        className="h-full w-full drop-shadow-[0_12px_20px_rgba(0,0,0,0.35)]"
        aria-hidden="true"
      >
        {/* Деревянная будка 3X */}
        <polygon points="36,72 110,20 184,72" fill="#9A3412" stroke="#FEF08A" strokeWidth="3.5" />
        <rect x="48" y="72" width="124" height="96" rx="12" fill="#5C2810" stroke="#F59E0B" strokeWidth="3.5" />
        <polygon points="66,94 110,74 154,94 154,154 66,154" fill="#F59E0B" stroke="#FEF9C3" strokeWidth="2.5" />
        <text
          x="110"
          y="132"
          textAnchor="middle"
          fontSize="36"
          fontWeight="900"
          fill="#451A03"
          fontFamily="Tektur,sans-serif"
        >
          3X
        </text>
        {/* Ротвейлер */}
        <circle cx="110" cy="48" r="22" fill="#231F20" stroke="#78350F" strokeWidth="2" />
        <ellipse cx="110" cy="56" rx="13" ry="9" fill="#D97706" />
        <circle cx="102" cy="43" r="3" fill="#FFF" />
        <circle cx="118" cy="43" r="3" fill="#FFF" />
        <path d="M106 60 Q110 69 114 60 Z" fill="#FB7185" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 210 180"
      className="h-full w-full drop-shadow-[0_12px_20px_rgba(0,0,0,0.4)]"
      aria-hidden="true"
    >
      <circle cx="110" cy="90" r="60" fill="#F59E0B" fillOpacity="0.22" />
      <circle cx="110" cy="90" r="46" fill="#F7B529" stroke="#FEF08A" strokeWidth="4" />
      <circle cx="110" cy="90" r="35" fill="none" stroke="#92400E" strokeDasharray="6 4" strokeWidth="2.5" />
      <text
        x="110"
        y="105"
        textAnchor="middle"
        fontSize="44"
        fontWeight="900"
        fill="#451A03"
        fontFamily="Tektur,sans-serif"
      >
        L
      </text>
    </svg>
  );
}

export function HeroPromoCarousel({ compact = false }: { compact?: boolean }) {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setIdx((prev) => (prev + 1) % SLIDES.length);
    }, 6500);
    return () => window.clearInterval(id);
  }, []);

  const slide = SLIDES[idx];
  const darkTextBg = slide.mascotKind === "vault";

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-white/15 shadow-[0_18px_40px_rgba(0,0,0,0.65)]",
        compact ? "h-[168px] sm:h-[200px]" : "h-[224px]",
      )}
      style={{ background: slide.gradient }}
    >
      <Link
        to={slide.to}
        onClick={() => sfx.click()}
        className="relative flex h-full w-full items-center justify-between px-4 py-3 sm:px-6"
      >
        {/* Левый текстовый акцент в духе скриншота 1 */}
        <div className="relative z-10 max-w-[64%]">
          <p
            className="font-display text-[17px] font-black uppercase leading-none tracking-tight sm:text-[24px]"
            style={{
              color: darkTextBg ? "#FDE047" : "#FB923C",
              textShadow: "0 2px 0 rgba(0,0,0,0.18)",
            }}
          >
            {slide.topLine}
          </p>
          <p
            className="mt-0.5 font-display text-[32px] font-black uppercase leading-[0.9] tracking-tight sm:text-[42px]"
            style={{
              color: darkTextBg ? "#FFFFFF" : "#F5820D",
              textShadow: "0 3px 0 rgba(0,0,0,0.22)",
            }}
          >
            {slide.bottomLine}
          </p>
          <span className="mt-2 inline-block -rotate-2 rounded-lg bg-[#161923] px-3 py-1 font-display text-[13px] font-black text-white shadow-md sm:text-[15px]">
            {slide.pillText}
          </span>
        </div>

        {/* Правый маскот */}
        <div className="pointer-events-none absolute -bottom-1 right-1 h-[162px] w-44 sm:right-4 sm:h-[192px] sm:w-52">
          <MascotIllustration kind={slide.mascotKind} />
        </div>
      </Link>

      {/* Стрелки навигации < > как на скриншоте 1 */}
      <button
        type="button"
        aria-label="Предыдущий слайд"
        onClick={() => {
          sfx.click();
          setIdx((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
        }}
        className="absolute left-2 top-1/2 z-20 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-black/40 text-white backdrop-blur-sm transition-colors hover:bg-black/65"
      >
        <ChevronLeft size={17} />
      </button>
      <button
        type="button"
        aria-label="Следующий слайд"
        onClick={() => {
          sfx.click();
          setIdx((prev) => (prev + 1) % SLIDES.length);
        }}
        className="absolute right-2 top-1/2 z-20 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-black/40 text-white backdrop-blur-sm transition-colors hover:bg-black/65"
      >
        <ChevronRight size={17} />
      </button>

      {/* Точки переключения */}
      <div className="absolute bottom-2 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5">
        {SLIDES.map((s, i) => (
          <button
            key={s.id}
            type="button"
            aria-label={`Слайд ${i + 1}`}
            onClick={() => setIdx(i)}
            className={cn(
              "h-1.5 rounded-full transition-all",
              i === idx ? "w-5 bg-[#F7B529]" : "w-1.5 bg-black/35",
            )}
          />
        ))}
      </div>
    </div>
  );
}

export function FeaturedSlotsShowcase({ compact = false }: { compact?: boolean }) {
  return (
    <section
      aria-label="Витрина слотов"
      className="relative overflow-hidden rounded-2xl border border-white/12 bg-[#1A1E2D] p-3.5 shadow-[0_18px_40px_rgba(0,0,0,0.65)] sm:p-5"
    >
      {/* Размытый фон слотов как на скриншоте 1 */}
      <img
        src={CASINO_ART.slotsBanner}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover opacity-30 blur-[3px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#1A1E2D]/80 via-[#171B28]/88 to-[#131622]/95"
      />

      <div className="relative z-10">
        {/* Верхняя строка: Слоты + счётчик игроков + кнопка Играть -> */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-[22px] font-extrabold leading-none tracking-tight text-white sm:text-[26px]">
              Слоты
            </h2>
            <p className="mt-1.5 flex items-center gap-1.5 text-[12.5px] font-semibold text-[#D6DDF0] sm:text-[13.5px]">
              <span className="grid h-4 w-4 place-items-center rounded-full bg-[#4ADE80]/20 text-[#4ADE80]">
                <Users size={11} />
              </span>
              <span className="num">3 346 игроков</span>
            </p>
          </div>

          <Link
            to="/game/dog-house"
            onClick={() => sfx.click()}
            className="tap inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-gradient-to-b from-[#FFCA3A] to-[#F59E0B] px-5 font-display text-[14px] font-extrabold text-[#140D02] shadow-[0_8px_22px_-6px_rgba(245,158,11,0.75)] transition-transform hover:brightness-105"
          >
            <span>Играть</span>
            <ArrowRight size={16} strokeWidth={2.5} />
          </Link>
        </div>

        {/* 4 вертикальных постера 3:4 в 1 ряд (flex на мобильном во избежание grid-cols-4 правила) */}
        {compact ? (
          <div className="mt-3.5 flex gap-2">
            {FEATURED_SLOTS.map((card) => (
              <SlotPosterCard key={card.id} card={card} compact />
            ))}
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-4 gap-3.5">
            {FEATURED_SLOTS.map((card) => (
              <SlotPosterCard key={card.id} card={card} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

import { NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  Crown,
  Dices,
  Flame,
  Gift,
  Heart,
  Home,
  LayoutGrid,
  ScrollText,
  Settings,
  ShieldCheck,
  Shirt,
  Sparkles,
  Trophy,
  User,
  Wallet,
  X,
} from "lucide-react";
import { Logo } from "./Logo";
import { cn, formatCoins } from "@/lib/format";
import { GAMES } from "@/data/games";
import { levelFromXp, vipTierForLevel } from "@/data/achievements";
import { useStore } from "@/store/store";
import { sfx } from "@/lib/sound";

const BOTTOM_TABS = ["/", "/games", "/history", "/profile"];

const CASINO_NAV = [
  { to: "/", label: "Лобби казино", icon: Home, end: true },
  { to: "/games", label: "Все игры", icon: LayoutGrid, exact: true },
  {
    to: "/games?category=originals",
    label: "Оригинальные",
    icon: Flame,
    category: "originals",
  },
  {
    to: "/games?category=table",
    label: "Live и столы",
    icon: Dices,
    category: "table",
  },
  {
    to: "/games?category=slots",
    label: "Слоты",
    icon: Sparkles,
    category: "slots",
  },
  { to: "/favorites", label: "Избранное", icon: Heart },
];

const CLUB_NAV = [
  { to: "/tournaments", label: "Турниры", icon: Trophy },
  { to: "/bonuses", label: "VIP и Бонусы", icon: Gift },
  { to: "/fox-shop", label: "Магазин лисы", icon: Shirt },
  { to: "/wallet", label: "Касса и баланс", icon: Wallet },
  { to: "/stats", label: "Статистика", icon: BarChart3 },
  { to: "/achievements", label: "Достижения", icon: Sparkles },
  { to: "/history", label: "История ставок", icon: ScrollText },
  { to: "/profile", label: "Профиль", icon: User },
  { to: "/settings", label: "Настройки", icon: Settings },
];

export function SidebarContent({
  onNavigate,
  isDesktopRail = false,
}: {
  onNavigate?: () => void;
  isDesktopRail?: boolean;
}) {
  const location = useLocation();
  const favorites = useStore((s) => s.favorites);
  const xp = useStore((s) => s.xp);
  const claimableRakeback = useStore((s) => s.claimableRakeback());
  const canClaimDaily = useStore((s) => s.canClaimDaily());

  const favGames = GAMES.filter((g) => favorites.includes(g.id)).slice(0, 4);
  const level = levelFromXp(xp);
  const tier = vipTierForLevel(level.level);
  const currentCat = new URLSearchParams(location.search).get("category");

  const casinoItems = isDesktopRail
    ? CASINO_NAV
    : CASINO_NAV.filter((i) => !BOTTOM_TABS.includes(i.to));
  const clubItems = isDesktopRail
    ? CLUB_NAV
    : CLUB_NAV.filter((i) => !BOTTOM_TABS.includes(i.to));

  return (
    <div className="flex h-full flex-col bg-[#171A26]">
      {!isDesktopRail && (
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/[0.08] px-4">
          <NavLink
            to="/"
            onClick={onNavigate}
            aria-label="LUMEN — на главную"
            className="flex items-center"
          >
            <Logo size={34} with3D={false} />
          </NavLink>
          {onNavigate && (
            <button
              type="button"
              aria-label="Закрыть меню"
              onClick={onNavigate}
              className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 text-[#8F96B2] hover:text-white"
            >
              <X size={16} />
            </button>
          )}
        </div>
      )}

      <nav
        className="scrollbar-none flex-1 space-y-1 overflow-y-auto px-3 py-3.5"
        aria-label={isDesktopRail ? "Меню казино" : "Мобильная навигация"}
      >
        <NavLink
          to="/bonuses"
          onClick={() => {
            sfx.click();
            onNavigate?.();
          }}
          className="mb-3 block rounded-2xl border border-[#FFA200]/30 bg-gradient-to-br from-[#272326] via-[#1E2130] to-[#191C28] p-3.5 transition-colors hover:border-[#FFA200]/55"
        >
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-white">
              <Crown size={12} className="text-[#FFA200]" /> {tier.name}
            </span>
            <span className="num font-mono text-[11px] font-bold text-[#FFA200]">
              УР. {level.level}
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
            <div
              className="h-full rounded-full bg-[#FFA200]"
              style={{ width: `${Math.max(4, level.progress * 100)}%` }}
            />
          </div>
          <p className="mt-2 font-mono text-[10.5px] text-[#C5CCE2]">
            {claimableRakeback > 0
              ? `Кэшбэк: +${formatCoins(claimableRakeback, { compact: true })}`
              : canClaimDaily
                ? "Бонус дня готов"
                : tier.perk}
          </p>
        </NavLink>

        <p className="px-2 pb-1 pt-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#8F96B2]">
          Онлайн-казино
        </p>
        {casinoItems.map((item) => {
          const Icon = item.icon;
          const active = item.category
            ? location.pathname === "/games" && currentCat === item.category
            : item.exact
              ? location.pathname === "/games" && !currentCat
              : item.end
                ? location.pathname === item.to
                : location.pathname.startsWith(item.to);

          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => {
                sfx.click();
                onNavigate?.();
              }}
              className={cn(
                "flex h-10 items-center gap-3 rounded-xl px-3 text-[13px] font-bold transition-colors",
                active
                  ? "bg-[#FFA200] text-[#140D02]"
                  : "text-[#C5CCE2]/85 hover:bg-white/[0.05] hover:text-white",
              )}
            >
              <Icon size={16} className="shrink-0" />
              <span className="truncate">{item.label}</span>
              {item.to === "/favorites" && favorites.length > 0 && (
                <span className="num ml-auto font-mono text-[11px] opacity-75">
                  {favorites.length}
                </span>
              )}
            </NavLink>
          );
        })}

        <p className="px-2 pb-1 pt-4 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#8F96B2]">
          Касса и профиль
        </p>
        {clubItems.map((item) => {
          const Icon = item.icon;
          const active = location.pathname.startsWith(item.to);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => {
                sfx.click();
                onNavigate?.();
              }}
              className={cn(
                "flex h-10 items-center gap-3 rounded-xl px-3 text-[13px] font-bold transition-colors",
                active
                  ? "bg-[#FFA200] text-[#140D02]"
                  : "text-[#C5CCE2]/85 hover:bg-white/[0.05] hover:text-white",
              )}
            >
              <Icon size={16} className="shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}

        {favGames.length > 0 && (
          <>
            <p className="px-2 pb-1 pt-4 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#8F96B2]">
              Быстрый запуск
            </p>
            {favGames.map((g) => (
              <NavLink
                key={g.id}
                to={`/game/${g.id}`}
                onClick={onNavigate}
                className="flex h-9 items-center justify-between rounded-xl px-3 text-[12.5px] font-semibold text-[#C5CCE2] hover:bg-white/[0.05]"
              >
                <span className="truncate">{g.nameRu}</span>
                <span className="num font-mono text-[10.5px] font-bold text-[#10D981]">
                  {g.rtp}%
                </span>
              </NavLink>
            ))}
          </>
        )}
      </nav>

      <div className="border-t border-white/[0.08] px-4 py-3">
        <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#10D981]">
          <ShieldCheck size={13} /> CSPRNG Verified
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-[#8F96B2]">
          Виртуальное казино без реальных ставок и риска. 18+
        </p>
      </div>
    </div>
  );
}

export function CasinoLeftRail() {
  return (
    <aside className="hidden w-[232px] shrink-0 border-r border-white/[0.08] bg-[#171A26] lg:block">
      <div className="sticky top-[70px] h-[calc(100dvh-70px)]">
        <SidebarContent isDesktopRail />
      </div>
    </aside>
  );
}

export function MobileSidebar({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[110] lg:hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />
          <motion.div
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ type: "spring", stiffness: 400, damping: 36 }}
            className="absolute inset-y-0 left-0 w-[min(284px,86vw)] border-r border-white/10 bg-[#171A26] pt-safe"
          >
            <SidebarContent onNavigate={onClose} />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

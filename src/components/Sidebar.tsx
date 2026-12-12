import { Link, NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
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
import { GameArt } from "./GameArt";
import { useStore } from "@/store/store";
import { sfx } from "@/lib/sound";

const BOTTOM_TABS = ["/", "/games", "/history", "/profile"];

const CASINO_NAV = [
  { to: "/", label: "Лобби", icon: Home, end: true },
  { to: "/games", label: "Все игры", icon: LayoutGrid, exact: true },
  {
    to: "/games?category=originals",
    label: "Originals",
    icon: Flame,
    category: "originals",
  },
  {
    to: "/games?category=table",
    label: "Настольные",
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
  { to: "/bonuses", label: "VIP и Бонусы", icon: Gift },
  { to: "/wallet", label: "Кошелёк", icon: Wallet },
  { to: "/stats", label: "Статистика", icon: BarChart3 },
  { to: "/achievements", label: "Достижения", icon: Trophy },
  { to: "/history", label: "История ставок", icon: ScrollText },
  { to: "/profile", label: "Профиль", icon: User },
  { to: "/settings", label: "Настройки", icon: Settings },
];

export function SidebarContent({
  onNavigate,
  collapsed = false,
  onToggleCollapse,
}: {
  onNavigate?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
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

  return (
    <div className="flex h-full flex-col bg-[#0D0F16]">
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-white/[0.06]",
          collapsed ? "justify-center px-2" : "justify-between px-4",
        )}
      >
        <NavLink
          to="/"
          onClick={onNavigate}
          aria-label="LUMEN — на главную"
          className="flex items-center"
        >
          <Logo size={34} withText={!collapsed} />
        </NavLink>
        {onNavigate && (
          <button
            type="button"
            aria-label="Закрыть меню"
            onClick={onNavigate}
            className="grid h-9 w-9 place-items-center rounded-lg text-white/45 hover:bg-white/5 hover:text-white lg:hidden"
          >
            <X size={16} />
          </button>
        )}
        {!onNavigate && onToggleCollapse && !collapsed && (
          <button
            type="button"
            aria-label="Свернуть панель"
            onClick={() => {
              sfx.click();
              onToggleCollapse();
            }}
            className="hidden h-8 w-8 place-items-center rounded-lg border border-white/[0.08] bg-white/[0.02] text-white/45 transition-colors hover:border-gold-400/35 hover:text-gold-200 lg:grid"
          >
            <ChevronLeft size={15} />
          </button>
        )}
      </div>

      {!onNavigate && onToggleCollapse && collapsed && (
        <div className="flex justify-center border-b border-white/[0.06] py-2">
          <button
            type="button"
            aria-label="Развернуть панель"
            onClick={() => {
              sfx.click();
              onToggleCollapse();
            }}
            className="grid h-8 w-8 place-items-center rounded-lg border border-white/[0.08] bg-white/[0.02] text-white/50 hover:border-gold-400/35 hover:text-gold-200"
          >
            <ChevronRight size={15} />
          </button>
        </div>
      )}

      <nav
        className="scrollbar-none flex-1 space-y-1 overflow-y-auto px-2.5 py-3"
        aria-label={onNavigate ? "Мобильная навигация" : "Боковая навигация"}
      >
        {/* VIP STATUS CARD (в развёрнутом сайдбаре) */}
        {!collapsed && (
          <Link
            to="/bonuses"
            onClick={() => {
              sfx.click();
              onNavigate?.();
            }}
            className="mb-3 block rounded-xl border border-gold-400/20 bg-gradient-to-br from-[#1C1917] to-[#11131B] p-3 transition-colors hover:border-gold-400/45"
          >
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-gold-300">
                <Crown size={12} /> {tier.name}
              </span>
              <span className="num text-[11px] font-bold text-white/75">
                Ур. {level.level}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-gold-grad"
                style={{ width: `${Math.max(4, level.progress * 100)}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-[10.5px]">
              <span className="text-white/45">
                {claimableRakeback > 0
                  ? `Рейкбек: +${formatCoins(claimableRakeback, { compact: true })}`
                  : canClaimDaily
                    ? "Доступен бонус дня"
                    : tier.perk}
              </span>
              <ChevronRight size={12} className="text-gold-300/70" />
            </div>
          </Link>
        )}

        {!collapsed && (
          <p className="px-2.5 pb-1 pt-1 text-[10px] font-bold uppercase tracking-[0.18em] text-white/35">
            Казино
          </p>
        )}
        {CASINO_NAV.filter(
          (i) => !(onNavigate && BOTTOM_TABS.includes(i.to)),
        ).map((item) => {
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
              title={collapsed ? item.label : undefined}
              onClick={() => {
                sfx.click();
                onNavigate?.();
              }}
              className={cn(
                "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition-all",
                collapsed && "justify-center px-0",
                active
                  ? "bg-gold-400/12 text-gold-100 shadow-[inset_0_0_0_1px_rgba(229,191,115,0.28)]"
                  : "text-white/55 hover:bg-white/[0.04] hover:text-white",
              )}
            >
              <Icon
                size={17}
                className={cn(
                  "shrink-0 transition-colors",
                  active
                    ? "text-gold-300"
                    : "text-white/45 group-hover:text-gold-200",
                )}
              />
              {!collapsed && <span className="truncate">{item.label}</span>}
              {!collapsed && item.to === "/favorites" && favorites.length > 0 && (
                <span className="num ml-auto text-[11px] font-bold text-white/40">
                  {favorites.length}
                </span>
              )}
            </NavLink>
          );
        })}

        {!collapsed && (
          <p className="px-2.5 pb-1 pt-4 text-[10px] font-bold uppercase tracking-[0.18em] text-white/35">
            Клуб и аккаунт
          </p>
        )}
        {CLUB_NAV.filter(
          (i) => !(onNavigate && BOTTOM_TABS.includes(i.to)),
        ).map((item) => {
          const Icon = item.icon;
          const active = location.pathname.startsWith(item.to);
          const hasBonus =
            item.to === "/bonuses" && (canClaimDaily || claimableRakeback > 0);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              title={collapsed ? item.label : undefined}
              onClick={() => {
                sfx.click();
                onNavigate?.();
              }}
              className={cn(
                "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition-all",
                collapsed && "justify-center px-0",
                active
                  ? "bg-gold-400/12 text-gold-100 shadow-[inset_0_0_0_1px_rgba(229,191,115,0.28)]"
                  : "text-white/55 hover:bg-white/[0.04] hover:text-white",
              )}
            >
              <Icon
                size={17}
                className={cn(
                  "shrink-0 transition-colors",
                  active
                    ? "text-gold-300"
                    : "text-white/45 group-hover:text-gold-200",
                )}
              />
              {!collapsed && <span className="truncate">{item.label}</span>}
              {!collapsed && hasBonus && (
                <span className="ml-auto h-2 w-2 rounded-full bg-jade-400" />
              )}
            </NavLink>
          );
        })}

        {!collapsed && favGames.length > 0 && (
          <>
            <p className="px-2.5 pb-1 pt-4 text-[10px] font-bold uppercase tracking-[0.18em] text-white/35">
              Быстрый запуск
            </p>
            {favGames.map((g) => (
              <NavLink
                key={g.id}
                to={`/game/${g.id}`}
                onClick={onNavigate}
                className="group flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-white/[0.04]"
              >
                <span className="relative h-7 w-10 shrink-0 overflow-hidden rounded-md border border-gold-400/20">
                  <GameArt
                    kind={g.art}
                    accent={g.accent}
                    seed={3}
                    className="h-full w-full"
                  />
                </span>
                <span className="truncate text-[12px] font-medium text-white/65 group-hover:text-gold-100">
                  {g.nameRu}
                </span>
                <span className="num ml-auto text-[10px] text-white/30">
                  {g.rtp}%
                </span>
              </NavLink>
            ))}
          </>
        )}
      </nav>

      {!collapsed && (
        <div className="border-t border-white/[0.06] px-4 py-3">
          <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-jade-300">
            <ShieldCheck size={13} /> CSPRNG Verified
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-white/40">
            Виртуальная валюта без реальных ставок и риска. 18+
          </p>
        </div>
      )}
    </div>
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
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
            className="absolute inset-y-0 left-0 w-[min(280px,86vw)] border-r border-gold-400/20 bg-[#0D0F16] pt-safe"
          >
            <SidebarContent onNavigate={onClose} />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

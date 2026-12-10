import { NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Home,
  Dices,
  LayoutGrid,
  Trophy,
  BarChart3,
  Wallet,
  Heart,
  Gift,
  Settings,
  User,
  Sparkles,
  ScrollText,
  ChevronRight,
  X,
} from "lucide-react";
import { Logo } from "./Logo";
import { cn } from "@/lib/format";
import { GAMES } from "@/data/games";
import { GameArt } from "./GameArt";
import { useStore } from "@/store/store";
import { sfx } from "@/lib/sound";

// разделы, которые уже есть в нижней панели — в мобильном меню не дублируем
const BOTTOM_TABS = ["/", "/games", "/history", "/profile"];

const NAV = [
  { to: "/", label: "Главная", icon: Home, end: true },
  { to: "/games", label: "Игры", icon: LayoutGrid },
  { to: "/favorites", label: "Избранное", icon: Heart },
  { to: "/stats", label: "Статистика", icon: BarChart3 },
  { to: "/wallet", label: "Кошелёк", icon: Wallet },
  { to: "/achievements", label: "Достижения", icon: Trophy },
  { to: "/bonuses", label: "Бонусы", icon: Gift },
  { to: "/history", label: "История", icon: ScrollText },
  { to: "/profile", label: "Профиль", icon: User },
  { to: "/settings", label: "Настройки", icon: Settings },
];

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const location = useLocation();
  const favorites = useStore((s) => s.favorites);
  const favGames = GAMES.filter((g) => favorites.includes(g.id)).slice(0, 4);
  const recent = useStore((s) => s.recent);
  const recentGames = recent
    .map((id) => GAMES.find((g) => g.id === id))
    .filter(Boolean)
    .slice(0, 4);

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between px-4">
        <NavLink to="/" onClick={onNavigate} aria-label="LUMEN — на главную">
          <Logo size={34} />
        </NavLink>
        {onNavigate && (
          <button
            type="button"
            aria-label="Закрыть меню"
            onClick={onNavigate}
            className="grid h-9 w-9 place-items-center rounded-lg text-white/40 hover:bg-white/5 hover:text-white lg:hidden"
          >
            <X size={16} />
          </button>
        )}
      </div>

      <nav
        className="scrollbar-none flex-1 space-y-0.5 overflow-y-auto px-2.5 pb-4"
        aria-label="Основная навигация"
      >
        <p className="px-3 pb-2 pt-2 text-[9.5px] font-bold uppercase tracking-[0.22em] text-white/25">
          Меню
        </p>
        {(onNavigate ? NAV.filter((i) => !BOTTOM_TABS.includes(i.to)) : NAV).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => {
                sfx.click();
                onNavigate?.();
              }}
              className={({ isActive }) =>
                cn(
                  "group relative flex min-h-[42px] items-center gap-3 rounded-md px-3 py-2.5 text-[13.5px] font-semibold transition-all",
                  isActive
                    ? "text-white"
                    : "text-white/45 hover:bg-white/[0.04] hover:text-white/85",
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="nav-active"
                      transition={{
                        type: "spring",
                        stiffness: 500,
                        damping: 36,
                      }}
                      className="absolute inset-0 rounded-md border border-accent/20 bg-accent/[0.09]"
                    />
                  )}
                  {isActive && (
                    <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full accent-bg" />
                  )}
                  <Icon
                    size={17}
                    className={cn(
                      "relative z-10 transition-colors",
                      isActive
                        ? "accent-text"
                        : "text-white/35 group-hover:text-white/60",
                    )}
                  />
                  <span className="relative z-10">{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}

        {favGames.length > 0 && (
          <>
            <p className="px-3 pb-2 pt-5 text-[9.5px] font-bold uppercase tracking-[0.22em] text-white/25">
              Избранное
            </p>
            {favGames.map((g) => (
              <NavLink
                key={g.id}
                to={`/game/${g.id}`}
                onClick={onNavigate}
                className="group flex min-h-[44px] items-center gap-2.5 rounded-md px-2 py-1.5 transition-colors hover:bg-white/[0.045]"
              >
                <span className="relative h-8 w-11 shrink-0 overflow-hidden rounded-md border border-white/10">
                  <GameArt
                    kind={g.art}
                    accent={g.accent}
                    seed={3}
                    className="h-full w-full"
                  />
                </span>
                <span className="truncate text-[12.5px] font-medium text-white/55 group-hover:text-white/90">
                  {g.name}
                </span>
              </NavLink>
            ))}
          </>
        )}

        {recentGames.length > 0 && (
          <>
            <p className="px-3 pb-2 pt-5 text-[9.5px] font-bold uppercase tracking-[0.22em] text-white/25">
              Недавно
            </p>
            {recentGames.map(
              (g) =>
                g && (
                  <NavLink
                    key={g.id}
                    to={`/game/${g.id}`}
                    onClick={onNavigate}
                    className="group flex min-h-[44px] items-center gap-2.5 rounded-md px-2 py-1.5 transition-colors hover:bg-white/[0.045]"
                  >
                    <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-md border border-white/10">
                      <GameArt
                        kind={g.art}
                        accent={g.accent}
                        seed={5}
                        className="h-full w-full"
                      />
                    </span>
                    <span className="truncate text-[12.5px] font-medium text-white/45 group-hover:text-white/85">
                      {g.name}
                    </span>
                  </NavLink>
                ),
            )}
          </>
        )}
      </nav>

      <div className="mx-3 mb-3 overflow-hidden rounded-lg border border-accent/20 bg-gradient-to-br from-accent/[0.1] to-transparent p-3.5">
        <div className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider accent-text">
          <Sparkles size={12} /> Демо-режим
        </div>
        <p className="text-[11.5px] leading-relaxed text-white/45">
          Вся валюта виртуальная. Реальные деньги не принимаются, выплаты
          невозможны.
        </p>
      </div>

      <NavLink
        to="/games"
        onClick={onNavigate}
        className="mx-3 mb-4 flex min-h-[48px] items-center justify-between rounded-lg border border-white/[0.08] bg-white/[0.035] px-3.5 py-3 text-[13px] font-semibold text-white/70 transition-colors hover:border-white/[0.16] hover:text-white"
      >
        <span className="flex items-center gap-2">
          <Dices size={16} className="accent-text" /> Все игры
        </span>
        <ChevronRight size={15} />
      </NavLink>
    </div>
  );
}

export function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[252px] border-r border-white/[0.06] bg-[#090b12]/82 backdrop-blur-2xl lg:block">
      <SidebarContent />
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
            className="absolute inset-0 bg-[#04050a]/70 backdrop-blur-sm"
          />
          <motion.div
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
            className="absolute inset-y-0 left-0 w-[min(288px,86vw)] border-r border-white/[0.08] bg-[#090b12]/97 pt-safe pb-safe backdrop-blur-2xl"
          >
            <SidebarContent onNavigate={onClose} />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

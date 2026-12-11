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
      <div className="flex h-16 items-center justify-between px-5">
        <NavLink to="/" onClick={onNavigate} aria-label="LUMEN — на главную">
          <Logo size={34} />
        </NavLink>
        {onNavigate && (
          <button
            type="button"
            aria-label="Закрыть меню"
            onClick={onNavigate}
            className="grid h-9 w-9 place-items-center rounded-lg text-text-3 hover:bg-overlay hover:text-text-1 lg:hidden"
          >
            <X size={16} />
          </button>
        )}
      </div>

      <nav
        className="scrollbar-none flex-1 space-y-0.5 overflow-y-auto px-3 pb-4"
        aria-label="Основная навигация"
      >
        <p className="px-3 pb-1.5 pt-2 text-caption font-bold uppercase tracking-[0.2em] text-text-3">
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
                  "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-body font-semibold transition-all",
                  isActive
                    ? "text-text-1"
                    : "text-text-2 hover:bg-overlay hover:text-text-1",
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
                      className="absolute inset-0 rounded-xl border border-brand/20 bg-brand/[0.09]"
                    />
                  )}
                  {isActive && (
                    <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-brand" />
                  )}
                  <Icon
                    size={17}
                    className={cn(
                      "relative z-10 transition-colors",
                      isActive
                        ? "text-brand"
                        : "text-text-3 group-hover:text-text-2",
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
            <p className="px-3 pb-1.5 pt-5 text-caption font-bold uppercase tracking-[0.2em] text-text-3">
              Избранное
            </p>
            {favGames.map((g) => (
              <NavLink
                key={g.id}
                to={`/game/${g.id}`}
                onClick={onNavigate}
                className="group flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-overlay"
              >
                <span className="relative h-8 w-11 shrink-0 overflow-hidden rounded-md border border-line-subtle">
                  <GameArt
                    kind={g.art}
                    accent={g.accent}
                    seed={3}
                    className="h-full w-full"
                  />
                </span>
                <span className="truncate text-body-sm font-medium text-text-2 group-hover:text-text-1">
                  {g.name}
                </span>
              </NavLink>
            ))}
          </>
        )}

        {recentGames.length > 0 && (
          <>
            <p className="px-3 pb-1.5 pt-5 text-caption font-bold uppercase tracking-[0.2em] text-text-3">
              Недавно
            </p>
            {recentGames.map(
              (g) =>
                g && (
                  <NavLink
                    key={g.id}
                    to={`/game/${g.id}`}
                    onClick={onNavigate}
                    className="group flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-overlay"
                  >
                    <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-md border border-line-subtle">
                      <GameArt
                        kind={g.art}
                        accent={g.accent}
                        seed={5}
                        className="h-full w-full"
                      />
                    </span>
                    <span className="truncate text-body-sm font-medium text-text-2 group-hover:text-text-1">
                      {g.name}
                    </span>
                  </NavLink>
                ),
            )}
          </>
        )}
      </nav>

      <div className="mx-3 mb-3 overflow-hidden rounded-xl border border-brand/20 bg-gradient-to-br from-brand/[0.12] to-transparent p-3.5">
        <div className="mb-1 flex items-center gap-1.5 text-caption font-bold uppercase tracking-wider text-brand">
          <Sparkles size={12} /> Демо-режим
        </div>
        <p className="text-body-sm leading-relaxed text-text-2">
          Вся валюта виртуальная. Реальные деньги не принимаются, выплаты
          невозможны.
        </p>
      </div>

      <NavLink
        to="/games"
        onClick={onNavigate}
        className="mx-3 mb-4 flex items-center justify-between rounded-xl border border-line-strong bg-overlay px-3.5 py-3 text-body font-semibold text-text-2 transition-colors hover:border-line-strong hover:text-text-1"
      >
        <span className="flex items-center gap-2">
          <Dices size={16} className="text-brand" /> Все игры
        </span>
        <ChevronRight size={15} />
      </NavLink>
    </div>
  );
}

export function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] border-r border-line-strong bg-surface/60 backdrop-blur-2xl lg:block">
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
            className="absolute inset-0 bg-black/65 backdrop-blur-sm"
          />
          <motion.div
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
            className="absolute inset-y-0 left-0 w-[min(280px,86vw)] border-r border-line-strong bg-surface/95 pt-safe backdrop-blur-2xl"
          >
            <SidebarContent onNavigate={onClose} />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

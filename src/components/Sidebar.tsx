import { NavLink } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Home,
  LayoutGrid,
  Wallet,
  BarChart3,
  Gift,
  User,
  Info,
  X,
} from "lucide-react";
import { Logo } from "./Logo";
import { cn } from "@/lib/format";
import { useStore } from "@/store/store";
import { sfx } from "@/lib/sound";
import { levelFromXp } from "@/data/achievements";

/**
 * Шесть разделов в двух группах вместо списка из десяти пунктов.
 * Всё «второе» (настройки, избранное, достижения) доступно из профиля
 * или шапки — сайдбар остаётся картой продукта, а не свалкой ссылок.
 */
const NAV: Array<{
  group: string;
  items: Array<{ to: string; label: string; icon: typeof Home; end?: boolean }>;
}> = [
  {
    group: "Играть",
    items: [
      { to: "/", label: "Главная", icon: Home, end: true },
      { to: "/games", label: "Игры", icon: LayoutGrid },
    ],
  },
  {
    group: "Аккаунт",
    items: [
      { to: "/wallet", label: "Кошелёк", icon: Wallet },
      { to: "/stats", label: "Статистика", icon: BarChart3 },
      { to: "/bonuses", label: "Бонусы", icon: Gift },
      { to: "/profile", label: "Профиль", icon: User },
    ],
  },
];

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const xp = useStore((s) => s.xp);
  const balance = useStore((s) => s.balance);
  const level = levelFromXp(xp);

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
            className="grid h-9 w-9 place-items-center rounded-sm text-text-3 hover:bg-raised hover:text-text-1 lg:hidden"
          >
            <X size={16} />
          </button>
        )}
      </div>

      <nav
        className="scrollbar-none flex-1 overflow-y-auto px-3 pb-4"
        aria-label="Основная навигация"
      >
        {NAV.map((section) => (
          <div key={section.group} className="mb-3">
            <p className="label px-3 pb-1.5 pt-2">{section.group}</p>
            <div className="space-y-0.5">
              {section.items.map((item) => {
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
                        "group relative flex items-center gap-3 rounded-sm px-3 py-2.5 text-body font-semibold transition-colors",
                        isActive
                          ? "bg-brand/10 text-text-1"
                          : "text-text-2 hover:bg-raised hover:text-text-1",
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-brand" />
                        )}
                        <Icon
                          size={17}
                          className={cn(
                            "shrink-0",
                            isActive
                              ? "text-brand"
                              : "text-text-3 group-hover:text-text-2",
                          )}
                        />
                        <span className="truncate">{item.label}</span>
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}

        {/* настройки и избранное живут в меню аватара, чтобы сайдбар держал 6 пунктов */}
        {/* прогресс уровня: единственный «мотивационный» блок в сайдбаре */}
        <div className="rounded-md border border-line-subtle bg-surface p-3.5">
          <div className="flex items-baseline justify-between">
            <span className="label">Уровень</span>
            <span className="num text-body font-bold text-text-1">
              {level.level}
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-raised">
            <div
              className="h-full rounded-full bg-brand"
              style={{ width: `${Math.max(3, level.progress * 100)}%` }}
            />
          </div>
          <p className="num mt-1.5 text-caption text-text-3">
            {level.current} / {level.needed} XP
          </p>
        </div>
      </nav>

      <div className="border-t border-line-subtle p-3">
        <div className="flex items-center gap-2 rounded-sm px-2 py-1.5 text-caption text-text-3">
          <Info size={13} className="shrink-0 text-text-3" />
          <span className="leading-snug">
            Демо-режим. Валюта виртуальная, баланс{" "}
            <span className="num text-text-2">{Math.round(balance)}</span>.
          </span>
        </div>
      </div>
    </div>
  );
}

export function Sidebar() {
  return (
    <aside className="sidebar fixed inset-y-0 left-0 z-40 hidden w-[248px] border-r border-line-subtle bg-surface lg:block">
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
            className="absolute inset-0 bg-base/80 backdrop-blur-md"
          />
          <motion.div
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
            className="absolute inset-y-0 left-0 w-[min(280px,86vw)] border-r border-line-subtle bg-surface pt-safe shadow-e3"
          >
            <SidebarContent onNavigate={onClose} />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

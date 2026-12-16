import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { Home, LayoutGrid, ScrollText, User, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/format";
import { sfx } from "@/lib/sound";

interface Tab {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

const TABS: Tab[] = [
  { to: "/", label: "Главная", icon: Home, end: true },
  { to: "/games", label: "Игры", icon: LayoutGrid },
  { to: "/history", label: "История", icon: ScrollText },
  { to: "/profile", label: "Профиль", icon: User },
];

export function BottomNav() {
  const location = useLocation();

  return (
    <nav
      aria-label="Нижняя навигация"
      className="tabbar fixed inset-x-0 bottom-0 z-[95] border-t border-white/[0.08] bg-[#141722]/95 lg:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-4 px-1">
        {TABS.map((tab) => {
          const active = tab.end
            ? location.pathname === tab.to
            : location.pathname.startsWith(tab.to) ||
              (tab.to === "/games" && location.pathname.startsWith("/game/"));
          return (
            <li key={tab.to} className="min-w-0">
              <Link
                to={tab.to}
                onClick={() => sfx.click()}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "tab-pill relative flex h-[var(--tabbar-h)] flex-col items-center justify-center gap-1 px-1",
                  active ? "text-[#F7B529]" : "text-[#949DB8] hover:text-white",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="tabbar-indicator"
                    transition={{ type: "spring", stiffness: 450, damping: 36 }}
                    className="absolute inset-x-5 top-0 h-[3px] rounded-b-full bg-[#F7B529] shadow-[0_0_12px_rgba(247,181,41,0.75)]"
                  />
                )}
                <tab.icon
                  size={20}
                  strokeWidth={active ? 2.4 : 1.9}
                  className="shrink-0"
                />
                <span
                  className={cn(
                    "max-w-full truncate text-[10.5px] leading-none",
                    active ? "font-bold" : "font-medium",
                  )}
                >
                  {tab.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { motion } from "framer-motion";
import { cn } from "@/lib/format";
import { sfx } from "@/lib/sound";

export interface AccountTab {
  to: string;
  label: string;
}

/**
 * Единый каркас раздела «Аккаунт»: заголовок, вкладки, контент.
 *
 * Статистика, история и достижения были тремя отдельными страницами с
 * одинаковой шапкой и своей навигацией. Теперь это вкладки одного раздела —
 * переключение без перезагрузки, но старые адреса (/stats, /history,
 * /achievements) продолжают работать как самостоятельные маршруты.
 */
export function AccountLayout({
  title,
  subtitle,
  tabs,
  active,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  tabs: AccountTab[];
  active: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-[1500px] px-3 pb-10 sm:px-5">
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-h2 font-bold tracking-tight text-text-1 sm:text-h1">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-body-sm text-text-2">{subtitle}</p>
          )}
        </div>
        {actions}
      </div>

      <nav
        aria-label="Вкладки аккаунта"
        className="scrollbar-none mt-4 flex gap-1 overflow-x-auto border-b border-line-subtle pb-px"
      >
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            onClick={() => sfx.click()}
            className={({ isActive }) =>
              cn(
                "relative shrink-0 px-3 py-2.5 text-body font-semibold transition-colors",
                isActive ? "text-text-1" : "text-text-3 hover:text-text-2",
              )
            }
          >
            {({ isActive }) => (
              <>
                {tab.label}
                {isActive && (
                  <motion.span
                    layoutId={`account-tab-${active}`}
                    className="absolute inset-x-2 -bottom-px h-[2px] rounded-full bg-brand"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-4">{children}</div>
    </div>
  );
}

/** Вкладки раздела — один источник для страниц и для тестов. */
export const ACCOUNT_TABS: AccountTab[] = [
  { to: "/stats", label: "Статистика" },
  { to: "/history", label: "История" },
  { to: "/achievements", label: "Достижения" },
];

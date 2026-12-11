import { Link, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Home, LayoutGrid, ScrollText, User, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/format'
import { sfx } from '@/lib/sound'

/** Разделы нижней панели: 4 главных экрана, доступные большим пальцем. */
interface Tab {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

const TABS: Tab[] = [
  { to: '/', label: 'Главная', icon: Home, end: true },
  { to: '/games', label: 'Игры', icon: LayoutGrid },
  { to: '/history', label: 'История', icon: ScrollText },
  { to: '/profile', label: 'Профиль', icon: User },
]

export function BottomNav() {
  const location = useLocation()

  return (
    <nav
      aria-label="Нижняя навигация"
      className="tabbar fixed inset-x-0 bottom-0 z-[95] border-t border-line-strong lg:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-4 px-1">
        {TABS.map((tab) => {
          // на страницах отдельных игр подсвечиваем раздел «Игры»
          const active = tab.end
            ? location.pathname === tab.to
            : location.pathname.startsWith(tab.to) ||
              (tab.to === '/games' && location.pathname.startsWith('/game/'))
          return (
            <li key={tab.to} className="min-w-0">
              <Link
                to={tab.to}
                onClick={() => sfx.click()}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'tab-pill relative flex h-[var(--tabbar-h)] flex-col items-center justify-center gap-1 rounded-xl px-1',
                  active ? 'text-brand' : 'text-text-2',
                )}
              >
                {active && (
                  <motion.span
                    layoutId="tabbar-indicator"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-x-2 top-0 h-[2.5px] rounded-full bg-brand shadow-[0_0_12px_rgb(var(--brand-rgb))]"
                  />
                )}
                <tab.icon
                  size={21}
                  strokeWidth={active ? 2.4 : 2}
                  fill={active && tab.end ? 'currentColor' : 'none'}
                  className="shrink-0"
                />
                <span
                  className={cn(
                    'max-w-full truncate text-caption leading-none',
                    active ? 'font-bold' : 'font-medium',
                  )}
                >
                  {tab.label}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

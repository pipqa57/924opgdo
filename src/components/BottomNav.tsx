import { Link, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Home, LayoutGrid, Wallet, User, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/format'
import { sfx } from '@/lib/sound'

/**
 * Пять разделов нижней панели: главное — под большим пальцем.
 * «Кошелёк» заменил «Историю»: деньги и операции нужны чаще, а история
 * теперь вкладка кошелька.
 */
interface Tab {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

const TABS: Tab[] = [
  { to: '/', label: 'Главная', icon: Home, end: true },
  { to: '/games', label: 'Игры', icon: LayoutGrid },
  { to: '/wallet', label: 'Кошелёк', icon: Wallet },
  { to: '/profile', label: 'Профиль', icon: User },
]

export function BottomNav() {
  const location = useLocation()

  return (
    <nav
      aria-label="Нижняя навигация"
      className="tabbar fixed inset-x-0 bottom-0 z-[95] border-t border-line-subtle bg-surface/95 backdrop-blur-md lg:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-4 px-1">
        {TABS.map((tab) => {
          // на страницах отдельных игр подсвечиваем раздел «Игры»
          /*
           * Подсветка идёт по «семейству» раздела: история и статистика —
           * части вкладок аккаунта, поэтому подсвечивают Кошелёк/Профиль.
           */
          const path = location.pathname
          const active = tab.end
            ? path === tab.to
            : path.startsWith(tab.to) ||
              (tab.to === '/games' && path.startsWith('/game/')) ||
              (tab.to === '/wallet' &&
                (path.startsWith('/bonuses') || path.startsWith('/history'))) ||
              (tab.to === '/profile' &&
                (path.startsWith('/stats') || path.startsWith('/achievements')))
          return (
            <li key={tab.to} className="min-w-0">
              <Link
                to={tab.to}
                onClick={() => sfx.click()}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'tab-pill relative flex h-[var(--tabbar-h)] flex-col items-center justify-center gap-1 rounded-sm px-1',
                  active ? 'text-brand' : 'text-text-3',
                )}
              >
                {active && (
                  <motion.span
                    layoutId="tabbar-indicator"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-x-3 top-0 h-[2px] rounded-full bg-brand"
                  />
                )}
                <tab.icon
                  size={21}
                  strokeWidth={active ? 2.4 : 2}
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

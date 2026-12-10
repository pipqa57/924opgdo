import { Link, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Home, LayoutGrid, ScrollText, User, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/format'
import { sfx } from '@/lib/sound'
import { useStore } from '@/store/store'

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

/**
 * AGENT 5 · Нижняя навигация (главный навигационный элемент на телефоне).
 * — зона тапа 64px + safe-area iPhone
 * — «таблетка» активного таба с плавным перетеканием (layoutId)
 * — бейдж непрочитанного бонуса на «Профиле» не нужен: бонус живёт на главной
 */
export function BottomNav() {
  const location = useLocation()
  const canClaim = useStore((s) => s.canClaimDaily())

  return (
    <nav
      aria-label="Нижняя навигация"
      className="tabbar fixed inset-x-0 bottom-0 z-[95] lg:hidden"
    >
      {/* верхняя световая кромка */}
      <div className="pointer-events-none absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
      <ul className="mx-auto grid max-w-lg grid-cols-4 px-2">
        {TABS.map((tab) => {
          // на страницах отдельных игр подсвечиваем раздел «Игры»
          const active = tab.end
            ? location.pathname === tab.to
            : location.pathname.startsWith(tab.to) ||
              (tab.to === '/games' && location.pathname.startsWith('/game/'))
          const showDot = tab.to === '/' && canClaim && !active
          return (
            <li key={tab.to} className="min-w-0">
              <Link
                to={tab.to}
                onClick={() => sfx.click()}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'tab-pill relative mx-auto flex h-[var(--tabbar-h)] w-full flex-col items-center justify-center gap-1 rounded-lg px-1',
                  active ? 'text-accent' : 'text-white/45',
                )}
              >
                {active && (
                  <motion.span
                    layoutId="tabbar-pill"
                    transition={{ type: 'spring', stiffness: 440, damping: 36 }}
                    className="absolute inset-x-2 inset-y-1.5 rounded-xl border border-accent/15 bg-accent/[0.09]"
                  />
                )}
                {active && (
                  <motion.span
                    layoutId="tabbar-indicator"
                    transition={{ type: 'spring', stiffness: 440, damping: 36 }}
                    className="absolute inset-x-6 top-0 h-[2.5px] rounded-full bg-accent shadow-[0_0_14px_var(--accent)]"
                  />
                )}
                <span className="relative">
                  <tab.icon
                    size={21}
                    strokeWidth={active ? 2.45 : 2}
                    fill={active && tab.end ? 'currentColor' : 'none'}
                    className="shrink-0"
                  />
                  {showDot && (
                    <span className="absolute -right-1 -top-0.5 grid h-2 w-2 place-items-center">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold-400 opacity-70" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-gold-400" />
                    </span>
                  )}
                </span>
                <span
                  className={cn(
                    'relative max-w-full truncate text-[10.5px] leading-none',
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

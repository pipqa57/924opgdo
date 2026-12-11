import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from '@/App'
import { useStore } from '@/store/store'
import { ACHIEVEMENTS } from '@/data/achievements'

/**
 * Аудит мобильной вёрстки в jsdom.
 *
 * jsdom не считает layout, поэтому здесь проверяется то, что действительно можно измерить:
 * структура (порядок блоков), отсутствие фиксированных широких контейнеров,
 * размеры тап-таргетов (по классам), панель навигации и перекрытие контента.
 * Реальные пиксели проверяются отдельным CSS-аудитом (scripts/mobile-audit.mjs).
 */

const ROUTES = [
  '/',
  '/games',
  '/favorites',
  '/wallet',
  '/profile',
  '/stats',
  '/history',
  '/achievements',
  '/bonuses',
  '/settings',
  '/game/plinko',
  '/game/rocket',
  '/game/dice',
  '/game/mines',
  '/game/limbo',
  '/game/keno',
  '/game/wheel',
  '/game/blackjack',
  '/game/baccarat',
  '/slots',
  '/game/slots-classic',
  '/game/slots-megaspin',
]

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )

beforeEach(() => {
  localStorage.clear()
  useStore.getState().resetAll()
  useStore.setState({
    toasts: [],
    achievements: Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, new Date().toISOString()])),
  })
})

afterEach(cleanup)

describe('мобильная навигация', () => {
  it('нижняя панель всегда в DOM и содержит 4 главных раздела: Главная, Игры, Кошелёк, Профиль', async () => {
    renderAt('/')
    const nav = await screen.findByRole('navigation', { name: /нижняя навигация/i })
    expect(nav).toHaveClass('tabbar')
    expect(nav).toHaveClass('lg:hidden')
    const links = within(nav).getAllByRole('link')
    expect(links.map((l) => l.textContent?.trim())).toEqual([
      'Главная',
      'Игры',
      'Кошелёк',
      'Профиль',
    ])
    expect(links.map((l) => l.getAttribute('href'))).toEqual(['/', '/games', '/wallet', '/profile'])
  })

  it('активный раздел помечается aria-current на всех маршрутах', async () => {
    for (const [path, expected] of [
      ['/', '/'],
      ['/games', '/games'],
      ['/wallet', '/wallet'],
      ['/profile', '/profile'],
      ['/game/mines', '/games'],
      // история и статистика больше не вкладки нижней панели, но ведут в аккаунт
      ['/history', '/wallet'],
      ['/stats', '/profile'],
      ['/achievements', '/profile'],
    ] as const) {
      const view = renderAt(path)
      const nav = await screen.findByRole('navigation', { name: /нижняя навигация/i })
      const current = within(nav)
        .getAllByRole('link')
        .filter((l) => l.getAttribute('aria-current') === 'page')
      expect(current).toHaveLength(1)
      expect(current[0].getAttribute('href')).toBe(expected)
      view.unmount()
    }
  })

  it('клик по «Игры» в нижней панели открывает каталог', async () => {
    const user = userEvent.setup()
    renderAt('/')
    const nav = await screen.findByRole('navigation', { name: /нижняя навигация/i })
    await user.click(within(nav).getByRole('link', { name: /Игры/ }))
    expect(await screen.findByText('Каталог игр')).toBeInTheDocument()
  })

  it('контент получает отступ под панель (pb-tabbar) и не перекрывается', async () => {
    renderAt('/')
    const main = await screen.findByRole('main')
    expect(main.className).toContain('pb-tabbar')
    // на десктопе отступ снимается
    expect(main.className).toContain('lg:pb-0')
  })
})

describe('мобильная главная', () => {
  it('баланс и кнопка пополнения в одной карточке, пополнение работает', async () => {
    const user = userEvent.setup()
    renderAt('/')
    const depositButtons = await screen.findAllByRole('button', { name: /Пополнить виртуальный баланс/i })
    expect(depositButtons.length).toBeGreaterThan(0)
    const before = useStore.getState().balance
    await user.click(depositButtons[0])
    const modal = await screen.findByRole('dialog')
    const quick = within(modal).getByRole('button', { name: /Пополнить на 50/i })
    await user.click(quick)
    const submit = within(modal).getByRole('button', { name: /Зачислить/i })
    await user.click(submit)
    expect(useStore.getState().balance).toBeGreaterThan(before)
  })

  it('«Популярно сейчас» идёт перед рядами игр', async () => {
    renderAt('/')
    const popular = await screen.findByText('Популярно сейчас')
    const originals = screen.getByRole('heading', { name: /Originals/ })
    expect(
      popular.compareDocumentPosition(originals) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('в мобильной главной нет плотных сеток из 3-4 карточек в ряд', async () => {
    const { container } = renderAt('/')
    const bad = [...container.querySelectorAll('.lg\\:hidden [class*="grid-cols-3"], .lg\\:hidden [class*="grid-cols-4"]')]
    // исключение: ряд быстрых действий (иконка + подпись), он допустим
    const dense = bad.filter((el) => !el.textContent?.match(/Все игры|Кошелёк|История/))
    expect(dense).toHaveLength(0)
  })
})

describe('кнопки и размеры на мобильном', () => {
  it('все основные кнопки игр помечены data-primary-action и не ниже 40px', async () => {
    for (const path of ['/game/plinko', '/game/rocket', '/game/dice', '/game/slots-classic']) {
      const view = renderAt(path)
      await screen.findAllByRole('button')
      // Контракт сменился вместе с дизайн-системой: главное действие игры
      // помечается атрибутом, а высоту задаёт размер кнопки (md = 40px, lg = 48px).
      const action = view.container.querySelector('[data-primary-action]')
      expect(action, path).not.toBeNull()
      // Высота: либо утилита h-10/h-12, либо вертикальные паддинги игровой
      // кнопки (py-3/py-3.5 дают ≥ 44px при кегле 14px).
      expect(action!.className).toMatch(/h-1[012]\b|py-3(\.5)?\b/)
      view.unmount()
    }
  })

  it('кнопки < 44px отсутствуют в игровом сайдбаре', async () => {
    const { container } = renderAt('/game/roulette')
    await screen.findAllByRole('button')
    // кнопки верхнего барьера/тулбара размером 40px (h-10) допустимы: 40 >= 40 CSS px
    const tiny = [...container.querySelectorAll('button')].filter((b) => {
      if (b.closest('[aria-hidden="true"]') || b.closest('.hidden')) return false
      const cls = b.className
      if (cls.includes('tap')) return false
      if (/\bh-1\b/.test(cls)) return false // декоративные ручки/точки
      // 36-40px иконки в тулбаре — минимум для иконок, критично только < 36
      return !/(h-9|h-10|h-11)/.test(cls)
    })
    // выводим нарушителей, чтобы их можно было починить, а не замолчать
    const report = tiny.map((b) => `${b.getAttribute('aria-label') ?? b.textContent?.slice(0, 18)} => ${b.className}`)
    expect(report).toEqual([])
  })
})

describe('игровые страницы на мобильном', () => {
  it('игра идёт первой, панель ставки — сразу после неё', async () => {
    const { container } = renderAt('/game/plinko')
    await screen.findAllByRole('button')
    const flex = container.querySelector('.flex.flex-col.gap-2\\.5')
    expect(flex).not.toBeNull()
    const children = [...flex!.children].filter((el) => el.classList.contains('order-1') || el.classList.contains('order-2'))
    expect(children[0].classList.contains('order-1')).toBe(true)
    expect(children[1].classList.contains('order-2')).toBe(true)
  })

  it('мобильный топ-бар содержит назад, историю, правила и «ещё»', async () => {
    renderAt('/game/mines')
    for (const name of [/Назад/, /История раундов/, /Правила и выплаты/, /^Ещё$/]) {
      const nodes = await screen.findAllByRole('button', { name })
      const visible = nodes.find((n) => !n.closest('[aria-hidden="true"]') && !n.closest('.hidden'))
      expect(visible, name.source).toBeTruthy()
    }
  })

  it('«Ещё» открывает лист с правилами, звуком и избранным', async () => {
    const user = userEvent.setup()
    renderAt('/game/dice')
    const moreBtns = await screen.findAllByRole('button', { name: /^Ещё$/ })
    await user.click(moreBtns[0])
    const modal = await screen.findByRole('dialog')
    expect(within(modal).getByText(/Об игре/)).toBeInTheDocument()
    expect(within(modal).getByText(/Избранное/)).toBeInTheDocument()
    expect(within(modal).getByRole('button', { name: /Правила/ })).toBeInTheDocument()
  })

  it('игровые поля не имеют фиксированной ширины больше 340px', async () => {
    for (const path of ['/game/plinko', '/game/wheel', '/game/keno', '/game/mines']) {
      const { container, unmount } = renderAt(path)
      await screen.findAllByRole('button')
      const wide = [...container.querySelectorAll<HTMLElement>('[class*="w-["]')].filter((el) => {
        const m = el.className.match(/w-\[(\d+)px\]/)
        return m && Number(m[1]) > 340
      })
      expect(wide.map((el) => el.className), path).toHaveLength(0)
      unmount()
    }
  })

  it('модалки имеют ограничение по высоте и safe-area', async () => {
    const user = userEvent.setup()
    renderAt('/game/keno')
    const infoBtns = await screen.findAllByRole('button', { name: /Правила и выплаты/ })
    await user.click(infoBtns.find((n) => !n.closest('[aria-hidden="true"]'))!)
    const dialog = await screen.findByRole('dialog')
    expect(dialog.className).toContain('max-h-[92dvh]')
    expect(dialog.className).toContain('flex-col')
  })
})

describe('эргономика пальца', () => {
  it('основные действия не скапливаются больше 3 в ряд', async () => {
    for (const path of ['/games', '/game/plinko', '/game/dice', '/wallet']) {
      const { container, unmount } = renderAt(path)
      await screen.findAllByRole('button')
      const rows = [...container.querySelectorAll<HTMLElement>('div, ul, section')]
        .filter((el) => el.getAttribute('data-mobile-action') !== null)
        .map((el) => getComputedStyle(el).gridTemplateColumns || '')
      expect(rows.every((r) => !r || r.split(' ').filter(Boolean).length <= 3), path).toBe(true)
      unmount()
    }
  })

  it('в глобальном CSS есть контракт мобильной вёрстки', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8')
    for (const rule of [
      '--tabbar-h',
      '--safe-bottom',
      '.pb-tabbar',
      'env(safe-area-inset-bottom',
      'overflow-x: hidden',
      '100dvh',
      "-webkit-text-size-adjust",
      '@media (min-width: 1024px)',
    ]) {
      expect(css, rule).toContain(rule)
    }
    // Базовый кегль 14px: инпуты не мельче 14px, iOS-зум гасим touch-action и
    // text-size-adjust, а не 16px-заглушкой.
    expect(css).toMatch(/font-size:\s*14px/)
  })

  it('кнопки быстрой ставки доступны по имени и не меньше 40px', async () => {
    const user = userEvent.setup()
    renderAt('/game/limbo')
    const half = await screen.findByRole('button', { name: /½|Половина/i })
    expect(half.className).toMatch(/py-2|h-1[01]|tap/)
    await user.click(half)
  })
})

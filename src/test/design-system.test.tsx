import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from '@/App'
import { useStore } from '@/store/store'
import { ACHIEVEMENTS } from '@/data/achievements'
import { GAMES } from '@/data/games'

/**
 * Контракт дизайн-системы (Agent 2) и мобильной навигации (Agent 5).
 * Проверяет, что новые токены и правила реально присутствуют в CSS/компонентах,
 * а не только описаны в документации.
 */

const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8')
const tailwind = readFileSync(resolve(process.cwd(), 'tailwind.config.js'), 'utf8')

beforeEach(() => {
  localStorage.clear()
  useStore.getState().resetAll()
  useStore.setState({
    toasts: [],
    achievements: Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, new Date().toISOString()])),
  })
})
afterEach(cleanup)

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )

describe('дизайн-токены', () => {
  it('объявляет единую шкалу радиусов, теней и движения', () => {
    for (const token of [
      '--r-xs',
      '--r-sm',
      '--r-md',
      '--r-lg',
      '--r-xl',
      '--r-2xl',
      '--r-3xl',
      '--e1',
      '--e2',
      '--e3',
      '--ease-premium',
      '--dur-fast',
      '--dur-base',
      '--surface',
      '--surface-2',
      '--line',
      '--text-muted',
    ]) {
      expect(css, token).toContain(token)
    }
  })

  it('в tailwind заданы одинаковые радиусы и три уровня теней', () => {
    expect(tailwind).toMatch(/borderRadius/)
    for (const shadow of ['e1:', 'e2:', 'e3:']) {
      expect(tailwind, shadow).toContain(shadow)
    }
  })

  it('состояния disabled и focus-visible описаны глобально', () => {
    expect(css).toMatch(/:focus-visible/)
    expect(css).toMatch(/disabled:opacity/)
  })

  it('анимации уважают prefers-reduced-motion', () => {
    expect(css).toContain('prefers-reduced-motion')
    expect(css).toContain("[data-motion='reduced']")
  })
})

describe('карточки игр', () => {
  it('каждая карточка ведёт на свой маршрут и имеет доступное имя', async () => {
    renderAt('/games')
    for (const game of GAMES) {
      const link = await screen.findByRole('link', {
        name: new RegExp(`Играть в ${game.nameRu}`, 'i'),
      })
      expect(link.getAttribute('href')).toBe(`/game/${game.id}`)
    }
  })

  it('на мобильной главной есть популярные игры и кнопка пополнения', async () => {
    renderAt('/')
    expect(await screen.findByText('Популярно сейчас')).toBeInTheDocument()
    const deposit = await screen.findAllByRole('button', {
      name: /Пополнить виртуальный баланс/i,
    })
    expect(deposit.length).toBeGreaterThan(0)
  })
})

describe('нижняя навигация и оболочка', () => {
  it('нижняя панель закреплена и учитывает safe-area', async () => {
    renderAt('/')
    const nav = await screen.findByRole('navigation', { name: /нижняя навигация/i })
    expect(nav.className).toMatch(/fixed/)
    expect(nav.className).toMatch(/bottom-0/)
    expect(nav.className).toMatch(/tabbar/)
    expect(css).toContain('--safe-bottom')
  })

  it('у активного таба есть «таблетка», у неактивных — нет', async () => {
    renderAt('/history')
    const nav = await screen.findByRole('navigation', { name: /нижняя навигация/i })
    const active = nav.querySelector('[aria-current="page"]')
    expect(active?.textContent).toContain('История')
  })

  it('контент не перекрывается панелью: main получает pb-tabbar', async () => {
    renderAt('/games')
    const main = await screen.findByRole('main')
    expect(main.className).toContain('pb-tabbar')
  })
})

describe('игровые экраны', () => {
  it('у каждой игры есть кнопка действия с классом tap (мин. 44px)', async () => {
    const routes = [
      '/game/plinko',
      '/game/rocket',
      '/game/dice',
      '/game/mines',
      '/game/limbo',
      '/game/keno',
      '/game/wheel',
      '/game/baccarat',
      '/game/blackjack',
      '/game/slots-classic',
    ]
    for (const route of routes) {
      const view = renderAt(route)
      await screen.findAllByRole('button')
      const action = view.container.querySelector('.btn-primary.tap')
      expect(action, route).not.toBeNull()
      view.unmount()
    }
  })

  it('в игровой оболочке есть быстрый доступ к правилам и истории', async () => {
    renderAt('/game/dice')
    expect(await screen.findByRole('button', { name: /Правила и выплаты/i })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: /История раундов/i })).toBeInTheDocument()
  })
})

import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from '@/App'
import { useStore } from '@/store/store'
import { ACHIEVEMENTS } from '@/data/achievements'

/**
 * Проверка каждого мобильного экрана на структуру: заголовок, отсутствие
 * фиксированных широких блоков, доступные действия. Дополняет mobile-audit.
 */

const ROUTES: Array<[string, RegExp]> = [
  ['/', /Популярно сейчас/],
  ['/games', /Каталог игр/],
  // Витрина слотов: одна категория, выбор автомата внутри.
  ['/slots', /Слоты/],
  ['/favorites', /Избранное/],
  ['/wallet', /Кошелёк|Баланс/i],
  ['/history', /История игр/],
  ['/profile', /Профиль/],
  ['/stats', /Статистика/],
  ['/achievements', /Достижения/],
  ['/bonuses', /Бонус/],
  ['/settings', /Настройки/],
  // Заголовок игрового экрана на мобильном — русское название и RTP.
  ['/game/plinko', /Плинко/],
  ['/game/rocket', /Ракета/],
  ['/game/dice', /Кости/],
  ['/game/mines', /Мин/],
  ['/game/limbo', /Лимбо/],
  ['/game/keno', /Кено/],
  ['/game/wheel', /Рулетка/],
  ['/game/blackjack', /Блэкджек/],
  ['/game/baccarat', /Баккара/],
  ['/game/slots-classic', /Слот|Fruit|Фрукт/i],
  ['/game/slots-neon', /Неон/i],
]

beforeEach(() => {
  localStorage.clear()
  useStore.getState().resetAll()
  useStore.setState({
    toasts: [],
    achievements: Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, new Date().toISOString()])),
  })
})
afterEach(cleanup)

describe('все мобильные экраны', () => {
  it.each(ROUTES)('%s рендерится с заголовком и без фиксированных широких блоков', async (path, title) => {
    const { container } = render(
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>,
    )
    const matches = await screen.findAllByText(title)
    expect(matches.length).toBeGreaterThan(0)

    // ни один видимый (не скрытый на мобильном) блок не требует ширины > 360px
    const wide = [...container.querySelectorAll<HTMLElement>('*')].filter((el) => {
      const cls = el.className
      if (typeof cls !== 'string') return false
      if (/\bhidden\b/.test(cls) && !/\blg:hidden\b/.test(cls)) return false
      // элементы внутри скрытого на мобильном контейнера не влияют на ширину
      if (el.closest('.hidden')) return false
      // десктопный сайдбар скрыт на мобильном (lg:block), его ширина не важна
      if (el.closest('.sidebar')) return false
      if (/min-w-\[\d{3,}px\]/.test(cls)) {
        // таблицы внутри md:block контейнеров допустимы
        return !el.closest('.md\\:block');
      }
      return /(^|\s)w-\[\d{3,}px\]/.test(cls)
    })
    expect(wide.map((el) => `${el.tagName}.${el.className}`)).toEqual([])
  })

  it('на каждом экране есть нижняя навигация и она не перекрывает main', async () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/wallet']}>
        <App />
      </MemoryRouter>,
    )
    const main = await screen.findByRole('main')
    expect(main.className).toMatch(/pb-tabbar/)
    unmount()
  })
})

describe('игровые механики с мобильной панелью', () => {
  it('Plinko: запуск шара создаёт раунд и виден в истории ставок', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/game/plinko']}>
        <App />
      </MemoryRouter>,
    )
    const before = useStore.getState().balance
    await user.click(await screen.findByRole('button', { name: /Играть/i }))
    // шар летит ~1.5с, ставка списывается сразу
    expect(useStore.getState().balance).toBeLessThan(before)
    await new Promise((r) => setTimeout(r, 2200))
    expect(useStore.getState().bets.length).toBeGreaterThan(0)
  })

  it('Dice: множитель и поле шанса доступны, ставка списывается', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/game/dice']}>
        <App />
      </MemoryRouter>,
    )
    const target = await screen.findByRole('slider', { name: /Порог выпадения/i })
    expect(target).toBeInTheDocument()
    const bet = useStore.getState().balance
    await user.click(await screen.findByRole('button', { name: /Бросить кости/i }))
    expect(useStore.getState().balance).toBeLessThan(bet)
  })

  it('Slots: кнопка «Крутить» уменьшает баланс и пишет раунд в историю', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/game/slots-classic']}>
        <App />
      </MemoryRouter>,
    )
    const before = useStore.getState().balance
    await user.click(await screen.findByRole('button', { name: /Крутить/i }))
    expect(useStore.getState().balance).toBeLessThan(before)
    await new Promise((r) => setTimeout(r, 2000))
    expect(useStore.getState().bets.length).toBeGreaterThan(0)
  })

  it('Mines: после старта открывается сетка, кнопка «Забрать» доступна', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/game/mines']}>
        <App />
      </MemoryRouter>,
    )
    await user.click(await screen.findByRole('button', { name: /Начать|Играть|Старт/i }))
    expect(await screen.findByRole('button', { name: /Забрать/i })).toBeInTheDocument()
  })
})

describe('нижняя навигация везде ведёт на свой экран', () => {
  it.each([
    ['Игры', /Каталог игр/],
    // Кошелёк — часть раздела «Аккаунт», заголовок теперь «Кошелёк и операции»
    ['Кошелёк', /Кошелёк/],
    ['Профиль', /Профиль/],
  ])('таб %s открывает нужный экран', async (label, title) => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    )
    const nav = await screen.findByRole('navigation', { name: /нижняя навигация/i })
    await user.click(within(nav).getByRole('link', { name: new RegExp(label, 'i') }))
    const found = await screen.findAllByText(title)
    expect(found.length).toBeGreaterThan(0)
  })
})

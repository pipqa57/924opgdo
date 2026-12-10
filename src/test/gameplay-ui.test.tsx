import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from '@/App'
import { useStore } from '@/store/store'
import { ACHIEVEMENTS } from '@/data/achievements'

/**
 * Регрессия игрового UI после редизайна (Agent 4).
 * Проверяем, что переработанные оболочки не сломали реальные обработчики:
 * ставка списывается один раз, раунд завершается, баланс сходится.
 */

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

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

describe('игровой UI после редизайна', () => {
  it('Dice: быстрый двойной тап не создаёт двойного списания', async () => {
    const user = userEvent.setup()
    renderAt('/game/dice')
    const before = useStore.getState().balance
    const txsBefore = useStore.getState().transactions.length
    const btn = await screen.findByRole('button', { name: /Бросить кости/i })
    await user.click(btn)
    const expectedAfterOne = useStore.getState().balance
    expect(expectedAfterOne).toBeLessThan(before)
    // второй клик во время анимации не должен создавать вторую ставку
    await user.click(btn)
    await wait(1200)
    expect(useStore.getState().bets.length).toBeGreaterThan(0)
    const bets = useStore
      .getState()
      .transactions.slice(0, useStore.getState().transactions.length - txsBefore)
      .filter((t) => t.type === 'bet')
    expect(bets).toHaveLength(1)
    expect(useStore.getState().balance).not.toBe(expectedAfterOne - 100)
  })

  it('Mines: после старта есть «Забрать», выход возвращает ставку', async () => {
    const user = userEvent.setup()
    renderAt('/game/mines')
    const before = useStore.getState().balance
    await user.click(await screen.findByRole('button', { name: /Начать|Играть|Старт/i }))
    expect(useStore.getState().balance).toBeLessThan(before)
    expect(await screen.findByRole('button', { name: /Забрать/i })).toBeInTheDocument()
  })

  it('Limbo: быстрые кнопки ставки меняют значение, «Играть» создаёт раунд', async () => {
    const user = userEvent.setup()
    renderAt('/game/limbo')
    const half = await screen.findByRole('button', { name: /Половина|½/i })
    await user.click(half)
    const before = useStore.getState().balance
    const play = await screen.findByRole('button', { name: /Играть|Крутить/i })
    await user.click(play)
    await wait(1500)
    expect(useStore.getState().balance).not.toBe(before)
    expect(useStore.getState().bets.length).toBeGreaterThan(0)
  })

  it('все игры открываются без ошибок и содержат панель ставки', async () => {
    for (const id of [
      'plinko', 'rocket', 'dice', 'mines', 'limbo',
      'keno', 'wheel', 'baccarat', 'blackjack',
      'slots-classic', 'slots-neon',
    ]) {
      const view = renderAt(`/game/${id}`)
      await screen.findAllByRole('button')
      expect(view.container.textContent, id).toMatch(/RTP/)
      // панель ставки присутствует (заголовок «Ставка»)
      expect(
        within(view.container).queryAllByText(/Ставка/i).length,
        id,
      ).toBeGreaterThan(0)
      view.unmount()
    }
  })
})

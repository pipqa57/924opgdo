# LUMEN · План редизайна (Team Lead / Agent 1)

## Аудит
- React 18 + TS + Vite + Tailwind + Framer Motion + Zustand. 60 файлов в `src`.
- Общий каркас: `App.tsx` → `Sidebar` (≥lg) + `Header` + `<main>` + `BottomNav` (<lg) + `Toasts`.
- Главная: две реализации — `HomePage` (десктоп) и `MobileHome` (до 1024px).
- Игры: 12 экранов, единый каркас `GameShell` + `BetPanel`, общий `startBet/finishBet/refundBet`.
- Стили: `src/index.css` (536 строк) + `tailwind.config.js`; дизайн-токены частично в CSS-переменных.
- Тесты: 129 (структура, мобильный аудит, математика, кошелёк, устойчивость).

## Разделение ответственности
| Агент | Зона | Файлы |
|---|---|---|
| 1 Team Lead | каркас, интеграция, QA | `App.tsx`, `Sidebar.tsx`, тесты, сборка |
| 2 Design System | токены, примитивы | `tailwind.config.js`, `index.css`, `components/ui.tsx` |
| 3 Homepage | главная | `pages/HomePage.tsx`, `components/MobileHome.tsx`, `GameCard.tsx`, `GameArt.tsx` |
| 4 Game UI | игровые экраны | `features/games/GameShell.tsx`, `BetPanel.tsx`, точечно `*/…Game.tsx` |
| 5 Mobile UX | навигация, страницы | `BottomNav.tsx`, `Header.tsx`, `pages/*` |
| 6 Motion | анимации | `App.tsx`, `ui.tsx`, `Toasts.tsx`, `GameCard.tsx` |

## Правила
1. Бизнес-логика стора и ставок не меняется (`startBet/finishBet/refundBet`).
2. Все тексты-якоря, на которые опираются тесты, сохраняются.
3. Единые токены: радиусы 10/14/18/24/32, тени 3 уровней, один акцент.
4. Интерактив ≥ 44×44, safe-area, отсутствие горизонтального скролла.
5. Каждый этап заканчивается `typecheck` + `test` + `build`.

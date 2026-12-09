# Как открыть LUMEN с телефона (публичная ссылка)

Сайт — статическое приложение (React + Vite). Ему нужен только любой HTTPS-хостинг.
Ниже — три пути; все проверены сборкой `BASE_URL=/<репозиторий>/ npm run build` (см. `npm run build:pages`).

---

## Вариант A. GitHub Pages (репозиторий должен быть публичным)

1. Сделайте репозиторий публичным: **Settings → General → Danger Zone → Change visibility → Public**
   (Pages на бесплатном плане работает только для публичных репозиториев).
2. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
3. Смерджьте ветку `arena/a1a6121b-924opgdo` в `main` (workflow `.github/workflows/deploy-pages.yml`
   запускается на push в `main`; можно и вручную — вкладка **Actions → Deploy to GitHub Pages → Run workflow**).
4. Через 1–2 минуты сайт откроется по адресу:
   **https://pipqa57.github.io/924opgdo/**
   (точный адрес покажет сам workflow в поле `page_url`).

Что уже учтено, чтобы Pages работал без правок:

- `base` в `vite.config.ts` берётся из `BASE_URL`, workflow подставляет `/<имя-репозитория>/`;
- ассеты, манифест и иконки подключены относительными путями;
- `dist/404.html` = копия `index.html` → прямые ссылки вида `/game/mines` не дают 404;
- `.nojekyll` отключает обработку Jekyll.

> Если позже переименуете репозиторий — ничего менять не надо: имя подставляется автоматически.

---

## Вариант B. Netlify Drop — деплой без репозитория, прямо с телефона

1. Скачайте из репозитория файл **`lumen-site.zip`** (готов к публикации; для Netlify соберите с базой `/`:
   `npm run build` и заархивируйте содержимое `dist/`).
2. Откройте на телефоне **app.netlify.com/drop**.
3. Перетащите zip (или выберите файл) → получите ссылку вида
   **https://lumen-xyz123.netlify.app** — открывается на любом телефоне.
4. В настройках сайта можно сменить имя на короткое, например `lumen-casino.netlify.app`.

`netlify.toml` уже лежит в репозитории: команда сборки, папка `dist`, SPA-редирект и кеширование настроены.

---

## Вариант C. Vercel

1. **vercel.com → Add New → Project → Import Git Repository** (можно прямо с телефона).
2. Framework preset определится как **Vite**; `vercel.json` уже задаёт сборку, `dist` и rewrite на `index.html`.
3. Получите ссылку `https://<проект>.vercel.app`.

---

## Установка на домашний экран

После открытия ссылки:

- **Android / Chrome:** меню ⋮ → «Установить приложение» (или кнопка в **Настройки → Приложение**);
- **iPhone / Safari:** «Поделиться» → **«На экран Домой»**.

Приложение откроется без адресной строки, со своей иконкой, и запомнит прогресс (localStorage).

---

## Проверка сборки перед публикацией

```bash
npm ci
npx tsc -p tsconfig.app.json --noEmit   # типы
npx vitest run                          # 83 теста
npm run build                           # обычная сборка (base '/')
npm run build:pages                     # сборка для GitHub Pages (+ 404.html, .nojekyll)
```

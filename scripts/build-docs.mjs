/**
 * Готовит docs/ для GitHub Pages (Source: Deploy from a branch, папка /docs).
 *
 * Зачем: при публикации «из ветки/корня» GitHub Pages отдаёт исходный index.html
 * со ссылкой на /src/main.tsx — браузер не умеет исполнять TSX, получается чёрный экран.
 * Поэтому в docs/ кладётся уже собранное приложение, а все пути делаются относительными,
 * чтобы сайт работал и в подкаталоге /<repo>/, и в корне домена.
 */
import { readFileSync, writeFileSync, copyFileSync, existsSync } from 'node:fs'
import { execSync } from 'node:child_process'

const repo = process.env.GITHUB_REPO || '924opgdo'
const out = 'docs'

console.log(`→ сборка (base /${repo}/)`)
execSync(`BASE_URL=/${repo}/ npx vite build --outDir ${out} --emptyOutDir`, { stdio: 'inherit' })

const raw = readFileSync(`${out}/index.html`, 'utf8')
const script = raw.match(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/)
const mods = [...raw.matchAll(/<link rel="modulepreload"[^>]*href="([^"]+)"/g)].map((m) => m[1])
const css = [...raw.matchAll(/<link rel="stylesheet" crossorigin href="([^"]+)"/g)].map((m) => m[1])
if (!script) throw new Error('не найден собранный entry-скрипт')

const rel = (url) => './' + url.replace(`/${repo}/`, '').replace(/^\//, '')
const fontHref =
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Manrope:wght@600;700;800&family=JetBrains+Mono:wght@500;700&display=swap'

const page = `<!doctype html>
<html lang="ru" class="dark">
  <head>
    <meta charset="UTF-8" />
    <!-- база нужна и для относительных ассетов, и для BrowserRouter на прямых ссылках (/game/mines) -->
    <base href="/${repo}/" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5, viewport-fit=cover" />
    <meta name="theme-color" content="#101210" />
    <meta name="color-scheme" content="dark" />
    <meta name="description" content="LUMEN — виртуальное казино-симулятор: 15 игровых режимов на виртуальные монеты. Без реальных денег." />
    <title>LUMEN · Виртуальное казино</title>
    <link rel="icon" type="image/svg+xml" href="./favicon.svg" />
    <link rel="icon" type="image/png" sizes="192x192" href="./icon-192.png" />
    <link rel="apple-touch-icon" href="./apple-touch-icon.png" />
    <link rel="manifest" href="./manifest.webmanifest" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="LUMEN" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="${fontHref}" rel="stylesheet" />
    <!--
      Готовая сборка LUMEN для GitHub Pages.
      Все пути относительные — работает и в подкаталоге /${repo}/, и в корне домена.
      Пересобрать: npm run build:docs
    -->
    <script type="module" crossorigin src="${rel(script[1])}"></script>
${mods.map((m) => `    <link rel="modulepreload" crossorigin href="${rel(m)}" />`).join('\n')}
${css.map((c) => `    <link rel="stylesheet" crossorigin href="${rel(c)}" />`).join('\n')}
    <style>
      html, body { margin: 0; min-height: 100%; background: #101210; color: #fff; }
      .boot-warn {
        max-width: 460px; margin: 18vh auto; padding: 24px; border-radius: 18px;
        border: 1px solid rgba(255, 255, 255, 0.09); background: rgba(255, 255, 255, 0.04);
        font: 15px/1.55 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      }
      .boot-warn h1 { margin: 0 0 10px; font-size: 19px; }
      .boot-warn p, .boot-warn li { color: rgba(255, 255, 255, 0.62); }
      .boot-warn ol { padding-left: 18px; margin: 10px 0 16px; }
      .boot-btn {
        display: inline-block; padding: 11px 18px; border-radius: 12px; font-weight: 700;
        color: #04120c; text-decoration: none; background: linear-gradient(180deg, #6ee7b7, #10b981);
      }
      .boot-hint { font-size: 12px; color: rgba(255, 255, 255, 0.3); word-break: break-all; }
    </style>
  </head>
  <body>
    <noscript>
      <div class="boot-warn">Для работы LUMEN нужен JavaScript — включите его в настройках браузера.</div>
    </noscript>
    <div id="root"></div>
    <script>
      /* 1. Убираем возможный старый service worker и его кеш — из-за него
            на телефоне мог оставаться «чёрный экран» от предыдущей сборки. */
      (function () {
        var KEY = 'lumen.cache-reset.v3'
        try {
          if ('serviceWorker' in navigator) {
            navigator.serviceWorker.getRegistrations().then(function (regs) {
              // приложение больше не использует SW: снимаем все регистрации на этом домене
              regs.forEach(function (r) { r.unregister() })
            }).catch(function () {})
          }
          if (window.caches && !localStorage.getItem(KEY)) {
            caches.keys().then(function (keys) {
              return Promise.all(keys.map(function (k) { return caches.delete(k) }))
            }).then(function () { localStorage.setItem(KEY, '1') }).catch(function () {})
          }
        } catch (e) {}
      })()

      /* 2. Если приложение не смонтировалось за 6 секунд — показываем понятную
            ошибку вместо пустого чёрного экрана. */
      setTimeout(function () {
        var root = document.getElementById('root')
        if (root && root.childElementCount === 0) {
          root.innerHTML =
            '<div class="boot-warn">' +
            '<h1>Не удалось загрузить приложение</h1>' +
            '<p>Скорее всего, браузер держит в кеше старую версию страницы.</p>' +
            '<ol>' +
            '<li>Нажмите кнопку ниже — это обойдёт кеш.</li>' +
            '<li>Если не помогло, откройте ссылку в режиме инкогнито.</li>' +
            '</ol>' +
            '<p><a class="boot-btn" href="' + location.pathname + '?v=' + Date.now() + '">Перезагрузить без кеша</a></p>' +
            '<p class="boot-hint">Адрес: ' + location.href + '</p>' +
            '</div>'
        }
      }, 6000)
    </script>
  </body>
</html>
`

writeFileSync(`${out}/index.html`, page)
writeFileSync(`${out}/404.html`, page) // SPA-роутинг: любой путь отдаёт приложение
writeFileSync(`${out}/.nojekyll`, '')

console.log(`✓ docs готов: ${rel(script[1])}`)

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
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="theme-color" content="#060908" />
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
  </head>
  <body>
    <div id="root"></div>
    <script>
      if ('serviceWorker' in navigator && location.protocol === 'https:') {
        window.addEventListener('load', function () {
          navigator.serviceWorker.register(new URL('sw.js', document.baseURI).pathname).catch(function () {})
        })
      }
    </script>
  </body>
</html>
`

writeFileSync(`${out}/index.html`, page)
writeFileSync(`${out}/404.html`, page) // SPA-роутинг: любой путь отдаёт приложение
writeFileSync(`${out}/.nojekyll`, '')
if (!existsSync(`${out}/sw.js`)) copyFileSync('public/sw.js', `${out}/sw.js`)

console.log(`✓ docs готов: ${rel(script[1])}`)

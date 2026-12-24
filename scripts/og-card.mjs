// Renders the social cards (1200x630, the size link previews use) and the PNG icons, with the site's own
// fonts and portrait. Run after changing the name, title, portrait or public/favicon.svg: node scripts/og-card.mjs
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const publicDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../public')

const types = { '.woff2': 'font/woff2', '.webp': 'image/webp', '.svg': 'image/svg+xml' }

// Inlined as data URLs: a page set with setContent cannot load file:// fonts or images.
const file = name => `data:${types[path.extname(name)]};base64,${fs.readFileSync(path.join(publicDir, name)).toString('base64')}`

const cards = [
  { out: 'og-card.jpg', dir: 'ltr', lang: 'en', name: 'Saif<br>Aljanahi', line: 'Lead software engineer in Al-Najaf, Iraq' },
  { out: 'og-card-ar.jpg', dir: 'rtl', lang: 'ar', name: 'سيف<br>الجناحي', line: 'قائد هندسة برمجيات في النجف بالعراق' },
]

const face = (family, weight, name) => `@font-face { font-family: '${family}'; font-weight: ${weight}; src: url('${file(`fonts/${name}`)}'); }`

const html = card => `<!doctype html><html lang="${card.lang}" dir="${card.dir}"><head><meta charset="utf-8"><style>
${face('Kufam', 600, 'kufam-600.woff2')}
${face('Noto Kufi Arabic', 600, 'noto-kufi-arabic-600.woff2')}
${face('Inter', '400 600', 'inter-400-600.woff2')}
${face('Vazirmatn', '400 600', 'vazirmatn-400-600.woff2')}
* { box-sizing: border-box; margin: 0; }
body { position: relative; width: 1200px; height: 630px; overflow: hidden; background: linear-gradient(#121c37, #131d2e); color: #f4f1e8; font-family: 'Inter', 'Vazirmatn', sans-serif; }
.copy { position: absolute; inset-block: 0; inset-inline-start: 72px; z-index: 1; display: flex; flex-direction: column; justify-content: center; }
h1 { font-family: 'Kufam', 'Noto Kufi Arabic', sans-serif; font-weight: 600; font-size: ${card.lang === 'ar' ? 104 : 136}px; line-height: ${card.lang === 'ar' ? 1.4 : .94}; letter-spacing: ${card.lang === 'ar' ? 0 : '-.02em'}; }
p { margin-top: ${card.lang === 'ar' ? 20 : 36}px; font-size: 27px; color: #dfe3ec; }
.site { margin-top: 40px; font-weight: 600; font-size: 28px; color: #ffd27a; direction: ltr; text-align: ${card.dir === 'rtl' ? 'right' : 'left'}; }
img { position: absolute; bottom: 0; inset-inline-end: 0; width: 620px; height: 630px; object-fit: cover; -webkit-mask-image: linear-gradient(to ${card.dir === 'rtl' ? 'left' : 'right'}, transparent 2%, #000 34%); }
</style></head><body>
<img src="${file('../src/assets/portrait-800.webp')}" alt="">
<div class="copy"><h1>${card.name}</h1><p>${card.line}</p><p class="site">1saif.me</p></div>
</body></html>`

const browser = await chromium.launch({ channel: 'chrome' })

const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })

for (const card of cards) {
  await page.setContent(html(card), { waitUntil: 'load' })
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: path.join(publicDir, card.out), type: 'jpeg', quality: 86 })
  console.log('wrote', card.out)
}

// sj.png is the logo in the feeds. iOS rounds the corners of the touch icon itself, so there the tile fills the square.
const icons = [['favicon-16x16.png', 16], ['favicon-32x32.png', 32], ['favicon.png', 64], ['sj.png', 256], ['apple-touch-icon.png', 180]]

for (const [out, size] of icons) {
  const touch = size === 180
  await page.setContent(`<!doctype html><style>*{margin:0}div{width:${size}px;height:${size}px${touch ? ';background:#121c37' : ''}}img{display:block;width:${size}px;height:${size}px}</style><div><img src="${file('favicon.svg')}"></div>`, { waitUntil: 'load' })
  await page.locator('div').screenshot({ path: path.join(publicDir, out), omitBackground: !touch })
  console.log('wrote', out)
}

await browser.close()

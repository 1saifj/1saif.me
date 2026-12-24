// Renders the social cards (1200x630, the size link previews use) and the PNG icons. A card is the first screen of the
// built home page, so it always looks like the site. Run after a change of the opening or of public/favicon.svg:
// npm run build && node scripts/og-card.mjs
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')

const read = name => fs.readFileSync(path.join(root, name))

const dataUrl = (type, name) => `data:${type};base64,${read(name).toString('base64')}`

// The card is the letter at full size with the name on its teeth: large type survives the small size of a preview.
// s, p, a and f are the measures of .sign in index.html, for a letter of 1132 x 562 px.
const [s, p, a, f] = [73, 176.5, 33.6, 129.8]

const style = `.notebook-header, .opening ~ *, main > * ~ *, .statement, .opening-links { display: none; }
.opening { position: relative; display: block; height: 630px; padding: 34px; }
.poster { width: 1132px; height: 562px; }
.opening h1 { position: absolute; left: ${34 + 3 * p}px; bottom: ${34 + 3 * s + a + f}px; margin: 0 0 -.02em -.06em; font-size: 107px; white-space: nowrap; }
html[dir='rtl'] .opening h1 { left: auto; right: 34px; margin-bottom: .24em; font-size: 96px; }
.opening-role { position: absolute; left: 34px; bottom: 34px; width: 20ch; font-size: 32px; line-height: 1.3; }
html[dir='rtl'] .opening-role { left: auto; right: 34px; }
.opening::after { position: absolute; right: 34px; bottom: 34px; content: '1saif.me'; font: 500 32px/1.3 var(--font-text); }
html[dir='rtl'] .opening::after { right: auto; left: 34px; }`

// A page set with setContent cannot load fonts by address, so they travel inside it.
const card = name => read(`dist/${name}`).toString()
  .replace(/<script[\s\S]*?<\/script>/g, '')
  .replace(/\/fonts\/[\w-]+\.woff2/g, font => dataUrl('font/woff2', `public${font}`))
  .replace('</head>', `<style>${style}</style></head>`)

const browser = await chromium.launch({ channel: 'chrome' })

const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: 'light', reducedMotion: 'reduce' })

for (const [from, out] of [['index.html', 'og-card.jpg'], ['ar.html', 'og-card-ar.jpg']]) {
  await page.setContent(card(from), { waitUntil: 'load' })
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: path.join(root, 'public', out), type: 'jpeg', quality: 90 })
  console.log('wrote', out)
}

// sj.png is the logo in the feeds.
const icons = [['favicon-16x16.png', 16], ['favicon-32x32.png', 32], ['favicon.png', 64], ['sj.png', 256], ['apple-touch-icon.png', 180]]

for (const [out, size] of icons) {
  await page.setContent(`<!doctype html><style>*{margin:0}img{display:block;width:${size}px;height:${size}px}</style><img src="${dataUrl('image/svg+xml', 'public/favicon.svg')}" alt="">`, { waitUntil: 'load' })
  await page.locator('img').screenshot({ path: path.join(root, 'public', out) })
  console.log('wrote', out)
}

await browser.close()

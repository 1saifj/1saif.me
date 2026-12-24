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

// A page set with setContent cannot load fonts by address, so they travel inside it. Large type survives the small size of a preview.
const card = name => read(`dist/${name}`).toString()
  .replace(/<script[\s\S]*?<\/script>/g, '')
  .replace(/\/fonts\/[\w-]+\.woff2/g, font => dataUrl('font/woff2', `public${font}`))
  .replace('</head>', '<style>.notebook-header, .opening ~ *, main > * ~ * { display: none; } .poster > :is(.poster-role, .poster-links) { font-size: 32px; line-height: 1.3; } .poster-links > * { display: none; } .poster-links::after { content: "1saif.me"; }</style></head>')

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

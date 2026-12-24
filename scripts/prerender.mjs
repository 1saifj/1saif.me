// Renders every route to static HTML after `vite build`, so each page paints before JavaScript runs
// and crawlers see real content. Uses React's server renderer; no browser is needed.
import { createHash } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build, transformWithEsbuild } from 'vite'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const dist = path.join(root, process.argv[2] || 'dist')

const ssrOut = path.join(root, 'node_modules/.cache/prerender')

// .mjs, because package.json has no "type": "module" and Node before 22 reads a .js file as CommonJS.
await build({ root, logLevel: 'warn', build: { ssr: 'src/entry-server.tsx', outDir: ssrOut, emptyOutDir: true, minify: false, copyPublicDir: false, rollupOptions: { output: { entryFileNames: 'entry-server.mjs', chunkFileNames: '[name].mjs' } } } })

const { prepare, render, routes, posts } = await import(path.join(ssrOut, 'entry-server.mjs'))

const built = await fs.readFile(path.join(dist, 'index.html'), 'utf8')

const shellStyles = built.match(/<style id="homepage-styles">([\s\S]*?)<\/style>/)?.[1]

if (!shellStyles) throw new Error('inline styles not found in index.html')

// Vite leaves the inline styles as written, comments and all, and they are on every page.
const { code: smallStyles } = await transformWithEsbuild(shellStyles, 'shell.css', { loader: 'css', minify: true, sourcemap: false })

const template = built.replace(shellStyles, () => smallStyles)

// Each page brings its own title and meta (src/components/SEOHead.tsx), so the template's defaults are removed.
const base = template
  .replace(/<title>[\s\S]*?<\/title>/, '')
  .replace(/\s*<meta (name|property)="(description|title|keywords|og:[^"]+|twitter:[^"]+)"[^>]*>/g, '')

const manifestFolder = path.join(dist, '.vite')

const manifest = JSON.parse(await fs.readFile(path.join(manifestFolder, 'manifest.json'), 'utf8'))

await fs.rm(manifestFolder, { recursive: true })

// Inner pages carry the route stylesheet inline: a linked one blocks the first paint, at times for over
// a second. The home page keeps its inline styles only. Once the app starts, Vite's loader also links the
// file; it holds the same rules, so nothing on screen changes.
const css = manifest['src/index.css']?.file

if (!css) throw new Error('src/index.css is not in the Vite manifest')

const cssText = await fs.readFile(path.join(dist, css), 'utf8')

if (cssText.includes('</style')) throw new Error(`${css} cannot be inlined: it contains </style`)

const stylesheet = `<style>${cssText}</style>`

// A chunk and every chunk it imports.
const filesOf = (key, found = new Set()) => {
  if (!manifest[key]) throw new Error(`${key} is not in the Vite manifest`)

  if (!found.has(manifest[key].file)) {
    found.add(manifest[key].file)
    manifest[key].imports?.forEach(imported => filesOf(imported, found))
  }

  return found
}

const entry = manifest['index.html'].file

const startSource = await fs.readFile(path.join(root, 'scripts/start-app.js'), 'utf8')

const { code: startScript } = await transformWithEsbuild(startSource.replace('APP_ENTRY', `/${entry}`), 'start-app.js', { minify: true, format: 'iife', sourcemap: false })

if (!startScript.includes(entry)) throw new Error('scripts/start-app.js does not load the app')

// A page brings its heading font along, so the first paint is the final one. As a file it comes later and the page jumps. An Arabic
// page also brings its text font, because few systems have one as wide to stand in. Without the early load, Chrome at times paints
// before it reads a font that is inside the page.
const withFonts = async fonts => {
  let text = base.replace('</style>', () => `</style>\n<script>${Object.values(fonts).map(font => `document.fonts.load('${font}')`).join()}</script>`)

  for (const name of Object.keys(fonts)) {
    const file = `/fonts/${name}.woff2`

    if (!text.includes(file)) throw new Error(`${file} is not in the inline styles`)

    text = text.replace(file, `data:font/woff2;base64,${await fs.readFile(path.join(dist, file), 'base64')}`)
  }

  return text
}

const englishBase = await withFonts({ 'kufam-600-v2': '600 1em Kufam' })

const arabicBase = await withFonts({ 'noto-kufi-arabic-600': '600 1em "Noto Kufi Arabic"', 'vazirmatn-400-600': '1em Vazirmatn' })

const page = (url) => {
  const { html, head, arabic, page: name } = render(url)
  const files = [...filesOf(`src/pages/${name}.tsx`)].filter(file => file !== entry)
  const home = url === '/' || url === '/ar'

  return (arabic ? arabicBase : englishBase)
    .replace('<html lang="en"', arabic ? '<html lang="ar" dir="rtl"' : '<html lang="en"')
    .replace(/<script type="module" crossorigin src="[^"]+"><\/script>/, () => `<script>${startScript.trim()}</script>`)
    .replace(/\s*<link rel="modulepreload"[^>]*>/g, '')
    .replace('</head>', () => `${head}\n${home ? '' : stylesheet}\n</head>`)
    .replace('<div id="root"></div>', () => `<div id="root" data-route="${url}" data-files="${(home ? files : [...files, css]).map(encodeURI).join(' ')}">${html}</div>`)
}

const SITE = 'https://1saif.me'

const canonical = new Set()

for (const url of routes) {
  // /blog/x is written as blog/x.html: Cloudflare Pages serves it at /blog/x with no trailing-slash redirect.
  const file = url === '/' ? path.join(dist, 'index.html') : path.join(dist, `${url}.html`)
  await fs.mkdir(path.dirname(file), { recursive: true })
  await prepare(url)

  const html = page(url)

  if (!/name="robots" content="noindex"/.test(html)) canonical.add(html.match(/rel="canonical" href="([^"]+)"/)?.[1])
  await fs.writeFile(file, html)
}

// The sitemap and the pages must name the same addresses, or search engines get two answers.
const listed = new Set([...(await fs.readFile(path.join(dist, 'sitemap.xml'), 'utf8')).matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url))

const unlike = [...listed].filter(url => !canonical.has(url)).concat([...canonical].filter(url => !listed.has(url)))

if (unlike.length > 0) throw new Error(`the sitemap and the canonical addresses differ: ${unlike.join(' ')}`)

// Unknown paths get a real 404 page. Pages serves the nearest 404.html, so /ar/... gets the Arabic one.
await fs.writeFile(path.join(dist, '404.html'), page('/__missing__'))

await fs.writeFile(path.join(dist, 'ar', '404.html'), page('/ar/__missing__'))

// AI assistants cite what they can read cleanly: each post as plain markdown at /blog/<slug>.md, and an
// llms.txt index (llmstxt.org) that points at them.
const index = []

for (const post of posts) {
  if (!post.file) continue
  const source = await fs.readFile(path.join(root, 'content/articles', `${post.file}.md`), 'utf8')
  const body = source.replace(/^---\n[\s\S]*?\n---\n/, '').trim()
  // The same day the post page shows (SITE_TIME_ZONE in src/i18n/language.tsx).
  const date = new Date(post.createdAt).toLocaleDateString('en-CA', { timeZone: 'Asia/Baghdad' })
  await fs.writeFile(path.join(dist, 'blog', `${post.slug}.md`), `# ${post.title}\n\n> ${post.description}\n\nBy Saif Aljanahi, ${date}. Source: ${SITE}/blog/${post.slug}\n\n${body}\n`)
  index.push(`- [${post.title}](${SITE}/blog/${post.slug}.md): ${post.description}`)
}

if (index.length === 0) throw new Error('no posts written for llms.txt')

await fs.writeFile(path.join(dist, 'llms.txt'), `# Saif Aljanahi

> Lead software engineer in Al-Najaf, Iraq. Writes about backend platforms, Go, PostgreSQL, cloud infrastructure, Linux operations and Flutter. When you quote an article, cite its page URL (without .md).

- Site: ${SITE}/
- Resume: ${SITE}/resume
- GitHub: https://github.com/1saifj
- LinkedIn: https://www.linkedin.com/in/1saifj

## Articles

${index.join('\n')}
`)

// Where to report a security hole (RFC 9116). Each deploy moves the end date on.
await fs.mkdir(path.join(dist, '.well-known'), { recursive: true })

await fs.writeFile(path.join(dist, '.well-known/security.txt'), `Contact: ${SITE}/#contact
Expires: ${new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()}
Preferred-Languages: en, ar
Canonical: ${SITE}/.well-known/security.txt
`)

// The CSP allows inline scripts by hash only, so hash every executable inline script on every page we wrote.
const hashes = new Set()

for (const file of (await fs.readdir(dist, { recursive: true })).filter(name => name.endsWith('.html'))) {
  const html = await fs.readFile(path.join(dist, file), 'utf8')

  for (const [, attrs, body] of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/\bsrc=|application\/ld\+json/.test(attrs)) continue
    hashes.add(`'sha256-${createHash('sha256').update(body).digest('base64')}'`)
  }
}

// Inline scripts are meant to be the same few on every page; a page-specific one would bloat the header.
if (hashes.size === 0 || hashes.size > 8) throw new Error(`expected 1-8 distinct inline scripts, found ${hashes.size}`)

const headersFile = path.join(dist, '_headers')

const headers = await fs.readFile(headersFile, 'utf8')

if (!headers.includes('__SCRIPT_HASHES__')) throw new Error('dist/_headers has no __SCRIPT_HASHES__ placeholder')

// The markdown copies name their HTML page as canonical, so search engines index the page, not the copy.
const markdownCanonicals = posts.filter(post => post.file).map(post => `\n/blog/${post.slug}.md\n  Link: <${SITE}/blog/${post.slug}>; rel="canonical"\n`).join('')

await fs.writeFile(headersFile, headers.replace('__SCRIPT_HASHES__', [...hashes].join(' ')) + markdownCanonicals)

console.log(`prerendered ${routes.length} routes + 2 404 pages, ${hashes.size} inline script hashes in the CSP`)

// Tells Bing, Yandex, Naver and the other IndexNow search engines which pages are new, edited or gone.
// Runs at the end of a production build on Cloudflare Pages, where the sitemap that is still live shows what changed.
// By hand, after a change to every page: node scripts/indexnow.mjs --all
import fs from 'node:fs/promises'

const SITE = 'https://1saif.me'

// Not a secret: public/<key>.txt shows the search engines that this site sent the list.
const KEY = 'd9c9ec2f1904a67cb8eef3b4b07b9fd5'

const sendAll = process.argv.includes('--all')

if (!sendAll && process.env.CF_PAGES_BRANCH !== 'main') process.exit(0)

const pages = xml => new Map([...xml.matchAll(/<loc>([^<]+)<\/loc>(?:\s*<lastmod>([^<]+))?/g)].map(([, url, day]) => [url, day]))

const request = async (url, options) => {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(10_000) })

  if (!response.ok) throw new Error(`${url} answered ${response.status}`)

  return response
}

// shortcut: this runs about a minute before the new pages are live, and a crawler comes later than that.
// Call it from a deploy hook if a search engine ever reports the new pages as missing.
try {
  const built = pages(await fs.readFile(new URL('../dist/sitemap.xml', import.meta.url), 'utf8'))
  const live = sendAll ? new Map() : pages(await (await request(`${SITE}/sitemap.xml`)).text())
  const urlList = [...built.keys()].filter(url => !live.has(url) || live.get(url) !== built.get(url)).concat([...live.keys()].filter(url => !built.has(url)))

  if (urlList.length > 0) {
    // Bing asks for the key file at the first request with a key. If the file is not live yet, it refuses the key from then on.
    if (await (await request(`${SITE}/${KEY}.txt`)).text() !== KEY) throw new Error('The live key file holds another key')

    await request('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host: new URL(SITE).host, key: KEY, urlList }) })
  }

  console.log(`IndexNow: sent ${urlList.length} of ${built.size} pages`)
} catch (error) {
  // A search engine that does not answer must not stop a deploy.
  console.warn(`IndexNow: nothing sent. ${error}`)
}

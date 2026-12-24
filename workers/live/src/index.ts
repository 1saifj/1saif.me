// Pictures of the public sites on the project pages, taken again all day, so a project shows its site as it is now.

interface ScreenshotOptions {
  url: string
  viewport: { width: number; height: number; deviceScaleFactor: number; isMobile?: boolean; hasTouch?: boolean }
  setExtraHTTPHeaders: { 'Accept-Language': string }
  gotoOptions: { waitUntil: 'networkidle2'; timeout: number }
  scrollPage: boolean
  waitForSelector: { selector: string; visible: true; timeout: number }
  addStyleTag: { content: string }[]
  screenshotOptions: { type: 'webp'; quality: number; captureBeyondViewport: boolean; clip: { x: number; y: number; width: number; height: number } }
}

interface Browser {
  quickAction(action: 'screenshot', options: ScreenshotOptions): Promise<Response>
}

interface Taken {
  at: number
}

interface Pictures {
  put(name: string, picture: ArrayBuffer, options: { metadata: Taken }): Promise<void>
  getWithMetadata(name: string, type: 'arrayBuffer'): Promise<{ value: ArrayBuffer | null; metadata: Taken | null }>
}

interface Context {
  passThroughOnException(): void
}

export interface Env {
  BROWSER: Browser
  PICTURES: Pictures
}

// `ready` is what only a finished page has, so an error page or a half-loaded one is never kept. `tall` is the height of the
// desktop picture: 720 is one screen, and what is below that comes into view while the reader scrolls (.show-picture in index.html).
const sites = [
  { name: 'wusool', url: { en: 'https://wusool.to/en', ar: 'https://wusool.to/ar' }, ready: 'input[type="email"]', tall: 720 },
  // The jobs come from an API after the page has loaded. The site picks its language from the header.
  { name: 'kufa-grad-tracking', url: { en: 'https://grads.uokufa.edu.iq/en', ar: 'https://grads.uokufa.edu.iq/' }, ready: 'body:has(a[href*="/jobs/"]):not(:has(.bg-skeleton))', tall: 1400 },
]

export const shots = sites.flatMap(({ name, url, ready, tall }) => (['en', 'ar'] as const).flatMap(language => [
  { file: `${name}-${language}.webp`, url: url[language], language, ready, viewport: { width: 1280, height: 720, deviceScaleFactor: 1.5 }, tall },
  { file: `${name}-${language}-phone.webp`, url: url[language], language, ready, viewport: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, tall: 1150 },
]))

// The cron in wrangler.jsonc.
const EVERY = 15 * 60 * 1000

// An empty page is about 5 KB.
const MIN_BYTES = 20_000

export default {
  async fetch(request: Request, env: Env, ctx: Context): Promise<Response> {
    // Without a picture, and after a fault, Pages answers with the copy in public/live.
    ctx.passThroughOnException()

    const file = new URL(request.url).pathname.replace('/live/', '')
    const { value, metadata } = shots.some(shot => shot.file === file) ? await env.PICTURES.getWithMetadata(file, 'arrayBuffer') : { value: null, metadata: null }

    if (!value || !metadata) return fetch(request)

    const etag = `"${metadata.at}"`
    const headers = { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=600', 'X-Content-Type-Options': 'nosniff', ETag: etag, 'Last-Modified': new Date(metadata.at).toUTCString() }

    return request.headers.get('If-None-Match')?.includes(etag) ? new Response(null, { status: 304, headers }) : new Response(value, { headers })
  },

  // One picture a run: the Free plan allows one every 10 seconds, and 10 browser minutes a day.
  async scheduled({ scheduledTime }: { scheduledTime: number }, env: Env): Promise<void> {
    const { file, url, language, ready, viewport, tall } = shots[Math.floor(scheduledTime / EVERY) % shots.length]

    const response = await env.BROWSER.quickAction('screenshot', {
      url,
      viewport,
      setExtraHTTPHeaders: { 'Accept-Language': language },
      gotoOptions: { waitUntil: 'networkidle2', timeout: 30_000 },
      // Sections that appear on scroll are in the picture too.
      scrollPage: true,
      waitForSelector: { selector: ready, visible: true, timeout: 20_000 },
      // The jobs platform's empty scrollbar strip and its feedback button.
      addStyleTag: [{ content: 'html { scrollbar-gutter: auto !important; } .feedback-fab { display: none !important; }' }],
      screenshotOptions: { type: 'webp', quality: 50, captureBeyondViewport: true, clip: { x: 0, y: 0, width: viewport.width, height: tall } },
    })

    const picture = await response.arrayBuffer()

    // The last good picture stays, and the run shows as failed in the Worker's cron events.
    if (!response.ok || picture.byteLength < MIN_BYTES) throw new Error(`${file}: ${response.status}, ${picture.byteLength} bytes`)

    await env.PICTURES.put(file, picture, { metadata: { at: scheduledTime } })
  },
}

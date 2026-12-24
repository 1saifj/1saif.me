import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let beacon = vi.fn<(url: string, data: string) => boolean>(() => true)

const sentPaths = () => beacon.mock.calls.map(([, data]) => JSON.parse(data).path)

const sent = (index: number) => JSON.parse(beacon.mock.calls[index][1])

function setVisibility(value: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', { value, configurable: true })
  document.dispatchEvent(new Event('visibilitychange'))
}

const hide = () => setVisibility('hidden')

// jsdom has no layout, so the scroll position and page height are set by hand.
function scrollTo(top: number, height: number) {
  Object.defineProperty(window, 'scrollY', { value: top, configurable: true })
  Object.defineProperty(document.documentElement, 'scrollHeight', { value: height, configurable: true })
  window.dispatchEvent(new Event('scroll'))
}

// What a second reads as on the page's clock.
const clock = () => vi.spyOn(performance, 'now').mockReturnValue(0)

const click = (html: string, init: MouseEventInit = {}, type = 'click') => {
  document.body.innerHTML = html
  // jsdom cannot open a link.
  document.body.addEventListener(type, event => event.preventDefault(), { once: true })
  document.body.querySelector('[data-hit]')?.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, ...init }))
}

const times = (count: number, type: string) => { for (let index = 0; index < count; index += 1) window.dispatchEvent(new Event(type)) }

const scriptError = (message: string, filename: string) => window.dispatchEvent(new ErrorEvent('error', { message, filename, lineno: 1, colno: 42 }))

let added = new AbortController()

// Module state (the open page view) is per import, so each test gets a fresh copy.
async function start() {
  vi.resetModules()
  const insights = await import('./insights')

  insights.startInsights()

  return insights
}

beforeEach(() => {
  beacon = vi.fn<(url: string, data: string) => boolean>(() => true)
  added = new AbortController()

  // Every listener a copy adds goes after its test, so it does not answer the events of the next one.
  for (const target of [window, document]) {
    const add = target.addEventListener.bind(target)

    vi.spyOn(target, 'addEventListener').mockImplementation((type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions) => add(type, listener, { capture: options === true, ...Object(options), signal: added.signal }))
  }

  vi.stubEnv('VITE_INSIGHTS', '1')
  vi.stubGlobal('PerformanceObserver', Object.assign(class {}, { supportedEntryTypes: [] }))
  Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true })
  Object.defineProperty(navigator, 'webdriver', { value: false, configurable: true })
  Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true })
  Object.defineProperty(document, 'referrer', { value: '', configurable: true })
  window.history.replaceState(null, '', '/a')
})

afterEach(() => {
  added.abort()
  document.body.innerHTML = ''
  scrollTo(0, 0)
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('insights', () => {
  it('sends one beacon per page view, even when the tab is hidden twice', async () => {
    await start()
    hide()
    hide()

    expect(sentPaths()).toEqual(['/a'])
    expect(beacon.mock.calls[0][0]).toBe('/api/read')
  })

  it('sends a later beacon of the same view only for something new', async () => {
    const now = clock()
    const { mark } = await start()

    const visit = (seconds: number) => {
      setVisibility('visible')
      now.mockReturnValue(performance.now() + seconds * 1000)
      hide()
    }

    visit(30)
    visit(3)
    expect(beacon).toHaveBeenCalledTimes(1)
    // The three seconds that were too short count now.
    visit(12)
    mark('message')
    visit(1)
    visit(1)

    expect(beacon.mock.calls.map((_, index) => sent(index)).map(({ path, again, entry, seconds, marks }) => ({ path, again, entry, seconds, marks }))).toEqual([
      { path: '/a', again: false, entry: true, seconds: 30, marks: '' },
      { path: '/a', again: true, entry: true, seconds: 15, marks: '' },
      { path: '/a', again: true, entry: true, seconds: 1, marks: 'message' },
    ])
  })

  it.each([
    ['nothing', () => {}, ''],
    ['one click, which a bot can do too', () => click('<p data-hit></p>'), ''],
    ['four pointer moves', () => times(4, 'pointermove'), ''],
    ['five key presses and pointer moves', () => { times(2, 'keydown'); times(3, 'pointermove') }, 'move'],
    ['a touch', () => times(1, 'touchstart'), 'touch'],
    ['a scroll', () => scrollTo(10, 2000), 'scroll'],
  ])('sends the signs of a person after %s', async (_, act, marks) => {
    await start()
    act()
    hide()

    expect(sent(0).marks).toBe(marks)
  })

  it('keeps the signs of a person for the next page in the tab, but not what was done on the last one', async () => {
    const { pageView, mark } = await start()

    times(1, 'touchstart')
    mark('email')
    pageView('/b')
    hide()

    expect([sent(0).marks, sent(1).marks]).toEqual(['touch,email', 'touch'])
  })

  it.each([
    ['email', '<a href="mailto:hello@1saif.me"><b data-hit>Email</b></a>'],
    ['email', '<div class="contact-email"><button data-hit>Copy</button></div>'],
    ['cv', '<a data-hit href="/cv.html">CV</a>'],
    ['linkedin', '<a data-hit href="https://www.linkedin.com/in/1saifj/">LinkedIn</a>'],
    ['github', '<a data-hit href="https://github.com/1saifj">GitHub</a>'],
    ['project', '<a data-hit href="https://github.com/1saifj/relayrook">Source</a>'],
    ['project', '<section id="work"><a data-hit target="_blank" href="https://wusool.to/en">Visit</a></section>'],
    ['project', '<header class="project-head"><p class="opening-links"><a data-hit target="_blank" href="https://wusool.to/en">Visit</a></p></header>'],
    ['code', '<button class="copy-button" data-hit>Copy</button>'],
    ['share', '<button class="post-share" data-hit>Share</button>'],
    ['feed', '<a data-hit href="/rss.xml">RSS</a>'],
    ['', '<a data-hit href="https://github.com/octocat">Another account</a>'],
    ['', '<section id="work"><a data-hit href="/project/x">A page of this site</a></section>'],
  ])('records %s', async (marks, html) => {
    await start()
    click(html)
    hide()

    expect(sent(0).marks).toBe(marks)
  })

  it('records a link that the middle button opens in a new tab, but not a right click', async () => {
    await start()
    click('<a data-hit href="/cv.html">CV</a>', { button: 2 }, 'auxclick')
    hide()
    setVisibility('visible')
    click('<a data-hit href="/cv.html">CV</a>', { button: 1 }, 'auxclick')
    hide()

    expect([sent(0).marks, sent(1).marks]).toEqual(['', 'cv'])
  })

  it('records that a search was used, never its words', async () => {
    await start()
    document.body.innerHTML = '<input type="search" value="secret">'
    document.body.firstElementChild?.dispatchEvent(new Event('input', { bubbles: true }))
    hide()

    expect(sent(0).marks).toBe('search')
    expect(beacon.mock.calls[0][1]).not.toContain('secret')
  })

  it("sends the first error in the site's own code, without quoted text or a query", async () => {
    await start()
    scriptError('Uncaught Error: from an extension', 'chrome-extension://abc/content.js')
    scriptError('Uncaught SyntaxError: "hello wor"... is not JSON at https://1saif.me/a?q=secret now', `${location.origin}/assets/js/index-B1x_9.js`)
    scriptError('Uncaught Error: a later one', `${location.origin}/assets/js/index-B1x_9.js`)
    hide()

    expect(sent(0).error).toBe('Uncaught SyntaxError: …... is not JSON at https://1saif.me/a… now (index-B1x_9.js:1:42)')
  })

  it("sends a rejected promise of the site's own code", async () => {
    const reject = (reason: Error) => window.dispatchEvent(Object.assign(new Event('unhandledrejection'), { reason }))

    await start()
    reject(Object.assign(new Error('elsewhere'), { stack: 'Error: elsewhere at https://cdn.example/x.js:1:1' }))
    reject(Object.assign(new TypeError('x is undefined'), { stack: 'TypeError: x is undefined\n    at a (https://1saif.me/assets/js/BlogPost-C2.js:3:7)\n    at b (https://1saif.me/assets/js/index-D4.js:1:1)' }))
    hide()

    expect(sent(0).error).toBe('TypeError: x is undefined (BlogPost-C2.js:3:7)')
  })

  // The Worker refuses a beacon over 2,048 characters, and the view would be lost.
  it('stays under the size limit of the Worker at its longest', async () => {
    const long = 'x'.repeat(300)

    Object.defineProperty(document, 'referrer', { value: `https://${'x'.repeat(60)}.example/${long}`, configurable: true })
    window.history.replaceState(null, '', `/${'x'.repeat(199)}?utm_source=${long}&utm_medium=${long}&utm_campaign=${long}&utm_content=${long}&${long}=1`)
    const { mark } = await start()

    scrollTo(10, 2000)
    times(1, 'touchstart')
    times(5, 'keydown')

    for (const name of ['missing', 'message', 'email', 'cv', 'linkedin', 'github', 'project', 'code', 'share', 'feed', 'search']) mark(name)

    scriptError(long, `${location.origin}/assets/js/${long}.js`)
    hide()

    expect(sent(0).error).toHaveLength(120 + 60 + 3)
    expect(beacon.mock.calls[0][1].length).toBeLessThan(1_600)
  })

  it('sends the old page when the route changes, then the new one when hidden', async () => {
    const { pageView } = await start()

    pageView('/a')
    pageView('/b')
    hide()

    expect(sentPaths()).toEqual(['/a', '/b'])
  })

  it('sends the referrer origin only', async () => {
    Object.defineProperty(document, 'referrer', { value: 'https://www.google.com/search?q=saif', configurable: true })
    await start()
    hide()

    expect(JSON.parse(beacon.mock.calls[0][1]).ref).toBe('https://www.google.com')
  })

  it('sends where the visit came from with the first page view only, and never a parameter value', async () => {
    Object.defineProperty(document, 'referrer', { value: 'https://www.google.com/search?q=saif', configurable: true })
    window.history.replaceState(null, '', '/a?utm_source=Newsletter&utm_medium=email&utm_content=Post_01&gclid=SECRET')
    const { pageView } = await start()

    pageView('/b')
    hide()

    expect(sent(0)).toMatchObject({ entry: true, ref: 'https://www.google.com', source: 'Newsletter', medium: 'email', campaign: '', content: 'Post_01', keys: 'utm_source,utm_medium,utm_content,gclid' })
    expect(beacon.mock.calls[0][1]).not.toContain('SECRET')
    expect(sent(1)).not.toHaveProperty('entry')
    expect(sent(1)).not.toHaveProperty('ref')
  })

  it('does not count a first page opened from the site itself as an entry', async () => {
    Object.defineProperty(document, 'referrer', { value: `${location.origin}/blog`, configurable: true })
    await start()
    hide()

    expect(sent(0).entry).toBe(false)
  })

  it('sends the visible time and how far the page was read', async () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(0)

    await start()
    scrollTo(732, 2000)
    now.mockReturnValue(12_400)
    hide()

    // 732 px scrolled plus jsdom's 768 px window is 1500 of 2000 px.
    expect(sent(0)).toMatchObject({ seconds: 12, scroll: 75 })
  })

  it('measures a post to the end of its text', async () => {
    await start()
    document.body.innerHTML = '<article class="article-content"></article>'
    vi.spyOn(document.body.firstElementChild!, 'getBoundingClientRect').mockImplementation(() => new DOMRect(0, 200 - scrollY, 600, 2800))
    scrollTo(732, 9000)
    setVisibility('hidden')
    setVisibility('visible')
    scrollTo(5000, 9000)
    hide()

    // The text ends 3000 px down the page: 1500 px is half of it, and the comments after it add nothing.
    expect([sent(0).scroll, sent(1).scroll]).toEqual([50, 100])
  })

  it('counts only the time the page was visible', async () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(0)

    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
    await start()
    now.mockReturnValue(5_000)
    setVisibility('visible')
    now.mockReturnValue(9_000)
    hide()

    expect(sent(0).seconds).toBe(4)
  })

  it('counts a browser that sends Do Not Track and Global Privacy Control', async () => {
    Object.defineProperty(navigator, 'doNotTrack', { value: '1', configurable: true })
    Object.defineProperty(navigator, 'globalPrivacyControl', { value: true, configurable: true })
    await start()
    hide()

    expect(sentPaths()).toEqual(['/a'])
  })

  it('sends nothing from an automated browser', async () => {
    Object.defineProperty(navigator, 'webdriver', { value: true, configurable: true })
    const { pageView } = await start()

    pageView('/b')
    hide()

    expect(beacon).not.toHaveBeenCalled()
  })
})

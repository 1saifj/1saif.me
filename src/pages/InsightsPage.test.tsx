import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { publishedBlogs } from '../data/blogs'
import { LanguageProvider, type Language } from '../i18n/language'
import { createSlugFromTitle } from '../utils/slugUtils'
import { InsightsPage } from './InsightsPage'

// React reads this flag to allow act() outside a test renderer.
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const [post] = publishedBlogs

const slug = createSlugFromTitle(post.title)

const TODAY = '2026-10-30'

const at = (day: string) => Date.parse(`${day}T09:00:00Z`)

const PLAIN = { visit: 0, person: 1, day: TODAY, channel: 'direct', marks: 0, page: '/', hour: 9, entry: 1, source: '', campaign: '', content: '', country: 'IQ', language: 'en', device: 'mobile', browser: 'Safari', os: 'iOS', views: 1, seconds: 0, scroll: null, lcp: null, inp: null, cls: null, ttfb: null, error: '' }

const comment = (id: number, userId: number, login: string) => ({ id, slug, body: `Comment ${id}`, createdAt: at(TODAY) - id, hidden: 0, replyTo: null, userId, login, name: null, blocked: 0 })

// Three visitors in the last 30 days, one of them automated, and one visitor in the 30 days before.
const report = {
  today: TODAY,
  marks: ['scroll', 'cv', 'missing'],
  columns: Object.keys(PLAIN),
  rows: [
    { seconds: 40, lcp: 2600 },
    { page: `/blog/${slug}`, entry: 0, seconds: 50, marks: 0b11, scroll: 100 },
    { visit: 1, day: '2026-10-29', channel: 'search', source: 'google.com', country: 'DE', device: 'desktop', page: `/blog/${slug}`, scroll: 25 },
    { visit: 2, person: 0, country: 'T1' },
    { visit: 3, day: '2026-09-01', country: 'DE' },
  ].map(row => Object.values({ ...PLAIN, ...row })),
  likes: [[slug, at('2026-10-20')], [slug, at('2026-09-20')], ['another-post', at('2026-10-20')]],
  comments: [[slug, at(TODAY)]],
  latest: [comment(1, 7, 'huda-example'), comment(2, 7, 'huda-example'), comment(3, 8, 'tom-example')],
}

let root: Root

let container: HTMLDivElement

let search: string

let goBack: () => void

const Address = () => {
  const navigate = useNavigate()

  search = useLocation().search
  goBack = () => navigate(-1)

  return null
}

async function show(reply: () => Response, { language = 'en', path = '/insights' }: { language?: Language; path?: string } = {}) {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => reply())

  vi.stubGlobal('fetch', fetch)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)

  await act(async () => {
    root.render(
      <MemoryRouter initialEntries={[path]}>
        <LanguageProvider language={language}><InsightsPage /></LanguageProvider>
        <Address />
      </MemoryRouter>,
    )
  })

  return fetch
}

const ready = () => Response.json(report)

const click = (element: Element | null | undefined) => act(async () => element?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })))

const named = (name: string, scope: ParentNode = container) => [...scope.querySelectorAll('a, button')].find(element => element.textContent === name || element.getAttribute('aria-label') === name)

const row = (name: string) => [...container.querySelectorAll('.activity-row')].find(element => element.querySelector('.activity-name')?.textContent === name)

const figures = () => Object.fromEntries([...container.querySelectorAll('.activity-figures > div')].map(line => [line.querySelector('dt')?.textContent, line.querySelector('dd')?.textContent]))

beforeEach(() => {
  vi.stubGlobal('scrollBy', vi.fn())
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  vi.unstubAllGlobals()
})

describe('InsightsPage', () => {
  it('shows the last 30 days against the 30 days before', async () => {
    await show(ready)
    expect(figures()).toEqual({ Visitors: '2▲ up 100%', Views: '3▲ up 200%', 'Time per visitor': '45s', Engaged: '50%', Likes: '2▲ up 100%', Comments: '1' })
    expect(row(post.title)?.textContent).toBe(`${post.title}Visitors 2Time 25sTo the end 50%Likes 1Comments 1`)
    expect(row('Home')?.textContent).toBe('HomeVisitors 1Time 40s')
    expect(container.textContent).toContain('Show automated visits (1)')
  })

  it('counts a range and a filter without another request', async () => {
    const fetch = await show(ready)

    await click(row('Germany'))
    expect(search).toBe('?country=DE')
    expect(figures()).toMatchObject({ Visitors: '1' })
    expect(row('Germany')?.getAttribute('aria-current')).toBe('true')

    await click(named('90 days'))
    expect(search).toBe('?days=90&country=DE')
    expect(figures()).toMatchObject({ Visitors: '2' })

    await click(named('Remove: Germany'))
    expect(figures()).toMatchObject({ Visitors: '3' })

    await click(named('Show automated visits (1)'))
    expect(figures()).toMatchObject({ Visitors: '4' })

    await act(async () => goBack())
    expect(search).toBe('?days=90')
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('shows more than 90 days as weeks that end today', async () => {
    // The first record is 1 September, so the year has 60 days.
    await show(ready, { path: '/insights?days=365' })
    expect(container.querySelectorAll('rect[data-on]')).toHaveLength(60)

    act(() => root.unmount())
    container.remove()
    await show(() => Response.json({ ...report, rows: [...report.rows, Object.values({ ...PLAIN, visit: 4, day: '2026-07-31' })] }), { path: '/insights?days=365' })
    // 92 days: one day, then 13 whole weeks.
    expect(container.querySelectorAll('rect[data-on]')).toHaveLength(14)
    expect([...container.querySelectorAll('.activity-axis span')].map(name => name.textContent)).toEqual(['31 Jul', '24 Oct – 30 Oct'])
    expect(container.querySelector('[role="slider"]')?.getAttribute('aria-valuetext')).toBe('24 Oct – 30 Oct: 2')
  })

  it('shows likes and comments only where the filters fit them', async () => {
    await show(ready)
    await click(row(post.title))
    expect(figures()).toMatchObject({ Likes: '1', Comments: '1' })
    expect(container.querySelectorAll('.activity-comments > li')).toHaveLength(3)

    await click(row('Germany'))
    expect(figures()).not.toHaveProperty('Likes')
    expect(container.querySelector('.activity-comments')).toBeNull()
  })

  it('opens a page of this site, and nothing else', async () => {
    const opens = async (page: string) => {
      await show(ready, { path: `/insights?${new URLSearchParams({ page })}` })

      const href = named('Open')?.getAttribute('href')

      act(() => root.unmount())
      container.remove()

      return href
    }

    expect(await opens(`/blog/${slug}`)).toBe(`/blog/${slug}`)

    for (const page of ['//evil.example', '/\\evil.example', '\\evil.example', '\t//evil.example', '/ /evil.example', 'https://evil.example', 'javascript:alert(1)', '/old-page', '']) expect([page, await opens(page)]).toEqual([page, undefined])

    await show(ready)
  })

  it('chooses a day from the chart with the keyboard', async () => {
    await show(ready)

    const chart = container.querySelector('[role="slider"]')
    const press = (key: string) => act(async () => chart?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })))

    expect(chart?.getAttribute('aria-valuetext')).toBe('30 Oct: 1 (Period before: 0)')
    await press('ArrowLeft')
    expect(chart?.getAttribute('aria-valuetext')).toBe('29 Oct: 1 (Period before: 0)')
    await press('Enter')
    expect(search).toBe('?day=2026-10-29')
    await press('Enter')
    expect(search).toBe('')
  })

  it('marks every comment of a blocked account, and counts again', async () => {
    const fetch = await show(ready)

    await click(named('Block'))
    await click(named('Block'))
    expect(fetch.mock.calls[1]).toEqual([`/api/posts/${slug}/comments/1`, expect.objectContaining({ method: 'PUT', body: '{"action":"block"}' })])
    expect(fetch).toHaveBeenLastCalledWith('/api/insights', expect.anything())
    expect(fetch).toHaveBeenCalledTimes(3)
  })

  it('opens for its owner only', async () => {
    await show(() => new Response(null, { status: 404 }), { language: 'ar', path: '/ar/insights?signin=failed' })
    expect(container.textContent).toContain('لم يكتمل تسجيل الدخول عبر GitHub.')
    expect(container.querySelector('[role="alert"] a')?.getAttribute('href')).toBe('/api/auth/github?return=%2Far%2Finsights')
    expect(search).toBe('')
    expect(container.querySelector('.activity-main')).toBeNull()
  })

  it('offers to try again when the report does not load', async () => {
    let reply = () => new Response(null, { status: 500 })

    await show(() => reply())
    expect(container.textContent).toContain('The numbers did not load.')

    // The Worker of an older version answers without rows.
    reply = () => Response.json({ daily: [] })
    await click(named('Try again'))
    expect(container.textContent).toContain('The numbers did not load.')

    reply = ready
    await click(named('Try again'))
    expect(figures()).toMatchObject({ Visitors: '2▲ up 100%' })
  })

  it('exports the rows of the pages list', async () => {
    const createObjectURL = vi.fn<typeof URL.createObjectURL>(() => 'blob:csv')

    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() }))
    // jsdom cannot follow the download link.
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
    await show(ready)
    await click(named('Export CSV'))

    const reader = new FileReader()
    const [file] = createObjectURL.mock.calls[0]

    if (!(file instanceof Blob)) throw new Error('no file')

    const text = await new Promise(resolve => {
      reader.onload = () => resolve(reader.result)
      reader.readAsText(file)
    })

    expect(text).toBe([
      'page,title,visitors,visitors_before,views,seconds_per_visitor,read_to_end_percent,likes,comments',
      `/blog/${slug},${/[",]/.test(post.title) ? `"${post.title}"` : post.title},2,0,2,25,50,1,1`,
      '/,Home,1,1,1,40,0,0,0',
      '/blog/another-post,/blog/another-post,0,0,0,0,0,1,0',
    ].join('\n'))
  })

  it('speaks Arabic', async () => {
    await show(ready, { language: 'ar', path: '/ar/insights' })
    expect(figures()).toMatchObject({ الزوار: expect.stringContaining('زيادة 100'), 'الوقت لكل زائر': '45 ث' })
    expect(row('ألمانيا')?.getAttribute('href')).toBe('/ar/insights?country=DE')
  })
})

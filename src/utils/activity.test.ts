import { describe, expect, it } from 'vitest'
import { countsOf, dayAfter, dayOf, DIMENSIONS, hoursOf, pagesOf, periodOf, speedOf, totalsOf, valuesOf, visitsOf, type Filter, type Reply } from './activity'

const MARKS = ['scroll', 'cv', 'code', 'missing']

const COLUMNS = ['visit', 'person', 'day', 'channel', 'marks', 'page', 'hour', 'entry', 'source', 'campaign', 'content', 'country', 'language', 'device', 'browser', 'os', 'views', 'seconds', 'scroll', 'lcp', 'inp', 'cls', 'ttfb', 'error'] as const

type Values = Partial<Record<(typeof COLUMNS)[number], string | number | null>>

const PLAIN: Values = { visit: 0, person: 1, day: '2026-10-30', channel: 'direct', marks: 0, page: '/', hour: 9, entry: 1, source: '', campaign: '', content: '', country: 'IQ', language: 'en', device: 'mobile', browser: 'Safari', os: 'iOS', views: 1, seconds: 0, scroll: null, lcp: null, inp: null, cls: null, ttfb: null, error: '' }

const reply = (rows: Values[]): Reply => ({ today: '2026-10-30', marks: MARKS, columns: [...COLUMNS], rows: rows.map(row => COLUMNS.map(name => ({ ...PLAIN, ...row })[name] ?? null)), likes: [], comments: [] })

const visits = (rows: Values[]) => visitsOf(reply(rows))

const period = (rows: Values[], { days = 30, all = false, filters = [] }: { days?: number; all?: boolean; filters?: Filter[] } = {}) => periodOf(visits(rows), '2026-10-30', days, all, filters)

describe('activity', () => {
  it('counts a visit once, with all its pages', () => {
    const { now } = period([{ page: '/', seconds: 4 }, { page: '/blog', entry: 0, views: 2, seconds: 5 }, { visit: 1, seconds: 12 }, { visit: 2, seconds: 9 }])

    expect(totalsOf(now)).toEqual({ visitors: 3, views: 5, seconds: 30, engaged: 2 })
  })

  it('counts a visit as a person when any of its pages shows one', () => {
    const rows = [{ person: 0 }, { page: '/blog', entry: 0 }, { visit: 1, person: 0 }]

    expect(period(rows)).toMatchObject({ now: [{ person: true }], quiet: 1 })
    expect(period(rows, { all: true })).toMatchObject({ now: [{ person: true }, { person: false }], quiet: 1 })
  })

  it('takes the source of a visit from the page it started on', () => {
    const [visit] = visits([{ channel: 'search', source: 'google.com' }, { page: '/blog', entry: 0, channel: 'direct', source: 'github.com' }])

    expect(valuesOf(visit, 'channel')).toEqual(['search'])
    expect(valuesOf(visit, 'source')).toEqual(['google.com'])
    expect(valuesOf(visit, 'page')).toEqual(['/', '/blog'])
  })

  it('names what a visit did, the errors it met and the addresses that do not exist', () => {
    const [visit] = visits([{ marks: 0b0111 }, { page: '/old', entry: 0, marks: 0b1010, error: 'x is undefined' }])

    expect(valuesOf(visit, 'did')).toEqual(['cv', 'code'])
    expect(valuesOf(visit, 'missing')).toEqual(['/old'])
    expect(valuesOf(visit, 'error')).toEqual(['', 'x is undefined'])
  })

  it('compares only with a period that was recorded from its first day', () => {
    expect(period([{ day: '2026-10-24' }, { visit: 1, day: '2026-10-17' }], { days: 7 })).toMatchObject({ from: '2026-10-24', before: '2026-10-17', compared: true, now: [{}], earlier: [{}] })
    expect(period([{ day: '2026-10-18' }], { days: 7 })).toMatchObject({ compared: false, now: [], earlier: [{}] })
  })

  it('keeps every day in the chart when one is chosen', () => {
    const { now, daily } = period([{}, { visit: 1, day: '2026-10-29' }, { visit: 2, day: '2026-10-29' }], { days: 7, filters: [['day', '2026-10-29']] })

    expect(now).toHaveLength(2)
    expect(daily).toEqual([{ day: '2026-10-29', visitors: 2 }, { day: '2026-10-30', visitors: 1 }])
  })

  it('starts the chart at the first day that was recorded, also by an automated visit', () => {
    const days = (rows: Values[]) => period(rows, { days: 7 }).daily.map(({ day, visitors }) => [day.slice(-2), visitors])

    expect(days([{}, { visit: 1, day: '2026-10-27', person: 0 }])).toEqual([['27', 0], ['28', 0], ['29', 0], ['30', 1]])
    expect(days([{ day: '2026-10-01' }])).toHaveLength(7)
    expect(days([])).toEqual([['30', 0]])
  })

  // The promise of the page: a click on a name shows as many visitors as the number beside it.
  it('leaves as many visitors with a filter as its row shows', () => {
    let seed = 5

    const pick = <Item,>(items: Item[]) => items[(seed = (seed * 16807) % 2147483647) % items.length]

    const recorded = visits(Array.from({ length: 240 }, (_, index): Values => ({
      // Two or three rows in a visit, and all of them on its day.
      visit: Math.floor(index / 2.5),
      day: dayAfter('2026-10-30', -(Math.floor(index / 2.5) % 60)),
      person: pick([0, 0, 1]),
      entry: pick([0, 1]),
      channel: pick(['direct', 'search', 'ai']),
      source: pick(['', 'google.com', 'chatgpt.com']),
      campaign: pick(['', 'cv']),
      content: pick(['', 'footer']),
      marks: pick([0, 1, 2, 6, 8]),
      page: pick(['/', '/blog', '/resume', '/old']),
      country: pick(['IQ', 'DE', '']),
      language: pick(['en', 'ar']),
      device: pick(['mobile', 'desktop']),
      browser: pick(['Safari', 'Chrome']),
      os: pick(['iOS', 'Windows']),
      error: pick(['', '', 'x is undefined']),
    })))

    const chosen: Filter[][] = [[], [['device', 'mobile']], [['source', '']], [['page', '/blog'], ['channel', 'search']]]

    for (const all of [false, true]) for (const filters of chosen) {
      const { now, earlier } = periodOf(recorded, '2026-10-30', 30, all, filters)

      expect(now.length).toBeGreaterThan(0)

      for (const name of DIMENSIONS) for (const [value, visitors] of countsOf(now, name)) {
        const next = periodOf(recorded, '2026-10-30', 30, all, [...filters, [name, value]])

        expect([name, value, next.now.length, next.earlier.length]).toEqual([name, value, visitors, new Map(countsOf(earlier, name)).get(value) ?? 0])
      }
    }
  })

  it('counts the readers of a page who reached each quarter of it', () => {
    const { now, earlier } = period([{ page: '/blog', scroll: 100, seconds: 30 }, { visit: 1, page: '/blog', scroll: 50, seconds: 10 }, { visit: 2, page: '/blog' }, { visit: 3, page: '/blog', day: '2026-09-30' }])

    expect(pagesOf(now, earlier)).toEqual([{ page: '/blog', visitors: 3, before: 1, views: 3, seconds: 40, scrolled: 2, reached: [2, 2, 1, 1] }])
  })

  it('counts a visit in each hour in which it opened a page', () => {
    // 30 October 2026 is a Friday.
    expect([...hoursOf(visits([{ hour: 9 }, { page: '/blog', hour: 9 }, { page: '/resume', hour: 10 }, { visit: 1, hour: 9 }]))]).toEqual([['5 9', 2], ['5 10', 1]])
  })

  it('rates the load time that 75 of 100 page loads stay within', () => {
    const loads = visits([1000, 2000, 2500, 9000].map((lcp, visit) => ({ visit, lcp })))

    expect(speedOf(loads, 'mobile', 'lcp')).toEqual({ value: 2500, rating: 'good' })
    expect(speedOf([...loads, ...visits([{ lcp: 4001 }])], 'mobile', 'lcp')).toEqual({ value: 4001, rating: 'poor' })
    expect(speedOf(loads, 'desktop', 'lcp')).toBeUndefined()
    expect(speedOf(loads, 'mobile', 'cls')).toBeUndefined()
  })

  it('takes the day of a moment in Baghdad', () => {
    expect(dayOf(Date.parse('2026-10-30T20:59:59Z'))).toBe('2026-10-30')
    expect(dayOf(Date.parse('2026-10-30T21:00:00Z'))).toBe('2026-10-31')
  })
})

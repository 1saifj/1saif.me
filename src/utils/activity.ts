// The owner's report. /api/insights sends one row for each page of a visit, and every number is counted from them here.

type Row = {
  visit: number
  person: number
  day: string
  channel: string
  marks: number
  page: string
  hour: number
  entry: number
  source: string
  campaign: string
  content: string
  country: string
  language: string
  device: string
  browser: string
  os: string
  views: number
  seconds: number
  scroll: number | null
  lcp: number | null
  inp: number | null
  cls: number | null
  ttfb: number | null
  error: string
}

export interface PageView extends Omit<Row, 'visit' | 'person' | 'marks'> {
  // The address does not exist.
  missing: boolean
}

/** One visitor on one day: a visitor ID changes every day. */
export interface Visit {
  day: string
  person: boolean
  views: PageView[]
  did: string[]
}

export interface Reply {
  today: string
  marks: string[]
  columns: string[]
  rows: (string | number | null)[][]
  // The post and the time of each like, and of each comment that readers see.
  likes: [string, number][]
  comments: [string, number][]
}

export type Metric = 'lcp' | 'inp' | 'cls' | 'ttfb'

export type Rating = 'good' | 'ni' | 'poor'

export const ACTIONS = ['message', 'email', 'cv', 'linkedin', 'github', 'project', 'code', 'share', 'feed', 'search']

export const DIMENSIONS = ['page', 'channel', 'source', 'campaign', 'content', 'country', 'language', 'device', 'browser', 'os', 'did', 'error', 'missing', 'day'] as const

export type Dimension = (typeof DIMENSIONS)[number]

export type Filter = [Dimension, string]

// Where a visit came from stands on the page it started on.
const ORIGIN: Dimension[] = ['channel', 'source', 'campaign', 'content']

// Core Web Vitals limits (web.dev): good at or under the first, poor over the second. CLS has no unit; the others are ms.
export const METRICS: [Metric, number, number][] = [['lcp', 2500, 4000], ['inp', 200, 500], ['cls', 0.1, 0.25], ['ttfb', 800, 1800]]

const DAY = 24 * 60 * 60 * 1000

export const dayAfter = (day: string, offset: number) => new Date(Date.parse(`${day}T00:00:00Z`) + offset * DAY).toISOString().slice(0, 10)

/** The Baghdad day of a moment, as the Worker counts days. */
export const dayOf = (time: number) => new Date(time + 3 * 60 * 60 * 1000).toISOString().slice(0, 10)

const sum = <Item,>(items: Item[], value: (item: Item) => number) => items.reduce((total, item) => total + value(item), 0)

export function visitsOf({ marks, columns, rows }: Reply): Visit[] {
  const visits = new Map<number, Visit>()

  for (const row of rows) {
    // SAFETY: the Worker names the columns of its rows, and its test holds the names and the types of all of them.
    const { visit, person, marks: bits, ...view } = Object.fromEntries(columns.map((name, index) => [name, row[index]])) as Row
    const found = visits.get(visit) ?? { day: view.day, person: false, views: [], did: [] }
    const names = marks.filter((_, index) => bits & (1 << index))

    found.person ||= person === 1
    found.did = ACTIONS.filter(action => found.did.includes(action) || names.includes(action))
    found.views.push({ ...view, missing: names.includes('missing') })
    visits.set(visit, found)
  }

  return [...visits.values()]
}

/** What a visit has for a name. A list counts these values and a filter looks for one, so both give the same number. */
export function valuesOf(visit: Visit, name: Dimension): string[] {
  if (name === 'did') return visit.did

  if (name === 'missing') return [...new Set(visit.views.flatMap(view => view.missing ? view.page : []))]

  return [...new Set(visit.views.flatMap(view => view.entry || !ORIGIN.includes(name) ? view[name] : []))]
}

export function countsOf(visits: Visit[], name: Dimension): [string, number][] {
  const counts = new Map<string, number>()

  for (const visit of visits) for (const value of valuesOf(visit, name)) counts.set(value, (counts.get(value) ?? 0) + 1)

  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
}

/** The days of a range, and the visits of the range and of the period before it. */
export function periodOf(visits: Visit[], today: string, days: number, all: boolean, filters: Filter[]) {
  const from = dayAfter(today, 1 - days)
  const before = dayAfter(from, -days)
  const first = visits.reduce((oldest, visit) => visit.day < oldest ? visit.day : oldest, today)
  const matches = (visit: Visit, chosen: Filter[]) => chosen.every(([name, value]) => valuesOf(visit, name).includes(value))
  const inPeriods = visits.filter(visit => visit.day >= before && matches(visit, filters.filter(([name]) => name !== 'day')))
  // The chart keeps every day when one is chosen, so another one can be.
  const shown = inPeriods.filter(visit => all || visit.person)
  const chosen = shown.filter(visit => matches(visit, filters))
  const perDay = new Map<string, number>()

  for (const { day } of shown) perDay.set(day, (perDay.get(day) ?? 0) + 1)

  const daily = (start: string) => Array.from({ length: days }, (_, index) => ({ day: dayAfter(start, index), visitors: perDay.get(dayAfter(start, index)) ?? 0 }))

  return {
    from,
    before,
    // A period that was recorded only in part would inflate every change.
    compared: first <= before,
    now: chosen.filter(visit => visit.day >= from),
    earlier: chosen.filter(visit => visit.day < from),
    // The visits that show no person, whether or not they are counted.
    quiet: inPeriods.filter(visit => visit.day >= from && !visit.person && matches(visit, filters)).length,
    // From the first day that was recorded, because a day before it is unknown, not empty.
    daily: daily(from).filter(({ day }) => day >= first),
    dailyBefore: daily(before),
  }
}

/** A visit is engaged when it read two pages or stayed ten seconds. */
export const totalsOf = (visits: Visit[]) => ({
  visitors: visits.length,
  views: sum(visits, visit => sum(visit.views, view => view.views)),
  seconds: sum(visits, visit => sum(visit.views, view => view.seconds)),
  engaged: visits.filter(visit => visit.views.length > 1 || sum(visit.views, view => view.seconds) >= 10).length,
})

export interface PageCount {
  page: string
  visitors: number
  before: number
  views: number
  seconds: number
  // The readers whose depth is known, and those who reached 25%, 50%, 75% and the end of the text.
  scrolled: number
  reached: number[]
}

export function pagesOf(now: Visit[], earlier: Visit[]): PageCount[] {
  const before = new Map(countsOf(earlier, 'page'))

  return countsOf(now, 'page').map(([page, visitors]) => {
    const views = now.flatMap(visit => visit.views.filter(view => view.page === page))
    const depths = views.flatMap(view => view.scroll ?? [])

    return {
      page,
      visitors,
      before: before.get(page) ?? 0,
      views: sum(views, view => view.views),
      seconds: sum(views, view => view.seconds),
      scrolled: depths.length,
      reached: [25, 50, 75, 100].map(depth => depths.filter(value => value >= depth).length),
    }
  })
}

/** Visits by weekday (0 is Sunday) and hour of the day. */
export function hoursOf(visits: Visit[]) {
  const counts = new Map<string, number>()

  for (const { day, views } of visits) {
    const weekday = new Date(`${day}T00:00:00Z`).getUTCDay()

    for (const hour of new Set(views.map(view => view.hour))) counts.set(`${weekday} ${hour}`, (counts.get(`${weekday} ${hour}`) ?? 0) + 1)
  }

  return counts
}

/** What 75 of 100 page loads stay within, which is how Google rates a page. */
export function speedOf(visits: Visit[], device: string, metric: Metric): { value: number; rating: Rating } | undefined {
  const loads = visits.flatMap(visit => visit.views.flatMap(view => view.device === device ? view[metric] ?? [] : [])).sort((a, b) => a - b)
  const [, good, poor] = METRICS.find(([name]) => name === metric) ?? METRICS[0]
  const value = loads[Math.ceil(loads.length * 0.75) - 1]

  return value === undefined ? undefined : { value, rating: value <= good ? 'good' : value > poor ? 'poor' : 'ni' }
}

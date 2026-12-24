import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, useSearchParams } from 'react-router-dom'
import { ActivityChart } from '../components/ActivityChart'
import { Avatar } from '../components/Avatar'
import CommentTools, { type CommentAction } from '../components/CommentTools'
import { InterfaceIcon } from '../components/InterfaceIcon'
import SEOHead from '../components/SEOHead'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { Title } from '../components/Title'
import { postText, publishedBlogs } from '../data/blogs'
import { projects } from '../data/projects'
import { topics } from '../data/topics'
import { formatDayOfYear } from '../i18n/dates'
import { comma, dateLocale, SITE_TIME_ZONE, useLanguage, type Language } from '../i18n/language'
import { matchRoute } from '../routes'
import { countsOf, dayOf, DIMENSIONS, hoursOf, METRICS, pagesOf, periodOf, speedOf, totalsOf, valuesOf, visitsOf, type Dimension, type Filter, type Metric, type PageCount, type Rating, type Reply, type Visit } from '../utils/activity'
import { commentTime } from '../utils/commentTime'
import { createSlugFromTitle } from '../utils/slugUtils'

// The owner's page: /api/insights answers only the owner (README, Activity). Anyone else gets a 404 there.
interface LatestComment {
  id: number
  slug: string
  body: string
  createdAt: number
  hidden: number
  userId: number
  login: string
  name: string | null
  blocked: number
}

type Report = Reply & { latest: LatestComment[] }

type Status = 'loading' | 'private' | 'failed' | 'ready'

type Column = 'visitors' | 'change' | 'time' | 'end' | 'likes' | 'comments'

const RANGES = [7, 30, 90, 365]

const DEVICES = ['mobile', 'tablet', 'desktop']

const LISTS: Dimension[][] = [['source', 'channel', 'campaign', 'content'], ['country', 'language'], ['device', 'os'], ['browser'], ['did']]

const VISIT_FACTS: Dimension[] = ['country', 'device', 'browser', 'source', 'did']

const PROBLEMS: Dimension[] = ['error', 'missing']

const LIST_ROWS = 5

const PAGE_ROWS = 8

const FIRST_VISITS = 5

const FIRST_COMMENTS = 3

const copy = {
  en: {
    title: 'Activity',
    description: 'Visits, comments, sources and speed on 1saif.me.',
    range: 'Time range',
    ranges: ['7 days', '30 days', '90 days', 'Year'],
    filters: 'Filters',
    remove: 'Remove',
    open: 'Open',
    loading: 'Loading…',
    private: 'This page opens only for the site owner.',
    signIn: 'Sign in with GitHub',
    signInFailed: 'The GitHub sign-in did not finish.',
    failed: 'The numbers did not load.',
    retry: 'Try again',
    none: 'No visits.',
    figures: ['Visitors', 'Views', 'Time per visitor', 'Engaged', 'Likes', 'Comments'],
    before: 'Period before',
    up: 'up',
    down: 'down',
    showAutomated: (visits: string) => `Show automated visits (${visits})`,
    hideAutomated: (visits: string) => `Hide automated visits (${visits})`,
    exportCsv: 'Export CSV',
    comments: 'Latest comments',
    reply: 'Reply',
    showAll: (count: string) => `Show all ${count}`,
    showMore: 'Show more',
    pages: 'Pages',
    columns: { visitors: 'Visitors', change: 'Change', time: 'Time', end: 'To the end', likes: 'Likes', comments: 'Comments' } satisfies Record<Column, string>,
    lists: { page: 'Pages', channel: 'Channels', source: 'Sources', campaign: 'Campaigns', content: 'Links', country: 'Countries', language: 'Languages', device: 'Devices', browser: 'Browsers', os: 'Systems', did: 'Actions', error: 'Errors', missing: 'Not found', day: 'Days' } satisfies Record<Dimension, string>,
    visits: 'Latest visits',
    then: ' → ',
    busiest: (hour: string, visits: string) => `Busiest: ${hour}, ${visits}`,
    speed: 'Speed',
    metrics: { lcp: 'Loading, s', inp: 'Input, ms', cls: 'Shift', ttfb: 'Server, ms' } satisfies Record<Metric, string>,
    ratings: { good: 'good', ni: 'needs work', poor: 'poor' } satisfies Record<Rating, string>,
    unknown: 'Unknown',
    direct: 'Direct',
    names: new Map<Dimension, Map<string, string>>([
      ['page', new Map([['/', 'Home'], ['/blog', 'Writing'], ['/resume', 'Résumé'], ['/privacy', 'Privacy']])],
      ['channel', new Map([['ai', 'AI assistants'], ['search', 'Search'], ['social', 'Social'], ['referral', 'Other sites'], ['email', 'Email'], ['paid', 'Ads'], ['direct', 'Direct']])],
      ['country', new Map([['T1', 'Tor']])],
      ['language', new Map([['en', 'English'], ['ar', 'Arabic']])],
      ['device', new Map([['mobile', 'Phone'], ['tablet', 'Tablet'], ['desktop', 'Desktop']])],
      ['browser', new Map([['In-app', 'In-app browser']])],
      ['did', new Map([['message', 'Sent a message'], ['email', 'Opened the email'], ['cv', 'Opened the CV'], ['linkedin', 'Opened LinkedIn'], ['github', 'Opened GitHub'], ['project', 'Opened a project'], ['code', 'Copied code'], ['share', 'Shared a post'], ['feed', 'Opened the RSS feed'], ['search', 'Searched']])],
    ]),
    time: (minutes: string, seconds: string) => minutes === '0' ? `${seconds}s` : `${minutes}m ${seconds}s`,
  },
  ar: {
    title: 'النشاط',
    description: 'الزيارات والتعليقات والمصادر والسرعة على 1saif.me.',
    range: 'المدة',
    ranges: ['7 أيام', '30 يوماً', '90 يوماً', 'سنة'],
    filters: 'التصفية',
    remove: 'إزالة',
    open: 'فتح',
    loading: 'جارٍ التحميل…',
    private: 'هذه الصفحة لصاحب الموقع فقط.',
    signIn: 'سجّل الدخول عبر GitHub',
    signInFailed: 'لم يكتمل تسجيل الدخول عبر GitHub.',
    failed: 'لم تُحمَّل الأرقام.',
    retry: 'أعد المحاولة',
    none: 'لا زيارات.',
    figures: ['الزوار', 'المشاهدات', 'الوقت لكل زائر', 'المتفاعلون', 'الإعجابات', 'التعليقات'],
    before: 'المدة السابقة',
    up: 'زيادة',
    down: 'نقصان',
    showAutomated: (visits: string) => `إظهار الزيارات الآلية (${visits})`,
    hideAutomated: (visits: string) => `إخفاء الزيارات الآلية (${visits})`,
    exportCsv: 'تصدير CSV',
    comments: 'أحدث التعليقات',
    reply: 'رد',
    showAll: (count: string) => `إظهار الكل (${count})`,
    showMore: 'إظهار المزيد',
    pages: 'الصفحات',
    columns: { visitors: 'الزوار', change: 'التغيّر', time: 'الوقت', end: 'إلى النهاية', likes: 'الإعجابات', comments: 'التعليقات' } satisfies Record<Column, string>,
    lists: { page: 'الصفحات', channel: 'القنوات', source: 'المصادر', campaign: 'الحملات', content: 'الروابط', country: 'البلدان', language: 'اللغات', device: 'الأجهزة', browser: 'المتصفحات', os: 'الأنظمة', did: 'الأفعال', error: 'الأخطاء', missing: 'غير موجود', day: 'الأيام' } satisfies Record<Dimension, string>,
    visits: 'أحدث الزيارات',
    then: ' ← ',
    busiest: (hour: string, visits: string) => `الأكثر ازدحاماً: ${hour}، ${visits}`,
    speed: 'السرعة',
    metrics: { lcp: 'التحميل، ث', inp: 'الاستجابة، م.ث', cls: 'الثبات', ttfb: 'الخادم، م.ث' } satisfies Record<Metric, string>,
    ratings: { good: 'جيد', ni: 'يحتاج تحسيناً', poor: 'ضعيف' } satisfies Record<Rating, string>,
    unknown: 'غير معروف',
    direct: 'مباشر',
    names: new Map<Dimension, Map<string, string>>([
      ['page', new Map([['/', 'الرئيسية'], ['/blog', 'المقالات'], ['/resume', 'السيرة الذاتية'], ['/privacy', 'الخصوصية']])],
      ['channel', new Map([['ai', 'مساعدات الذكاء الاصطناعي'], ['search', 'البحث'], ['social', 'التواصل الاجتماعي'], ['referral', 'مواقع أخرى'], ['email', 'البريد'], ['paid', 'الإعلانات'], ['direct', 'مباشر']])],
      ['country', new Map([['T1', 'Tor']])],
      ['language', new Map([['en', 'الإنجليزية'], ['ar', 'العربية']])],
      ['device', new Map([['mobile', 'هاتف'], ['tablet', 'لوحي'], ['desktop', 'حاسوب']])],
      ['browser', new Map([['In-app', 'متصفح داخل تطبيق']])],
      ['did', new Map([['message', 'أرسل رسالة'], ['email', 'فتح البريد'], ['cv', 'فتح السيرة الذاتية'], ['linkedin', 'فتح LinkedIn'], ['github', 'فتح GitHub'], ['project', 'فتح مشروعاً'], ['code', 'نسخ شيفرة'], ['share', 'شارك مقالاً'], ['feed', 'فتح خلاصة RSS'], ['search', 'بحث في الموقع']])],
    ]),
    time: (minutes: string, seconds: string) => minutes === '0' ? `${seconds} ث` : `${minutes} د ${seconds} ث`,
  },
}

const posts = new Map(publishedBlogs.map(post => [`/blog/${createSlugFromTitle(post.title)}`, post]))

const share = (value: number): React.CSSProperties => ({ '--share': value })

const csvCell = (value: string | number) => /[",\n]/.test(String(value)) ? `"${String(value).replace(/"/g, '""')}"` : String(value)

// Cloudflare also reports codes that name no region, such as T1 for Tor, and DisplayNames throws on those.
function regionOf(regions: Intl.DisplayNames, code: string) {
  try {
    return regions.of(code) ?? code
  } catch {
    return code
  }
}

// What every part of the page needs: its words, its number formats, and the links that change the filters.
interface View {
  language: Language
  t: (typeof copy)['en' | 'ar']
  number: Intl.NumberFormat
  percent: Intl.NumberFormat
  duration: (seconds: number) => string
  dayName: (day: string) => string
  label: (name: Dimension, value: string) => string
  isOn: (name: Dimension, value: string) => boolean
  toggle: (name: Dimension, value: string) => string
}

/** Isolated, so an address keeps its order in an Arabic line. An Arabic title can start with a Latin word. */
const Name: React.FC<{ text: string }> = ({ text }) => <bdi dir={/[\u0621-\u064a]/.test(text) ? 'rtl' : 'ltr'}>{text}</bdi>

/** The first rows of a list, and a button for the rest. */
function Rows<Item>({ items, first, step, className, view, children }: { items: Item[]; first: number; step?: number; className?: string; view: View; children: (item: Item, index: number) => React.ReactElement }) {
  const { t, number } = view
  const [shown, setShown] = useState(first)
  const list = useRef<HTMLUListElement>(null)
  // A button for one last row would take the place of that row.
  const cut = items.length > shown + 1

  function more() {
    flushSync(() => setShown(step ? shown + step : items.length))

    // The button can go, so the first new row takes the focus.
    const row = list.current?.children[shown]

    if (!(row instanceof HTMLElement)) return

    row.tabIndex = -1
    row.focus({ preventScroll: true })
  }

  return (
    <>
      <ul ref={list} className={className}>{(cut ? items.slice(0, shown) : items).map(children)}</ul>
      {cut && <button type="button" className="text-button activity-more" onClick={more}>{step ? t.showMore : t.showAll(number.format(items.length))}</button>}
    </>
  )
}

/** ▲ 12% against the period before. Nothing when there is nothing to compare with. */
function changeOf(now: number, before: number, { t, percent }: View) {
  const change = before ? (now - before) / before : 0

  return Math.abs(change) >= 0.005 && <span className="activity-change" title={t.before}><span aria-hidden>{change > 0 ? '▲ ' : '▼ '}</span><span className="sr-only">{change > 0 ? t.up : t.down} </span>{percent.format(Math.abs(change))}</span>
}

/** The names of one or more kinds, most visitors first. A row is a link that keeps only its visits. */
const NameList: React.FC<{ visits: Visit[]; names: Dimension[]; view: View }> = ({ visits, names, view }) => {
  const { t, number, percent, label, isOn, toggle } = view
  const [chosen, setChosen] = useState(names[0])
  // A visit without a source came direct. Any other name that is empty says nothing.
  const lists = names.map(name => ({ name, rows: countsOf(visits, name).filter(([value]) => value || name === 'source') })).filter(({ rows }) => rows.length)
  const list = lists.find(({ name }) => name === chosen) ?? lists[0]

  if (!list) return null

  return (
    <section>
      <h2 className="activity-tabs">{lists.length === 1 ? t.lists[list.name] : lists.map(({ name }) => <button key={name} type="button" aria-pressed={name === list.name} onClick={() => setChosen(name)}>{t.lists[name]}</button>)}</h2>
      <Rows items={list.rows} first={LIST_ROWS} view={view}>
        {([value, visitors]) => (
          <li key={`${list.name} ${value}`}>
            <Link to={toggle(list.name, value)} className="activity-row" aria-current={isOn(list.name, value) || undefined} style={share(visitors / visits.length)}>
              <span className="activity-name"><Name text={label(list.name, value)} /></span>
              <span>{number.format(visitors)}</span>
              <span className="activity-quiet">{percent.format(visitors / visits.length)}</span>
            </Link>
          </li>
        )}
      </Rows>
    </section>
  )
}

interface PageRow extends PageCount {
  likes: number
  comments: number
}

const PageList: React.FC<{ rows: PageRow[]; visitors: number; compared: boolean; view: View }> = ({ rows, visitors, compared, view }) => {
  const { t, number, percent, duration, label, isOn, toggle } = view

  const cells: [Column, string, (row: PageRow) => React.ReactNode][] = [
    ['visitors', '4.5rem', row => number.format(row.visitors)],
    ['change', '4.5rem', row => compared && changeOf(row.visitors, row.before, view)],
    ['time', '4.5rem', row => row.visitors > 0 && duration(row.seconds / row.visitors)],
    // Four squares: the readers who reached a quarter, half, three quarters and the end of the text.
    ['end', '6rem', row => row.scrolled > 0 && <><span className="activity-depth" aria-hidden>{row.reached.map((count, index) => <i key={index} style={share(count / row.scrolled)} />)}</span>{percent.format(row.reached[3] / row.scrolled)}</>],
    ['likes', '3.5rem', row => row.likes > 0 && number.format(row.likes)],
    ['comments', '5.5rem', row => row.comments > 0 && number.format(row.comments)],
  ]

  // A column that no row fills only takes space.
  const columns = cells.filter(([, , cell]) => rows.some(cell))

  return (
    <section className="activity-pages" style={{ '--columns': columns.map(([, width]) => width).join(' ') }}>
      <h2>{t.pages}</h2>
      <p className="activity-columns" aria-hidden><span />{columns.map(([name]) => <span key={name}>{t.columns[name]}</span>)}</p>
      <Rows items={rows} first={PAGE_ROWS} view={view}>
        {row => (
          <li key={row.page}>
            <Link to={toggle('page', row.page)} className="activity-row" aria-current={isOn('page', row.page) || undefined} style={share(visitors && row.visitors / visitors)}>
              <span className="activity-name"><Name text={label('page', row.page)} /></span>
              {columns.map(([name, , cell]) => <span key={name} data-column={name}>{cell(row) && <><span className="activity-unit">{t.columns[name]} </span>{cell(row)}</>}</span>)}
            </Link>
          </li>
        )}
      </Rows>
    </section>
  )
}

const Visits: React.FC<{ visits: Visit[]; view: View }> = ({ visits, view }) => {
  const { language, t, dayName, duration, label } = view
  const hourOf = (visit: Visit) => Math.min(...visit.views.map(item => item.hour))
  const latest = [...visits].sort((a, b) => b.day.localeCompare(a.day) || hourOf(b) - hourOf(a))

  return (
    <section>
      <h2>{t.visits}</h2>
      <Rows items={latest} first={FIRST_VISITS} step={30} className="activity-visits" view={view}>
        {(visit, index) => {
          // A row keeps only the hour of its first view, so the pages after the first one stand in the order of their hours.
          const pages = [...visit.views].sort((a, b) => b.entry - a.entry || a.hour - b.hour)
          const facts = VISIT_FACTS.flatMap(name => valuesOf(visit, name).filter(value => value || name === 'source').map(value => label(name, value)))

          return (
            <li key={`${visit.day} ${index}`}>
              <time dateTime={visit.day}>{dayName(visit.day)}{comma(language)}{String(hourOf(visit)).padStart(2, '0')}:00</time>
              <p>{pages.map((item, at) => <React.Fragment key={item.page}>{at > 0 && t.then}<Name text={label('page', item.page)} /></React.Fragment>)}</p>
              <span>{duration(visit.views.reduce((total, item) => total + item.seconds, 0))}</span>
              <p className="activity-facts">{facts.map(fact => <span key={fact}><Name text={fact} /></span>)}</p>
            </li>
          )
        }}
      </Rows>
    </section>
  )
}

const Hours: React.FC<{ visits: Visit[]; locale: string; view: View }> = ({ visits, locale, view }) => {
  const { t, number } = view
  const hours = hoursOf(visits)
  const [busiest, most] = [...hours].reduce((best, item) => item[1] > best[1] ? item : best, ['0 0', 1])
  // 4 January 2026 is a Sunday.
  const weekday = (day: number, width: 'long' | 'short') => new Date(Date.UTC(2026, 0, 4 + day)).toLocaleDateString(locale, { weekday: width, timeZone: 'UTC' })
  const name = (cell: string) => `${weekday(Number(cell.split(' ')[0]), 'long')} ${cell.split(' ')[1].padStart(2, '0')}:00`

  return (
    <div className="activity-hours" role="img" aria-label={t.busiest(name(busiest), number.format(most))}>
      {[0, 6, 12, 18].map(hour => <span key={hour} style={{ gridColumn: `${hour + 2} / span 6` }}>{String(hour).padStart(2, '0')}</span>)}
      {Array.from({ length: 7 }, (_, day) => (
        <React.Fragment key={day}>
          <b>{weekday(day, 'short')}</b>
          {Array.from({ length: 24 }, (_, hour) => {
            const cell = `${day} ${hour}`
            const count = hours.get(cell) ?? 0

            return <i key={hour} style={share(count / most)} data-on={count > 0 ? cell === busiest : undefined} title={`${name(cell)}, ${number.format(count)}`} />
          })}
        </React.Fragment>
      ))}
    </div>
  )
}

const Speed: React.FC<{ visits: Visit[]; view: View }> = ({ visits, view }) => {
  const { t, number, label } = view

  const devices = DEVICES.flatMap(device => {
    const speeds = METRICS.map(([metric]) => speedOf(visits, device, metric))

    return speeds.some(speed => speed) ? [{ device, speeds }] : []
  })

  if (!devices.length) return null

  const value = (metric: Metric, measured: number) => number.format(metric === 'lcp' ? Math.round(measured / 100) / 10 : metric === 'cls' ? Math.round(measured * 100) / 100 : measured)

  return (
    <section>
      <h2>{t.speed}</h2>
      <table className="activity-speed">
        <thead><tr><td />{devices.map(({ device }) => <th key={device} scope="col">{label('device', device)}</th>)}</tr></thead>
        <tbody>
          {METRICS.map(([metric], index) => (
            <tr key={metric}>
              <th scope="row">{t.metrics[metric]}</th>
              {devices.map(({ device, speeds }) => {
                const speed = speeds[index]

                return <td key={device} data-rating={speed?.rating} title={speed && t.ratings[speed.rating]}>{speed && <>{value(metric, speed.value)}<span className="sr-only">, {t.ratings[speed.rating]}</span></>}</td>
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

// The server has no layout, and React warns about the effect there.
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

export const InsightsPage: React.FC = () => {
  const { language } = useLanguage()
  const t = copy[language]
  const locale = dateLocale(language)
  const [params, setParams] = useSearchParams()
  const [mounted, setMounted] = useState(false)
  const [status, setStatus] = useState<Status>('loading')
  const [signInFailed, setSignInFailed] = useState(false)
  const [report, setReport] = useState<Report>()
  const [attempt, setAttempt] = useState(0)

  // The prerendered HTML holds no query string, so the address counts from the second render on.
  useEffect(() => {
    setMounted(true)

    // The Worker sends a failed sign-in back with ?signin=failed; the address does not keep it.
    if (params.get('signin') !== 'failed') return

    setSignInFailed(true)
    setParams(current => {
      current.delete('signin')

      return current
    }, { replace: true })
  // Once, on mount.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // A filter changes the length of every list, so the part that was used keeps its place in the window.
  const held = useRef<{ part: Element; top: number } | null>(null)

  function hold({ target, metaKey, ctrlKey, shiftKey }: React.MouseEvent) {
    // With a key, the link opens in another tab and nothing changes here.
    if (metaKey || ctrlKey || shiftKey || !(target instanceof Element) || !target.closest('a, .activity-plot[data-choose]')) return

    const part = target.closest('.activity-row, .activity-main section') ?? [...document.querySelectorAll('.activity-main section')].find(section => section.getBoundingClientRect().bottom > 120)

    held.current = part ? { part, top: part.getBoundingClientRect().top } : null
  }

  useBrowserLayoutEffect(() => {
    const moved = held.current?.part.isConnected && held.current.part.getBoundingClientRect().top - held.current.top

    held.current = null

    if (moved) scrollBy({ top: moved, behavior: 'instant' })
  })

  // One request holds every row the page counts, so a range or a filter needs no other.
  useEffect(() => {
    const controller = new AbortController()

    fetch('/api/insights', { signal: controller.signal })
      .then(async response => {
        if (response.status === 404) return setStatus('private')

        const body = response.ok ? await response.json() : undefined

        // For a minute after a deploy, the page can be newer than the Worker, which then sends no rows.
        if (!body?.rows) throw new Error(String(response.status))

        setReport(body)
        setStatus('ready')
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus(current => current === 'ready' ? current : 'failed')
      })

    return () => controller.abort()
  }, [attempt])

  const query = mounted ? params : new URLSearchParams()
  const days = RANGES.find(range => String(range) === query.get('days')) ?? 30
  const all = query.get('all') === '1'

  const filters = [...query].flatMap(([name, value]): Filter[] => {
    const known = DIMENSIONS.find(item => item === name)

    return known ? [[known, value]] : []
  })

  // The address holds the range and the filters, so back, reload and a bookmark work.
  const hrefOf = (change: { days?: number; all?: boolean; filters?: Filter[] }) => {
    const next = { days, all, filters, ...change }

    return `?${new URLSearchParams([...(next.days === 30 ? [] : [['days', String(next.days)]]), ...(next.all ? [['all', '1']] : []), ...next.filters])}`
  }

  const isOn = (name: Dimension, value: string) => filters.some(filter => filter[0] === name && filter[1] === value)
  const without = (name: Dimension, value: string) => filters.filter(filter => filter[0] !== name || filter[1] !== value)
  const number = new Intl.NumberFormat(locale)
  const percent = new Intl.NumberFormat(locale, { style: 'percent' })
  const regions = useMemo(() => new Intl.DisplayNames([locale], { type: 'region' }), [locale])
  // Noon, so the day is the same in every time zone.
  const dayName = (day: string) => formatDayOfYear(new Date(`${day}T12:00:00Z`), language)

  function pageName(page: string) {
    const post = posts.get(page)
    const project = projects.find(item => `/project/${createSlugFromTitle(item.name)}` === page)

    if (post) return postText(post, language).title

    return (project && ((language === 'ar' && project.ar?.name) || project.name)) ?? topics.find(topic => `/blog/topic/${topic.slug}` === page)?.[language].name ?? page
  }

  function label(name: Dimension, value: string) {
    if (name === 'day') return dayName(value)

    if (name === 'source' && !value) return t.direct

    return t.names.get(name)?.get(value) ?? (name === 'page' ? pageName(value) : name === 'country' && value ? regionOf(regions, value) : value || t.unknown)
  }

  const view: View = {
    language,
    t,
    number,
    percent,
    duration: seconds => t.time(number.format(Math.floor(Math.round(seconds) / 60)), String(Math.round(seconds) % 60)),
    dayName,
    label,
    isOn,
    // Two days never match one visit, so a day takes the place of another.
    toggle: (name, value) => hrefOf({ filters: isOn(name, value) ? without(name, value) : [...(name === 'day' ? filters.filter(filter => filter[0] !== 'day') : filters), [name, value]] }),
  }

  const visits = useMemo(() => report ? visitsOf(report) : [], [report])
  const signInHref = `/api/auth/github?return=${encodeURIComponent(`${language === 'ar' ? '/ar' : ''}/insights`)}`

  const shell = (side: React.ReactNode, main: React.ReactNode) => (
    <>
      <SEOHead title={t.title} description={t.description} url="https://1saif.me/insights" noIndex />
      <div className="notebook-shell site-shell">
        <SiteHeader />
        <main id="main-content">
          <div className="wrap list activity" onClickCapture={hold}>
            <header className="list-side">
              <Title text={t.title} />
              {side}
            </header>
            {main}
          </div>
        </main>
        <SiteFooter />
      </div>
    </>
  )

  if (status !== 'ready' || !report) return shell(null, (
    <div>
      {status === 'loading' && <p role="status">{t.loading}</p>}
      {status === 'private' && (signInFailed
        ? <p role="alert">{t.signInFailed} <a href={signInHref}>{t.retry}</a></p>
        : <p>{t.private} <a href={signInHref}>{t.signIn}</a></p>)}
      {status === 'failed' && <p role="alert">{t.failed} <button type="button" className="text-button" onClick={() => { setStatus('loading'); setAttempt(attempt + 1) }}>{t.retry}</button></p>}
    </div>
  ))

  const { from, before, compared, now, earlier, quiet, daily, dailyBefore } = periodOf(visits, report.today, days, all, filters)
  const [total, totalBefore] = [totalsOf(now), totalsOf(earlier)]
  // Likes and comments belong to a post, not to a visit, so of the filters only a page fits them.
  const chosenPages = filters.flatMap(([name, value]) => name === 'page' ? [value] : [])
  const withPosts = chosenPages.length === filters.length
  const onPages = (slug: string) => !chosenPages.length || chosenPages.includes(`/blog/${slug}`)

  const reactions = (items: [string, number][]) => {
    const inPeriods = items.flatMap(([slug, time]) => onPages(slug) ? [{ slug, day: dayOf(time) }] : [])

    return [inPeriods.filter(item => item.day >= from), inPeriods.filter(item => item.day >= before && item.day < from)]
  }

  const [likes, likesBefore] = withPosts ? reactions(report.likes) : [[], []]
  const [comments, commentsBefore] = withPosts ? reactions(report.comments) : [[], []]
  const counted = pagesOf(now, earlier)
  const liked = [...new Set([...likes, ...comments].map(({ slug }) => `/blog/${slug}`))].filter(page => !counted.some(row => row.page === page))

  const rows = [...counted, ...liked.map((page): PageCount => ({ page, visitors: 0, before: 0, views: 0, seconds: 0, scrolled: 0, reached: [0, 0, 0, 0] }))].map((row): PageRow => ({
    ...row,
    likes: likes.filter(({ slug }) => `/blog/${slug}` === row.page).length,
    comments: comments.filter(({ slug }) => `/blog/${slug}` === row.page).length,
  }))

  const perVisitor = ({ visitors, seconds }: typeof total) => visitors ? seconds / visitors : 0
  const engaged = (counts: typeof total) => counts.visitors ? counts.engaged / counts.visitors : 0

  // Each figure: how it reads, its value now and before, and whether the period before was recorded.
  const figures: [string, number, number, boolean][] = [
    [number.format(total.visitors), total.visitors, totalBefore.visitors, compared],
    [number.format(total.views), total.views, totalBefore.views, compared],
    [view.duration(perVisitor(total)), perVisitor(total), perVisitor(totalBefore), compared],
    [percent.format(engaged(total)), engaged(total), engaged(totalBefore), compared],
    ...(withPosts ? [[number.format(likes.length), likes.length, likesBefore.length, true], [number.format(comments.length), comments.length, commentsBefore.length, true]] satisfies [string, number, number, boolean][] : []),
  ]

  // A bar a day, or a bar a week when there are too many days. The last week ends today, so the last bar is a whole one.
  const size = daily.length > 90 ? 7 : 1

  const weeks = <Item,>(items: Item[]) => {
    const missing = (size - (items.length % size)) % size

    return Array.from({ length: Math.ceil(items.length / size) }, (_, index) => items.slice(Math.max(0, index * size - missing), (index + 1) * size - missing))
  }

  const sum = (items: { visitors: number }[]) => items.reduce((all, item) => all + item.visitors, 0)
  const barsBefore = weeks(dailyBefore)
  const bars = weeks(daily).map((week, index) => ({ name: [...new Set([week[0], week[week.length - 1]].map(({ day }) => dayName(day)))].join(' – '), visitors: sum(week), before: sum(barsBefore[index]) }))
  const chosenDay = daily.findIndex(({ day }) => isOn('day', day))
  const latest = withPosts ? report.latest.filter(({ slug }) => onPages(slug)) : []
  const commentDate = new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric', timeZone: SITE_TIME_ZONE })

  // The tools change the comment, or every comment of the account. The counts come with the next report.
  function moderated(comment: LatestComment, action: CommentAction) {
    const change = (item: LatestComment) => action === 'hide' || action === 'show'
      ? { ...item, hidden: item.id === comment.id ? Number(action === 'hide') : item.hidden }
      : { ...item, blocked: item.userId === comment.userId ? Number(action === 'block') : item.blocked }

    setReport(current => current && { ...current, latest: current.latest.map(change) })
    setAttempt(value => value + 1)
  }

  function download() {
    const lines = [['page', 'title', 'visitors', 'visitors_before', 'views', 'seconds_per_visitor', 'read_to_end_percent', 'likes', 'comments'], ...rows.map(row => [row.page, label('page', row.page), row.visitors, row.before, row.views, row.visitors && Math.round(row.seconds / row.visitors), row.scrolled && Math.round((100 * row.reached[3]) / row.scrolled), row.likes, row.comments])]
    const link = document.createElement('a')

    link.href = URL.createObjectURL(new Blob([lines.map(line => line.map(csvCell).join(',')).join('\n')], { type: 'text/csv' }))
    link.download = `activity-${from}-${days}d.csv`
    link.click()
    URL.revokeObjectURL(link.href)
  }

  return shell((
    <>
      <nav className="topics activity-range" aria-label={t.range}>
        {RANGES.map((range, index) => <Link key={range} to={hrefOf({ days: range, filters: filters.filter(([name]) => name !== 'day') })} aria-current={range === days || undefined}>{t.ranges[index]}</Link>)}
      </nav>
      {filters.length > 0 && (
        <ul className="topics activity-filters" aria-label={t.filters}>
          {filters.map(([name, value]) => (
            <li key={`${name} ${value}`}>
              <Link to={hrefOf({ filters: without(name, value) })} aria-current aria-label={`${t.remove}: ${label(name, value)}`}><Name text={label(name, value)} /><InterfaceIcon name="close" /></Link>
              {/* Any text can stand in the address, and some of it would lead to another site. */}
              {name === 'page' && matchRoute(value) && <Link to={value}>{t.open}</Link>}
            </li>
          ))}
        </ul>
      )}
      <dl className="facts activity-figures">
        {figures.map(([text, value, valueBefore, comparable], index) => (
          <div key={t.figures[index]}><dt>{t.figures[index]}</dt><dd>{text}{comparable && changeOf(value, valueBefore, view)}</dd></div>
        ))}
      </dl>
      <p className="activity-tools">
        {quiet > 0 && <Link to={hrefOf({ all: !all })} className="text-button">{(all ? t.hideAutomated : t.showAutomated)(number.format(quiet))}</Link>}
        <button type="button" className="text-button" onClick={download}>{t.exportCsv}</button>
      </p>
      {now.length > 0 && <Hours visits={now} locale={locale} view={view} />}
    </>
  ), (
    <div className="activity-main">
      <ActivityChart key={days} title={t.figures[0]} before={compared ? t.before : undefined} bars={bars} chosen={size === 1 && chosenDay >= 0 ? chosenDay : undefined} rtl={language === 'ar'} number={number} onChoose={size === 1 ? index => setParams(view.toggle('day', daily[index].day)) : undefined} />

      {latest.length > 0 && (
        <section>
          <h2>{t.comments}</h2>
          <Rows items={latest} first={FIRST_COMMENTS} className="activity-comments" view={view}>
            {comment => (
              <li key={comment.id} className="post-comment" data-off={comment.hidden || comment.blocked ? '' : undefined}>
                <Avatar author={{ id: comment.userId, login: comment.login, name: comment.name }} size={36} />
                <div className="post-comment-main">
                  <p className="post-comment-meta">
                    <strong dir="auto">{comment.name || comment.login}</strong>
                    <time dateTime={new Date(comment.createdAt).toISOString()}>{commentTime(comment.createdAt, Date.now(), locale, commentDate)}</time>
                    <Link to={`/blog/${comment.slug}#comment-${comment.id}`}><Name text={label('page', `/blog/${comment.slug}`)} /></Link>
                  </p>
                  <p className="post-comment-body" dir="auto">{comment.body}</p>
                  <CommentTools language={language} slug={comment.slug} id={comment.id} login={comment.login} hidden={Boolean(comment.hidden)} blocked={Boolean(comment.blocked)} onDone={action => moderated(comment, action)}>
                    <Link to={`/blog/${comment.slug}#comment-${comment.id}`}>{t.reply}</Link>
                  </CommentTools>
                </div>
              </li>
            )}
          </Rows>
        </section>
      )}

      {now.length > 0 || rows.length > 0 ? <PageList rows={rows} visitors={now.length} compared={compared} view={view} /> : <p>{t.none}</p>}

      {now.length > 0 && (
        <>
          <div className="activity-lists">
            {LISTS.map(names => <NameList key={names[0]} visits={now} names={names} view={view} />)}
            <Speed visits={now} view={view} />
          </div>
          <Visits key={hrefOf({})} visits={now} view={view} />
          <NameList visits={now} names={PROBLEMS} view={view} />
        </>
      )}

    </div>
  ))
}

import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { PersonStructuredData } from '../components/StructuredData'
import SEOHead from '../components/SEOHead'
import { HeaderBar } from '../components/SiteHeader'
import { ProjectName } from '../components/ProjectName'
import { KuficSign } from '../components/KuficSign'
import { ProjectPicture } from '../components/ProjectPicture'
import { PostRow } from '../components/PostRow'
import { SiteFooter } from '../components/SiteFooter'
import { ContactForm } from '../components/ContactForm'
import { CareerChart } from '../components/CareerChart'
// Imported so the build hashes their names and they can be cached for a year.
import portrait from '../assets/portrait-800.avif'
import portraitWebp from '../assets/portrait-800.webp'
import { projects } from '../data/projects'
import { publishedBlogs } from '../data/blogs'
import { createSlugFromTitle } from '../utils/slugUtils'
import { comma, Language, pick, useLanguage } from '../i18n/language'

type Copy = Record<'work' | 'blog' | 'about' | 'contact' | 'menuLabel' | 'firstName' | 'lastName' | 'role' | 'place' | 'intro' | 'seeWork' | 'resume' | 'experience' | 'experienceNote' | 'present' | 'fullResume' | 'allPosts' | 'postsNote' | 'inProgress' | 'visit' | 'source' | 'about1' | 'contactBody' | 'copyEmail' | 'copiedEmail' | 'portraitAlt' | 'seoTitle' | 'seoDescription', string> & {
  statement: React.ReactNode
  bio: React.ReactNode
  about2: React.ReactNode
}

const copy: Record<Language, Copy> = {
  en: {
    work: 'Work',
    blog: 'Writing',
    about: 'About',
    contact: 'Contact',
    menuLabel: 'Sections',
    firstName: 'Saif',
    lastName: 'Aljanahi',
    role: 'Lead software engineer',
    place: 'Al-Najaf, Iraq',
    statement: <>I wrote most of <Link to="/project/kufa-grad-tracking-platform">the jobs platform</Link> of the University of Kufa, and I lead the engineering of <Link to="/project/wusool">Wusool</Link>, the live bus app for its students and staff.</>,
    intro: 'I build backend systems, the cloud infrastructure they run on, and the web and mobile apps that use them.',
    seeWork: 'See the work',
    resume: 'Résumé',
    experience: 'Experience',
    experienceNote: 'Every job on one line of time. Red is now.',
    present: 'Present',
    fullResume: 'Full résumé',
    allPosts: 'All posts',
    postsNote: '',
    inProgress: 'in progress',
    visit: 'Visit site',
    source: 'Source code',
    about1: 'Most of my work is on the backend and the infrastructure under it. I care about how a system behaves after it ships, so I spend real time on load tests and on keeping infrastructure in code where the team can review it.',
    bio: <>Since 2021 I have worked on financial software and on platforms for the <a href="https://grads.uokufa.edu.iq" target="_blank" rel="noreferrer">University of Kufa</a>. I also <Link to="/blog">write about</Link> databases and Go.</>,
    about2: <>I currently lead an engineering team, and in my spare time I maintain <Link to="/project/relayrook">RelayRook</Link>, an open-source tool for coding agents. The tools I reach for most are TypeScript, Go and PostgreSQL, with Flutter for mobile.</>,
    contactBody: 'A project, a question about a post, or a bug you found: write to me in Arabic or English.',
    copyEmail: 'Copy',
    copiedEmail: 'Copied',
    portraitAlt: 'Saif Aljanahi, smiling, on a street at night with a row of lit lamps behind him',
    seoTitle: 'Saif Aljanahi | Lead Software Engineer in Al-Najaf, Iraq',
    seoDescription: 'Saif Aljanahi is a lead software engineer in Al-Najaf, Iraq. He builds backend platforms, cloud infrastructure and university systems with TypeScript, Go, PostgreSQL and Flutter.',
  },
  ar: {
    work: 'الأعمال',
    blog: 'المقالات',
    about: 'عنّي',
    contact: 'التواصل',
    menuLabel: 'الأقسام',
    firstName: 'سيف',
    lastName: 'الجناحي',
    role: 'قائد هندسة برمجيات',
    place: 'النجف، العراق',
    statement: <>كتبتُ معظم كود <Link to="/project/kufa-grad-tracking-platform">منصة التوظيف</Link> لخريجي جامعة الكوفة، وأقود هندسة <Link to="/project/wusool">وصول</Link>، تطبيق تتبّع الحافلات المباشر لطلبتها ومنتسبيها.</>,
    intro: 'أبني الأنظمة الخلفية والبنية السحابية التي تعمل عليها، وتطبيقات الويب والأجهزة المحمولة التي تستخدمها.',
    seeWork: 'شاهد الأعمال',
    resume: 'السيرة الذاتية',
    experience: 'الخبرة',
    experienceNote: 'كل الوظائف على خط زمني واحد، والأحمر هو الآن.',
    present: 'حتى الآن',
    fullResume: 'السيرة الذاتية الكاملة',
    allPosts: 'كل المقالات',
    postsNote: 'المقالات مكتوبة بالإنجليزية.',
    inProgress: 'قيد التطوير',
    visit: 'زيارة الموقع',
    source: 'الكود المصدري',
    about1: 'يتركّز معظم عملي على الأنظمة الخلفية والبنية التحتية التي تعمل عليها. ويهمّني سلوك النظام بعد إطلاقه، لذلك أخصّص وقتاً حقيقياً لاختبارات الحمل، ولكتابة البنية التحتية ككود يراجعه الفريق.',
    bio: <>أعمل منذ عام 2021 على برمجيات مالية ومنصات لـ<a href="https://grads.uokufa.edu.iq" target="_blank" rel="noreferrer">جامعة الكوفة</a>. <Link to="/blog">وأكتب</Link> عن قواعد البيانات وGo.</>,
    about2: <>أقود حالياً فريقاً هندسياً، وأتولّى في وقت فراغي صيانة <Link to="/project/relayrook">RelayRook</Link>، وهي أداة مفتوحة المصدر لوكلاء البرمجة. وأكثر ما أستخدمه TypeScript وGo وPostgreSQL، مع Flutter لتطبيقات الأجهزة المحمولة.</>,
    contactBody: 'مشروع، أو سؤال عن مقال، أو خطأ وجدته: اكتب لي بالعربية أو الإنجليزية.',
    copyEmail: 'نسخ',
    copiedEmail: 'تم النسخ',
    portraitAlt: 'سيف الجناحي مبتسماً في شارع ليلاً، وخلفه صف من المصابيح المضاءة',
    seoTitle: 'سيف الجناحي | قائد هندسة برمجيات في النجف، العراق',
    seoDescription: 'سيف الجناحي قائد هندسة برمجيات في النجف، العراق. يبني الأنظمة الخلفية والبنية السحابية والأنظمة الجامعية باستخدام TypeScript وGo وPostgreSQL وFlutter.',
  },
}

const sectionIds = ['work', 'blog', 'about', 'contact'] as const

const CONTACT_EMAIL = 'hello@1saif.me'

// So many projects from the top of the list show their picture; the rest are an index of names.
const LARGE = 3

export const HomePage: React.FC = () => {
  const { language } = useLanguage()
  // 'top' is the intro: no nav link is current there.
  const [activeSection, setActiveSection] = useState<(typeof sectionIds)[number] | 'top'>('top')
  const emailLink = useRef<HTMLAnchorElement>(null)
  const t = copy[language]

  useEffect(() => {
    const id = window.location.hash.slice(1)

    if (id) document.getElementById(id)?.scrollIntoView({ block: 'start' })
  }, [])

  // The current section is the last one whose top has passed 30% of the screen; at the bottom of the page it is
  // the last section, which can never scroll that far up. A ratio-based observer missed both the tall Work section
  // and Contact.
  // Set while a nav click scrolls: the clicked section stays marked even when the page cannot scroll it to the top.
  const pinned = useRef(false)

  useEffect(() => {
    let frame = 0

    const update = () => {
      frame = 0

      if (pinned.current) return
      const line = window.innerHeight * 0.3
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
      const passed = (['top', ...sectionIds] as const).filter(id => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= line)

      setActiveSection(atEnd ? sectionIds[sectionIds.length - 1] : passed[passed.length - 1] ?? 'top')
    }

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  const goTo = (id: (typeof sectionIds)[number]) => {
    setActiveSection(id)
    pinned.current = true

    const release = () => {
      pinned.current = false
      window.removeEventListener('scrollend', release)
    }

    // scrollend where supported; the timeout covers browsers without it and clicks that do not scroll.
    window.addEventListener('scrollend', release)
    window.setTimeout(release, 1200)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}#${id}`)
  }

  const nav = sectionIds.map(id => <a key={id} href={`#${id}`} className={activeSection === id ? 'is-active' : ''} onClick={event => { event.preventDefault(); goTo(id) }}>{t[id]}</a>)

  return (
    <div className="notebook-shell">
      <SEOHead title={t.seoTitle} description={t.seoDescription} url="https://1saif.me/" />
      <PersonStructuredData arabic={language === 'ar'} />
      <HeaderBar home look="is-clear" nav={nav} navLabel={t.menuLabel} />

      <main id="main-content">
        <div>
          <section id="top" className="opening" data-look="is-clear" aria-labelledby="intro-title">
            <div className="poster">
              <KuficSign />
              <h1 id="intro-title" className="poster-name"><span className="poster-first">{t.firstName}</span> {t.lastName}</h1>
              <p className="poster-role">{t.role}<br />{t.place}</p>
              <p className="poster-links">
                <a href="#work" onClick={event => { event.preventDefault(); goTo('work') }}>{t.seeWork}</a>
                <Link to="/resume">{t.resume}</Link>
              </p>
            </div>
          </section>

          <section id="work" className="on-ink" data-look="on-ink" aria-labelledby="work-title">
            <div className="wrap">
              <h2 id="work-title" className="sr-only">{t.work}</h2>
              <p className="statement">{t.statement}</p>
              <p className="statement-note">{t.intro}</p>
              {projects.slice(0, LARGE).map(project => (
                <article key={project.name} className="show">
                  <ProjectPicture project={project} />
                  <div className="show-words"><Work project={project} t={t} language={language} /></div>
                </article>
              ))}
              <ul className="index">
                {projects.slice(LARGE).map(project => <li key={project.name}><Work project={project} t={t} language={language} /></li>)}
              </ul>
            </div>
          </section>
        </div>

        <section id="experience" className="wrap section" aria-labelledby="experience-title">
          <h2 id="experience-title" className="section-title">{t.experience}</h2>
          <p className="section-note">{t.experienceNote} <Link className="more-link" to="/resume">{t.fullResume}</Link></p>
          <CareerChart language={language} present={t.present} />
        </section>

        <section id="blog" className="wrap section" aria-labelledby="blog-title">
          <h2 id="blog-title" className="section-title">{t.blog}</h2>
          {t.postsNote && <p className="section-note">{t.postsNote}</p>}
          <div className="notebook-post-list">
            {publishedBlogs.slice(0, 6).map(post => <PostRow key={post.title} post={post} />)}
          </div>
          <p className="section-more"><Link className="more-link" to="/blog">{t.allPosts}</Link></p>
        </section>

        <section id="about" className="about" aria-labelledby="about-title">
          <picture className="about-photo">
            <source type="image/avif" srcSet={portrait} />
            <img src={portraitWebp} alt={t.portraitAlt} width="800" height="800" loading="lazy" />
          </picture>
          <div className="about-words">
            <h2 id="about-title" className="section-title">{t.about}</h2>
            <div className="about-text">
              <p>{t.about1}</p>
              <p>{t.bio}</p>
              <p>{t.about2}</p>
            </div>
          </div>
        </section>

        <section id="contact" className="on-red" data-look="on-red" aria-labelledby="contact-title">
          <div className="wrap">
            <h2 id="contact-title" className="section-title">{t.contact}</h2>
            <div className="contact-email"><a ref={emailLink} href={`mailto:${CONTACT_EMAIL}`} dir="ltr">{CONTACT_EMAIL}</a><CopyEmailButton address={CONTACT_EMAIL} linkRef={emailLink} label={t.copyEmail} copiedLabel={t.copiedEmail} /></div>
            <div className="contact-body">
              <p className="contact-lead">{t.contactBody}</p>
              <ContactForm language={language} />
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}

const CopyEmailButton: React.FC<{ address: string; linkRef: React.RefObject<HTMLAnchorElement>; label: string; copiedLabel: string }> = ({ address, linkRef, label, copiedLabel }) => {
  const [copied, setCopied] = useState(false)
  const timer = useRef<number>()

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const showCopied = () => {
    setCopied(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopied(false), 2000)
  }

  // The clipboard needs a secure context and permission; selecting the address is the fallback.
  const selectAddress = () => {
    const link = linkRef.current

    if (!link) return

    const range = document.createRange()
    range.selectNodeContents(link)
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
  }

  const copy = async () => {
    const clipboard = navigator.clipboard

    if (!clipboard) {
      selectAddress()

      return
    }

    try {
      await clipboard.writeText(address)
      showCopied()
    } catch {
      selectAddress()
    }
  }

  return <>
    <button type="button" onClick={() => void copy()}>{copied ? copiedLabel : label}</button>
    <span className="sr-only" aria-live="polite">{copied ? copiedLabel : ''}</span>
  </>
}

type WorkProps = { project: (typeof projects)[number]; t: Copy; language: Language }

const Work: React.FC<WorkProps> = ({ project, t, language }) => <>
  <h3><Link to={`/project/${createSlugFromTitle(project.name)}`}><ProjectName name={pick(language, project.name, project.ar?.name)} /></Link></h3>
  <div>
    <p className="work-text">{pick(language, project.description, project.ar?.description)}</p>
    <p className="work-meta">
      {pick(language, project.role, project.ar?.role)}
      {project.wip && <>{comma(language)}{t.inProgress}</>}
      {project.url && <> · <a href={project.url} target="_blank" rel="noreferrer">{project.isPrivate ? t.visit : t.source}</a></>}
    </p>
  </div>
</>

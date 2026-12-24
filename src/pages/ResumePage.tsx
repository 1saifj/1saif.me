import React from 'react'
import { Link } from 'react-router-dom'
import { SiteHeader } from '../components/SiteHeader'
import { BreadcrumbStructuredData } from '../components/StructuredData'
import SEOHead from '../components/SEOHead'
import { SiteFooter } from '../components/SiteFooter'
import { PageHead } from '../components/PageHead'
import { Title } from '../components/Title'
import { CareerChart } from '../components/CareerChart'
import { comma, useLanguage } from '../i18n/language'
import { experience, formatMonth } from '../data/experience'

const copy = {
  en: {
    seoTitle: 'Résumé | Saif Aljanahi, Lead Software Engineer',
    seoDescription: 'Résumé of Saif Aljanahi, a lead software engineer building backend systems, cloud infrastructure, and web and mobile apps with TypeScript, Go, PostgreSQL, and Flutter.',
    name: 'Saif Aljanahi',
    lede: 'Lead software engineer in Al-Najaf, Iraq. I have built backend systems, cloud infrastructure, and web and mobile apps since 2021.',
    contactLinks: 'Contact links',
    downloadCv: 'Download CV (English)',
    experience: 'Experience',
    present: 'Present',
    skills: 'Skills',
    selected: 'Selected work',
    work: [
      ['/project/wusool', 'Wusool'],
      ['/project/kufa-grad-tracking-platform', 'Kufa Grad Tracking Platform'],
      ['/project/relayrook', 'RelayRook'],
    ],
  },
  ar: {
    seoTitle: 'السيرة الذاتية | سيف الجناحي، قائد هندسة برمجيات',
    seoDescription: 'السيرة الذاتية لسيف الجناحي، قائد هندسة برمجيات يبني الأنظمة الخلفية والبنية السحابية وتطبيقات الويب والأجهزة المحمولة باستخدام TypeScript وGo وPostgreSQL وFlutter.',
    name: 'سيف الجناحي',
    lede: 'قائد هندسة برمجيات في النجف بالعراق. أبني منذ عام 2021 الأنظمة الخلفية والبنية السحابية وتطبيقات الويب والأجهزة المحمولة.',
    contactLinks: 'روابط التواصل',
    downloadCv: 'تحميل السيرة الذاتية (بالإنجليزية)',
    experience: 'الخبرة',
    present: 'حتى الآن',
    skills: 'المهارات',
    selected: 'أعمال مختارة',
    work: [
      ['/project/wusool', 'وصول'],
      ['/project/kufa-grad-tracking-platform', 'منصة متابعة خريجي جامعة الكوفة'],
      ['/project/relayrook', 'RelayRook'],
    ],
  },
}

export const ResumePage: React.FC = () => {
  const { language } = useLanguage()
  const t = copy[language]
  const monthOf = (month: string) => <time dateTime={month}>{formatMonth(month, language)}</time>

  return (
    <>
      <SEOHead title={t.seoTitle} description={t.seoDescription} url="https://1saif.me/resume" type="website" />
      <BreadcrumbStructuredData items={[[language === 'ar' ? 'الصفحة الرئيسية' : 'Home', language === 'ar' ? '/ar' : '/'], [language === 'ar' ? 'السيرة الذاتية' : 'Resume', `${language === 'ar' ? '/ar' : ''}/resume`]]} />
      <div className="notebook-shell site-shell">
        <SiteHeader current="resume" />

        <main id="main-content" className="resume">
          <PageHead>
            <Title text={t.name} />
            <p className="page-lede">{t.lede}</p>
            <p className="page-links" aria-label={t.contactLinks}>
              <a href="/cv.html" target="_blank" rel="noreferrer" className="button">{t.downloadCv}</a>
              <span>
                <a href="mailto:hello@1saif.me" dir="ltr">hello@1saif.me</a>
                <a href="https://www.linkedin.com/in/1saifj/" target="_blank" rel="noreferrer">LinkedIn</a>
                <a href="https://github.com/1saifj" target="_blank" rel="noreferrer">GitHub</a>
              </span>
            </p>
          </PageHead>

          <section className="wrap resume-jobs" aria-labelledby="jobs-title">
            <h2 id="jobs-title" className="sr-only">{t.experience}</h2>
            <div aria-hidden="true"><CareerChart language={language} present={t.present} short /></div>
            {experience.map(item => {
              const text = language === 'ar' ? item.ar : item

              return (
                <article className="resume-job" key={`${item.company}-${item.role}-${item.start}`}>
                  <div className="resume-when">
                    <p>{monthOf(item.start)} – {item.end ? monthOf(item.end) : t.present}</p>
                    <p>{text.mode}<br />{text.location}</p>
                  </div>
                  <div>
                    <h3>{text.role}{comma(language)}{language === 'ar' && item.companyAr ? item.companyAr : item.company}</h3>
                    <p className="resume-summary">{text.summary}</p>
                    {text.highlights.length > 0 && <ul className="bullets">{text.highlights.map(highlight => <li key={highlight}>{highlight}</li>)}</ul>}
                    <ul className="skills" aria-label={t.skills}>{item.skills.map(skill => <li key={skill} dir="ltr">{skill}</li>)}</ul>
                  </div>
                </article>
              )
            })}
          </section>

          <section className="wrap resume-work" aria-labelledby="work-title">
            <h2 id="work-title">{t.selected}</h2>
            <ul>{t.work.map(([to, label]) => <li key={to}><Link to={to}>{label}</Link></li>)}</ul>
          </section>
        </main>

        <SiteFooter />
      </div>
    </>
  )
}

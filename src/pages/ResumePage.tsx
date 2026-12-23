import React from 'react'
import { Link } from 'react-router-dom'
import { SiteHeader } from '../components/SiteHeader'
import { BreadcrumbStructuredData } from '../components/StructuredData'
import SEOHead from '../components/SEOHead'
import { SiteFooter } from '../components/SiteFooter'
import { PageHead } from '../components/PageHead'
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
      ['/project/backend-platform-and-cloud-infrastructure', 'Backend Platform and Cloud Infrastructure'],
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
      ['/project/backend-platform-and-cloud-infrastructure', 'منصة الأنظمة الخلفية والبنية السحابية'],
      ['/project/wusool', 'وصول'],
      ['/project/kufa-grad-tracking-platform', 'منصة متابعة خريجي جامعة الكوفة'],
      ['/project/relayrook', 'RelayRook'],
    ],
  },
}

export const ResumePage: React.FC = () => {
  const { language } = useLanguage()
  const t = copy[language]

  return (
    <>
      <SEOHead title={t.seoTitle} description={t.seoDescription} url="https://1saif.me/resume" type="website" />
      <BreadcrumbStructuredData items={[[language === 'ar' ? 'الصفحة الرئيسية' : 'Home', language === 'ar' ? '/ar' : '/'], [language === 'ar' ? 'السيرة الذاتية' : 'Resume', `${language === 'ar' ? '/ar' : ''}/resume`]]} />
      <div className="notebook-shell site-shell">
        <SiteHeader current="resume" />

        <main id="main-content">
          <PageHead>
            <h1 className="sign">{t.name}</h1>
            <p className="plain-lede">{t.lede}</p>
            <p className="plain-links" aria-label={t.contactLinks}>
              <a href="mailto:hello@1saif.me" dir="ltr">hello@1saif.me</a>
              <a href="https://www.linkedin.com/in/1saifj/" target="_blank" rel="noreferrer">LinkedIn</a>
              <a href="https://github.com/1saifj" target="_blank" rel="noreferrer">GitHub</a>
              <a href="/cv.html" target="_blank" rel="noreferrer" className="plain-print-hide">{t.downloadCv}</a>
            </p>
          </PageHead>

          <div className="wrap plain-page">
            <h2 className="plain-heading">{t.experience}</h2>
            {experience.map(item => {
              const text = language === 'ar' ? item.ar : item

              return (
                <article className="split plain-role" key={`${item.company}-${item.role}-${item.start}`}>
                  <p className="plain-role-period"><time dateTime={item.start}>{formatMonth(item.start, language)}</time> – {item.end ? <time dateTime={item.end}>{formatMonth(item.end, language)}</time> : t.present}</p>
                  <div>
                    <h3>{text.role}{comma(language)}{language === 'ar' && item.companyAr ? item.companyAr : item.company}</h3>
                    <p className="plain-meta">{text.mode} · {text.location}</p>
                    <p>{text.summary}</p>
                    <ul className="plain-list">{text.highlights.map(highlight => <li key={highlight}>{highlight}</li>)}</ul>
                    <ul className="plain-stack" aria-label={t.skills}>{item.skills.map(skill => <li key={skill} dir="ltr">{skill}</li>)}</ul>
                  </div>
                </article>
              )
            })}

            <h2 className="plain-heading">{t.selected}</h2>
            <ul className="plain-list">
              {t.work.map(([to, label]) => <li key={to}><Link to={to}>{label}</Link></li>)}
            </ul>
          </div>
        </main>

        <SiteFooter />
      </div>
    </>
  )
}

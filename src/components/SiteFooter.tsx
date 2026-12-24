import React from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../i18n/language'
import { KuficWall } from './KuficMark'

const copy = {
  en: { name: 'Saif Aljanahi', mark: 'My first name in square Kufic, a script made for brick walls. Every stroke and every gap is one brick wide. Kufic takes its name from Kufa, and so does the university I work for.', resume: 'Résumé', privacy: 'Privacy' },
  ar: { name: 'سيف الجناحي', mark: 'اسمي الأول بالخط الكوفي المربّع، وهو خط وُضع لجدران الطابوق. كل خط وكل فراغ بعرض طابوقة واحدة. وأخذ الكوفي اسمه من الكوفة، ومثله الجامعة التي أعمل فيها.', resume: 'السيرة الذاتية', privacy: 'الخصوصية' },
}

// One footer for every page.
export const SiteFooter: React.FC = () => {
  const { language } = useLanguage()
  const t = copy[language]

  return (
    <footer className="notebook-footer night">
      <KuficWall />
      <div className="wrap footer-text">
        <p>{t.mark}</p>
        <p className="notebook-footer-links">
          <a href="https://github.com/1saifj" target="_blank" rel="noreferrer">GitHub</a>
          <a href="https://www.linkedin.com/in/1saifj" target="_blank" rel="noreferrer">LinkedIn</a>
          <Link to="/resume">{t.resume}</Link>
          <a href="/rss.xml">RSS</a>
          <Link to="/privacy">{t.privacy}</Link>
        </p>
        {/* The prerendered year can lag the visitor's clock on New Year's Eve; that one text node may differ. */}
        <p>© <span suppressHydrationWarning>{new Date().getFullYear()}</span> {t.name}</p>
      </div>
    </footer>
  )
}

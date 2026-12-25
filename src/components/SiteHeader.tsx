import React, { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { toggleTheme } from '../utils/theme'
import { otherLanguagePath, useLanguage } from '../i18n/language'
import { InterfaceIcon } from './InterfaceIcon'
import { KuficMark } from './KuficMark'
import { SearchButton } from './SearchButton'

const labels = {
  en: { light: 'Light', dark: 'Dark', work: 'Work', blog: 'Writing', resume: 'Résumé', contact: 'Contact', nav: 'Site navigation', switchTo: 'عربي', switchLabel: 'اقرأ بالعربية', name: 'Saif Aljanahi', home: 'Saif Aljanahi, home page', menu: 'Open the menu', close: 'Close the menu' },
  ar: { light: 'فاتح', dark: 'داكن', work: 'الأعمال', blog: 'المقالات', resume: 'السيرة الذاتية', contact: 'التواصل', nav: 'تنقّل الموقع', switchTo: 'English', switchLabel: 'Read in English', name: 'سيف الجناحي', home: 'سيف الجناحي، الصفحة الرئيسية', menu: 'افتح القائمة', close: 'أغلق القائمة' },
}

const ThemeButton: React.FC = () => {
  const { language } = useLanguage()
  const l = labels[language]

  // Both states are in the markup and CSS shows the one that matches html.dark, so the prerendered
  // HTML and the first client render agree. The hidden one is display: none, so only one is announced.
  return (
    <button type="button" className="notebook-quiet-button" onClick={toggleTheme}>
      <span className="theme-when-light"><InterfaceIcon name="moon" /><span className="theme-text">{l.dark}</span></span>
      <span className="theme-when-dark"><InterfaceIcon name="sun" /><span className="theme-text">{l.light}</span></span>
    </button>
  )
}

// A real link, so search engines reach the other language from every page. It is no app route: the browser loads the
// other page in full, prerendered.
const LanguageLink: React.FC = () => {
  const { language } = useLanguage()
  const { pathname } = useLocation()
  const l = labels[language]
  const other = language === 'en' ? 'ar' : 'en'

  // The prerender knows neither the #section nor the address of a missing page, so a click reads both.
  const takeAddress = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.currentTarget.href = otherLanguagePath(window.location.pathname) + window.location.hash
  }

  // Visible text is the target language's own name; the title says what the link does.
  return <a className="notebook-quiet-button" href={otherLanguagePath(language === 'ar' ? `/ar${pathname}` : pathname)} hrefLang={other} lang={other} title={l.switchLabel} onClick={takeAddress}>{l.switchTo}</a>
}

// The middle of the bar, in pixels from the top.
const MIDDLE = 32

// A section with colours of its own names them in data-look, and the bar takes them while it is on that section.
const useLook = (first: string) => {
  const [look, setLook] = useState(first)

  useEffect(() => {
    let frame = 0

    const update = () => {
      frame = 0

      // The last one that is there lies on top: the first band of the home page rises over the opening.
      const under = [...document.querySelectorAll<HTMLElement>('[data-look]')].reverse().find(section => {
        const { top, bottom } = section.getBoundingClientRect()

        return top <= MIDDLE && bottom > MIDDLE
      })

      setLook(under?.dataset.look ?? '')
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

  return look
}

// The bar every page opens with. The links show in a row, and on phones in a native popover, which works before the app starts.
// `look` holds the colours of the section it starts on.
export const HeaderBar: React.FC<{ nav: React.ReactNode; navLabel: string; look?: string; home?: boolean }> = ({ nav, navLabel, look: firstLook = '', home }) => {
  const { language } = useLanguage()
  const look = useLook(firstLook)
  const l = labels[language]

  const closeAfterLink = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.target instanceof Element && event.target.closest('a')) event.currentTarget.hidePopover()
  }

  return (
    <header className={`notebook-header ${firstLook && 'is-over'} ${home ? 'is-home' : ''} ${look}`}>
      <div className="notebook-header-inner">
        <Link to="/" className="notebook-brand" aria-label={l.home}><KuficMark /><span className="notebook-brand-name">{l.name}</span></Link>
        <nav className="notebook-desktop-nav" aria-label={navLabel}>{nav}</nav>
        <div className="notebook-header-actions">
          <SearchButton />
          <LanguageLink />
          <ThemeButton />
          <button type="button" className="notebook-icon-button notebook-menu-button" aria-label={l.menu} {...{ popovertarget: 'site-menu' }}><InterfaceIcon name="menu" /></button>
        </div>
      </div>
      <div id="site-menu" className="notebook-menu band" onClick={closeAfterLink} {...{ popover: 'auto' }}>
        <button type="button" className="notebook-icon-button notebook-menu-close" aria-label={l.close} {...{ popovertarget: 'site-menu', popovertargetaction: 'hide' }}><InterfaceIcon name="close" /></button>
        <nav aria-label={navLabel}>{nav}</nav>
        <div className="notebook-menu-settings"><LanguageLink /><ThemeButton /></div>
      </div>
    </header>
  )
}

type Section = 'work' | 'blog' | 'resume'

// The bar for every route but the home page, which marks its own sections as they scroll by.
export const SiteHeader: React.FC<{ current?: Section; look?: string }> = ({ current, look }) => {
  const { language } = useLanguage()
  const l = labels[language]
  const links: { id: Section; to: string }[] = [{ id: 'work', to: '/#work' }, { id: 'blog', to: '/blog' }, { id: 'resume', to: '/resume' }]

  return (
    <HeaderBar look={look} navLabel={l.nav} nav={<>
      {links.map(link => <Link key={link.id} to={link.to} className={current === link.id ? 'is-active' : ''} aria-current={current === link.id ? 'page' : undefined}>{l[link.id]}</Link>)}
      <Link to="/#contact">{l.contact}</Link>
    </>} />
  )
}

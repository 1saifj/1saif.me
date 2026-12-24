import React, { useEffect } from 'react'
import { useLanguage } from '../i18n/language'
import { link, meta, rendered, tagHtml, titleHtml, type Tag } from '../utils/headTags'

const SITE = 'https://1saif.me'

interface SEOHeadProps {
  title: string
  description: string
  url: string
  image?: string
  type?: 'website' | 'article'
  publishedTime?: string
  modifiedTime?: string
  tags?: string[]
  noIndex?: boolean
}

const SEOHead: React.FC<SEOHeadProps> = ({ title, description, url, image, type = 'website', publishedTime, modifiedTime, tags: postTags = [], noIndex = false }) => {
  const { language } = useLanguage()
  // Search results cut titles at about 65 characters, so a long title drops the name to keep its own words.
  const fullTitle = title.length > 48 || title.includes('Saif Aljanahi') || title.includes('سيف الجناحي') ? title : `${title} | ${language === 'ar' ? 'سيف الجناحي' : 'Saif Aljanahi'}`
  // Pages pass their English URL; the Arabic page is the same path under /ar. Each version names itself canonical.
  const baseUrl = url.split('?')[0]
  const path = baseUrl.slice(SITE.length) || '/'
  const arabicUrl = `${SITE}/ar${path === '/' ? '' : path}`
  const currentUrl = language === 'ar' ? arabicUrl : baseUrl
  // Without a page image, the 1200x630 name card (scripts/og-card.mjs) in the page's language.
  const cardImage = image ?? (language === 'ar' ? '/og-card-ar.jpg?v=4' : '/og-card.jpg?v=4')
  const imageUrl = cardImage.startsWith('http') ? cardImage : `${SITE}${cardImage}`

  const article = type === 'article'

  const tags: Tag[] = [
    meta('description', description),
    link('canonical', currentUrl),
    link('alternate', baseUrl, ['hreflang', 'en']),
    link('alternate', arabicUrl, ['hreflang', 'ar']),
    link('alternate', baseUrl, ['hreflang', 'x-default']),
    meta('robots', noIndex ? 'noindex' : 'index, follow, max-image-preview:large'),
    meta('author', 'Saif Aljanahi'),
    meta('og:type', type),
    meta('og:title', fullTitle),
    meta('og:description', description),
    meta('og:url', currentUrl),
    meta('og:image', imageUrl),
    meta('og:image:alt', fullTitle),
    meta('og:site_name', 'Saif Aljanahi'),
    meta('og:locale', language === 'ar' ? 'ar_IQ' : 'en_US'),
    meta('og:locale:alternate', language === 'ar' ? 'en_US' : 'ar_IQ'),
    meta('twitter:card', 'summary_large_image'),
    meta('twitter:title', fullTitle),
    meta('twitter:description', description),
    meta('twitter:image', imageUrl),
    meta('twitter:image:alt', fullTitle),
  ]

  // Only the name card has a known size; post images vary.
  if (!image) tags.push(meta('og:image:width', '1200'), meta('og:image:height', '630'))

  // scripts/prerender.mjs writes the plain copy for AI assistants.
  if (article) tags.push(link('alternate', `${baseUrl}.md`, ['type', 'text/markdown']), ...postTags.map(tag => meta('article:tag', tag)))

  if (article && postTags.length > 0) tags.push(meta('keywords', postTags.join(', ')))

  if (article && publishedTime) tags.push(meta('article:published_time', publishedTime))

  if (article && modifiedTime) tags.push(meta('article:modified_time', modifiedTime))

  const head = [titleHtml(fullTitle), ...tags.map(tagHtml)].join('\n')

  if (typeof document === 'undefined') rendered.head = head

  // The next page in the app gets its own head.
  useEffect(() => {
    document.title = fullTitle
    document.head.querySelectorAll('[data-head]').forEach(old => old.remove())

    document.head.append(...tags.map(([name, attributes]) => {
      const element = document.createElement(name)
      element.dataset.head = ''
      attributes.forEach(([key, value]) => element.setAttribute(key, value))

      return element
    }))
    // `head` holds everything the tags do.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [head])

  return null
}

export default SEOHead

import React from 'react'

const SITE = 'https://1saif.me'

// One @id for him and one for the site, so search engines read every page as the same author and the same site.
const author = {
  '@type': 'Person',
  '@id': `${SITE}/#person`,
  name: 'Saif Aljanahi',
  url: SITE,
  sameAs: ['https://github.com/1saifj', 'https://www.linkedin.com/in/1saifj', 'https://x.com/1saifj', 'https://hashnode.com/@saifaljanahi'],
}

const site = { '@id': `${SITE}/#website` }

const pageUrl = (path: string, arabic: boolean) => `${SITE}${arabic ? '/ar' : ''}${path === '/' && arabic ? '' : path}`

const JsonLd: React.FC<{ data: object }> = ({ data }) => {
  const text = JSON.stringify(data)

  // The key makes a new element for the next page: Trusted Types refuses a script whose text changes.
  return <script key={text} type="application/ld+json" dangerouslySetInnerHTML={{ __html: text }} />
}

// Home page only: who the site is about, and the site itself.
export const PersonStructuredData: React.FC<{ arabic: boolean; description: string; portrait: string }> = ({ arabic, description, portrait }) => (
  <>
  <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebSite', ...site, name: 'Saif Aljanahi', alternateName: ['سيف الجناحي', '1saif.me'], url: `${SITE}/`, inLanguage: ['en', 'ar'], publisher: { '@id': author['@id'] } }} />
  <JsonLd data={{
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: pageUrl('/', arabic),
    inLanguage: arabic ? 'ar' : 'en',
    isPartOf: site,
    primaryImageOfPage: `${SITE}${portrait}`,
    mainEntity: {
      ...author,
      name: arabic ? 'سيف الجناحي' : author.name,
      alternateName: [arabic ? author.name : 'سيف الجناحي', '1saifj'],
      jobTitle: arabic ? 'مهندس برمجيات رئيسي' : 'Lead Software Engineer',
      description,
      image: `${SITE}${portrait}`,
      email: 'hello@1saif.me',
      address: { '@type': 'PostalAddress', addressLocality: 'Al-Najaf', addressCountry: 'IQ' },
      worksFor: [{ '@type': 'Organization', name: 'Salasto' }, { '@type': 'CollegeOrUniversity', name: 'University of Kufa', url: 'https://uokufa.edu.iq' }],
      alumniOf: { '@type': 'CollegeOrUniversity', name: 'University of Kufa', url: 'https://uokufa.edu.iq' },
      knowsAbout: ['Go', 'TypeScript', 'PostgreSQL', 'Google Cloud', 'Flutter', 'Next.js', 'Backend development'],
      knowsLanguage: ['ar', 'en'],
    },
  }} />
  </>
)

// A list of posts: /blog and each topic page.
export const PostListStructuredData: React.FC<{ name: string; path: string; arabic: boolean; posts: { title: string; slug: string }[] }> = ({ name, path, arabic, posts }) => (
  <JsonLd data={{
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name,
    url: pageUrl(path, arabic),
    inLanguage: arabic ? 'ar' : 'en',
    isPartOf: site,
    author: { '@id': author['@id'] },
    mainEntity: { '@type': 'ItemList', numberOfItems: posts.length, itemListElement: posts.map((post, index) => ({ '@type': 'ListItem', position: index + 1, name: post.title, url: pageUrl(`/blog/${post.slug}`, false) })) },
  }} />
)

// A case study. Open source work names its repository.
export const ProjectStructuredData: React.FC<{ name: string; description: string; path: string; arabic: boolean; stack?: string[]; repository?: string; image?: string }> = ({ name, description, path, arabic, stack, repository, image }) => (
  <JsonLd data={{
    '@context': 'https://schema.org',
    '@type': repository ? 'SoftwareSourceCode' : 'CreativeWork',
    name,
    description,
    url: pageUrl(path, arabic),
    inLanguage: arabic ? 'ar' : 'en',
    isPartOf: site,
    author,
    codeRepository: repository,
    keywords: stack?.join(', '),
    image: image && `${SITE}${image}`,
  }} />
)

// Search results show these as a trail, e.g. 1saif.me › Writing › post. Paths include /ar on Arabic pages.
export const BreadcrumbStructuredData: React.FC<{ items: [string, string][] }> = ({ items }) => (
  <JsonLd data={{
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], index) => ({ '@type': 'ListItem', position: index + 1, name, item: `${SITE}${path}` })),
  }} />
)

interface ArticleStructuredDataProps {
  title: string
  description: string
  publishedDate: string
  modifiedDate?: string
  tags: string[]
  slug: string
  image?: string
  wordCount?: number
  arabic?: boolean
}

export const ArticleStructuredData: React.FC<ArticleStructuredDataProps> = ({ title, description, publishedDate, modifiedDate, tags, slug, image, wordCount, arabic }) => (
  <JsonLd data={{
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: title,
    description,
    // Without a post image, the name card, so every post has the image Google asks for.
    image: `${SITE}${image ?? (arabic ? '/og-card-ar.jpg?v=5' : '/og-card.jpg?v=4')}`,
    datePublished: publishedDate,
    dateModified: modifiedDate || publishedDate,
    author,
    publisher: { '@id': author['@id'] },
    isPartOf: site,
    mainEntityOfPage: pageUrl(`/blog/${slug}`, false),
    keywords: tags.join(', '),
    inLanguage: 'en',
    ...(wordCount && { wordCount }),
  }} />
)

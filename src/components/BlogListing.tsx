import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { SiteHeader } from './SiteHeader'
import { PageHead } from './PageHead'
import { PostRow } from './PostRow'
import { InterfaceIcon } from './InterfaceIcon'
import { SiteFooter } from './SiteFooter'
import { topicPosts, topics, type Topic } from '../data/topics'
import { yearOf } from '../i18n/dates'
import { searchText } from '../utils/searchText'
import { useLanguage } from '../i18n/language'

const copy = {
  en: {
    title: 'Writing',
    intro: <>Notes on databases, Go, and the tools I use at work. There is also an <a href="/rss.xml">RSS feed</a>.</>,
    search: 'Search posts',
    placeholder: 'Search by title or topic',
    all: 'All',
    topics: 'Topics',
    empty: 'No posts match that search.',
    clear: 'Clear search',
  },
  ar: {
    title: 'المقالات',
    intro: <>ملاحظات عن قواعد البيانات وGo والأدوات التي أستخدمها في العمل. المقالات مكتوبة بالإنجليزية، وتتوفر أيضاً <a href="/rss.xml">خلاصة RSS</a>.</>,
    search: 'البحث في المقالات',
    placeholder: 'ابحث بالعنوان أو الموضوع',
    all: 'الكل',
    topics: 'المواضيع',
    empty: 'لا توجد مقالات تطابق البحث.',
    clear: 'مسح البحث',
  },
}

export const BlogListing: React.FC<{ topic?: Topic }> = ({ topic }) => {
  const [searchParams, setSearchParams] = useSearchParams()
  const [mounted, setMounted] = useState(false)
  const field = useRef<HTMLInputElement>(null)
  const { language } = useLanguage()
  const t = copy[language]

  // The prerendered HTML holds no query string, so the first client render must show every post.
  // The search text from the URL takes over after mount, which keeps React from reporting a hydration mismatch.
  // Text typed before the app started is in the field only, and the next render would clear it.
  useEffect(() => {
    if (field.current?.value) setSearchParams({ q: field.current.value }, { replace: true })
    setMounted(true)
  // Once, on mount: setSearchParams changes with every search.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const query = mounted ? searchParams.get('q') ?? '' : ''

  // Typing replaces the current entry: one history step for the whole search, not one per keystroke.
  const changeQuery = (value: string) => setSearchParams(value.trim() ? { q: value } : {}, { replace: true })

  const posts = useMemo(() => {
    const normalizedQuery = searchText(query.trim())

    return topicPosts(topic).filter(blog => !normalizedQuery || searchText(`${blog.title} ${blog.description} ${blog.titleAr ?? ''} ${blog.descriptionAr ?? ''} ${blog.tags.join(' ')}`).includes(normalizedQuery))
  }, [query, topic])

  // /blog?tag=golang was the address of a topic before topics had pages.
  const oldTag = mounted ? searchParams.get('tag') : null
  const moved = oldTag && topics.find(item => item.tags.includes(oldTag))

  if (moved) return <Navigate to={`/blog/topic/${moved.slug}`} replace />

  const years = [...new Set(posts.map(post => yearOf(new Date(post.createdAt))))]

  return (
    <div className="notebook-shell site-shell">
      <SiteHeader current="blog" />

      <main id="main-content">
        <PageHead>
          <h1 className="sign">{topic ? topic[language].name : t.title}</h1>
          <p className="plain-lede plain-intro">{topic ? topic[language].intro : t.intro}</p>
          <div className="plain-search">
            <label className="sr-only" htmlFor="post-search">{t.search}</label>
            <InterfaceIcon name="search" />
            <input ref={field} id="post-search" value={query} onChange={event => changeQuery(event.target.value)} placeholder={t.placeholder} type="search" autoComplete="off" />
          </div>
          <nav className="plain-tags" aria-label={t.topics}>
            <Link to="/blog" aria-current={topic ? undefined : 'page'}>{t.all}</Link>
            {topics.map(item => <Link key={item.slug} to={`/blog/topic/${item.slug}`} aria-current={item === topic ? 'page' : undefined}>{item[language].name}</Link>)}
          </nav>
        </PageHead>

        <div className="wrap plain-page">
          {years.map(year => <section key={year} className="post-year" aria-labelledby={`posts-${year}`}>
            <h2 id={`posts-${year}`}>{year}</h2>
            <div className="notebook-post-list">
              {posts.filter(post => yearOf(new Date(post.createdAt)) === year).map(post => <PostRow key={post.title} post={post} underYear />)}
            </div>
          </section>)}
          {!posts.length && <p>{t.empty} <button type="button" className="plain-button" onClick={() => changeQuery('')}>{t.clear}</button></p>}
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}

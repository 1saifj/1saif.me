import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { SiteHeader } from '../components/SiteHeader'
import { postText, publishedBlogs, readTime } from '../data/blogs'
import { loadArticle } from '../utils/contentLoader'
import { createSlugFromTitle } from '../utils/slugUtils'
import { ArticleStructuredData, BreadcrumbStructuredData } from '../components/StructuredData'
import SEOHead from '../components/SEOHead'
import { convertMarkdownToHtml } from '../utils/markdownProcessor'
import { enhanceCodeBlocks } from '../utils/codeBlocks'
import { inTopic, topics } from '../data/topics'
import { formatDay, formatMonth } from '../i18n/dates'
import { useLanguage } from '../i18n/language'
import { ContentSkeleton } from '../components/ContentSkeleton'
import { SiteFooter } from '../components/SiteFooter'
import { NotFoundPage } from './NotFoundPage'
import { PostToc, postHeadings } from '../components/PostToc'
import { PostReactions } from '../components/PostReactions'
import { Title } from '../components/Title'

// Filled by entry-server before prerendering. In the browser, the prerendered body is read back
// from the page on first render, so the article shows at once instead of a skeleton.
export const prerenderedArticles = new Map<string, string>()

const initialHtml = (slug?: string) => {
  if (!slug) return ''

  if (typeof document === 'undefined') return prerenderedArticles.get(slug) ?? ''

  return document.querySelector(`[data-article="${slug}"]`)?.innerHTML ?? ''
}

export const BlogPost: React.FC = () => {
  const { slug } = useParams<{ slug: string }>()
  const blog = publishedBlogs.find(post => createSlugFromTitle(post.title) === slug)
  // Keyed by slug so moving to another post never shows the previous body.
  const [article, setArticle] = useState(() => ({ slug, html: initialHtml(slug) }))
  const htmlContent = article.slug === slug ? article.html : ''
  // The prerendered body is already final, so the first visit skips loading the Markdown again.
  const prerendered = useRef(article.html ? slug : undefined)
  const body = useRef<HTMLDivElement>(null)
  const [copied, setCopied] = useState(false)
  const { language } = useLanguage()
  const ar = language === 'ar'

  useEffect(() => {
    if (!blog?.file) return

    if (prerendered.current === slug) {
      prerendered.current = undefined

      return
    }

    let cancelled = false

    void loadArticle(blog.file).then(content => {
      if (content && !cancelled) setArticle({ slug, html: convertMarkdownToHtml(content) })
    })

    return () => {
      cancelled = true
    }
  }, [blog?.file, slug])

  useEffect(() => (body.current && htmlContent ? enhanceCodeBlocks(body.current) : undefined), [htmlContent])
  const headings = useMemo(() => postHeadings(htmlContent), [htmlContent])

  // A mistyped address gets the 404 page (it suggests the closest post), not a silent jump to the index.
  if (!blog?.file) return <NotFoundPage />

  const words = blog.words ?? 0
  const createdDate = new Date(blog.createdAt)
  const postDate = (date: Date) => formatDay(date, language)
  const updatedDate = new Date(blog.updatedAt ?? blog.createdAt)
  // An edit on the day of publishing is not worth a second date.
  const updated = postDate(updatedDate) !== postDate(createdDate) && <span>{ar ? 'آخر تحديث' : 'Updated'} <time dateTime={updatedDate.toISOString()}>{postDate(updatedDate)}</time></span>
  const text = postText(blog, language)
  // Posts are newest first, so the next entry is older and the previous one newer.
  const index = publishedBlogs.indexOf(blog)
  const older = publishedBlogs[index + 1]
  const newer = index > 0 ? publishedBlogs[index - 1] : undefined
  // The posts that share the most tags come first; between equals, the newest.
  const shared = (post: typeof blog) => post.tags.filter(tag => blog.tags.includes(tag)).length
  const relatedPosts = publishedBlogs.filter(post => post !== blog && post !== older && post !== newer && shared(post) > 0).sort((a, b) => shared(b) - shared(a)).slice(0, 3)
  const postTopics = topics.filter(topic => inTopic(blog, topic))

  const pagerLink = (post: typeof blog, kind: 'older' | 'newer') => {
    const linked = postText(post, language)
    // The arrow points the way the link moves through time: back is left in English, right in Arabic.
    const arrow = (kind === 'older') === ar ? '→' : '←'

    return <Link to={`/blog/${createSlugFromTitle(post.title)}`} className={`post-pager-${kind}`}><span>{kind === 'older' ? (ar ? `${arrow} المقال الأقدم` : `${arrow} Older post`) : (ar ? `المقال الأحدث ${arrow}` : `Newer post ${arrow}`)}</span><strong lang={linked.lang} dir={linked.lang === 'ar' ? 'rtl' : 'ltr'}>{linked.title}</strong></Link>
  }

  const share = async () => {
    const url = window.location.href

    if (navigator.share) {
      await navigator.share({ title: text.title, text: text.description, url }).catch(() => undefined)

      return
    }

    // No share sheet (desktop Firefox, for one): copy the link, and say so on the button.
    await navigator.clipboard?.writeText(url).then(() => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    }, () => undefined)
  }

  const shareLabel = copied ? (ar ? 'تم نسخ الرابط' : 'Link copied') : (ar ? 'مشاركة' : 'Share')

  return (
    <div className="notebook-shell site-shell">
      <SEOHead title={text.title} searchTitle={ar ? undefined : blog.searchTitle} description={text.description} image={blog.featuredImage} url={`https://1saif.me/blog/${slug}`} type="article" tags={blog.tags} publishedTime={createdDate.toISOString()} modifiedTime={blog.updatedAt ? new Date(blog.updatedAt).toISOString() : undefined} />
      <ArticleStructuredData title={text.title} description={text.description} arabic={ar} publishedDate={createdDate.toISOString()} modifiedDate={blog.updatedAt ? new Date(blog.updatedAt).toISOString() : undefined} tags={blog.tags} slug={slug!} image={blog.featuredImage} wordCount={words} />

      <BreadcrumbStructuredData items={[[ar ? 'الصفحة الرئيسية' : 'Home', ar ? '/ar' : '/'], [ar ? 'المقالات' : 'Writing', `${ar ? '/ar' : ''}/blog`], [text.title, `${ar ? '/ar' : ''}/blog/${slug}`]]} />
      <div className="reading-progress" aria-hidden="true" />
      <SiteHeader current="blog" />

      <main id="main-content" className="post">
        <article>
          <div className="post-side">
            <p className="back-link"><Link to="/blog">{ar ? '→ كل المقالات' : '← All posts'}</Link></p>
            <PostToc headings={headings} label={ar ? 'في هذه الصفحة' : 'On this page'} language={language} />
          </div>
          <header className="post-head">
            <Title text={text.title} lang={text.lang} />
            <p className="page-lede" lang={text.lang}>{text.description}</p>
            <div className="post-meta">
              <time dateTime={createdDate.toISOString()}>{postDate(createdDate)}</time>
              {updated}
              <span>{readTime(blog, language)}</span>
              <button type="button" className="text-button post-share" aria-live="polite" onClick={() => void share()}>{shareLabel}</button>
            </div>
            {ar && <p className="site-translation-note">المقال مكتوب بالإنجليزية، وعنوانه الأصلي: <bdi lang="en">{blog.title}</bdi></p>}
          </header>
          {htmlContent ? <div ref={body} className="site-article-content article-content" lang="en" dir="ltr" data-article={slug} dangerouslySetInnerHTML={{ __html: htmlContent }} /> : <ContentSkeleton />}
          <span className="article-end" aria-hidden="true" />
        </article>

        {/* Keyed by slug so moving to another post starts with that post's likes and comments. */}
        <PostReactions key={slug} slug={slug!} title={text.title} language={language} />

        <section className="related-posts">
          {relatedPosts.length > 0 && (
            <>
              <h2 id="related-title">{ar ? 'مقالات ذات صلة' : 'Related posts'}</h2>
              <ul>
                {relatedPosts.map(post => {
                  const related = postText(post, language)

                  return <li key={post.title}><Link to={`/blog/${createSlugFromTitle(post.title)}`}><span lang={related.lang} dir={related.lang === 'ar' ? 'rtl' : 'ltr'}>{related.title}</span><time dateTime={new Date(post.createdAt).toISOString()}>{formatMonth(new Date(post.createdAt), language)}</time></Link></li>
                })}
              </ul>
            </>
          )}
          {postTopics.length > 0 && <p className="post-topics"><span>{ar ? 'المزيد عن' : 'More about'}</span>{postTopics.map(topic => <Link key={topic.slug} to={`/blog/topic/${topic.slug}`}>{topic[language].name}</Link>)}</p>}
        </section>
      </main>

      <nav className="post-pager on-ink" data-look="on-ink" aria-label={ar ? 'مقالات أخرى' : 'More posts'}>{older && pagerLink(older, 'older')}{newer && pagerLink(newer, 'newer')}</nav>

      <SiteFooter />
    </div>
  )
}

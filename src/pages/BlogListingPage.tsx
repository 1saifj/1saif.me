import React from 'react'
import { useParams } from 'react-router-dom'
import { BlogListing } from '../components/BlogListing'
import { BreadcrumbStructuredData, PostListStructuredData } from '../components/StructuredData'
import SEOHead from '../components/SEOHead'
import { postText } from '../data/blogs'
import { topicPosts, topics } from '../data/topics'
import { useLanguage } from '../i18n/language'
import { createSlugFromTitle } from '../utils/slugUtils'
import { NotFoundPage } from './NotFoundPage'

const seo = {
  en: { home: 'Home', writing: 'Writing', about: 'Posts about', title: 'Writing | Saif Aljanahi', description: 'Notes by Saif Aljanahi on databases, Go, Flutter, and the tools he uses at work.', by: 'By Saif Aljanahi, lead software engineer.' },
  ar: { home: 'الصفحة الرئيسية', writing: 'المقالات', about: 'مقالات عن', title: 'المقالات | سيف الجناحي', description: 'ملاحظات سيف الجناحي عن قواعد البيانات وGo وFlutter والأدوات التي يستخدمها في عمله.', by: 'بقلم سيف الجناحي، قائد هندسة برمجيات.' },
}

// /blog, and one page for each topic at /blog/topic/<slug>.
export const BlogListingPage: React.FC = () => {
  const { topic: slug } = useParams<{ topic: string }>()
  const { language } = useLanguage()
  const topic = topics.find(item => item.slug === slug)

  if (slug && !topic) return <NotFoundPage />

  const t = seo[language]
  const arabic = language === 'ar'
  const base = arabic ? '/ar' : ''
  const path = topic ? `/blog/topic/${topic.slug}` : '/blog'
  const title = topic ? `${t.about} ${topic[language].name}` : t.title
  const trail: [string, string][] = [[t.home, base || '/'], [t.writing, `${base}/blog`]]

  if (topic) trail.push([topic[language].name, `${base}${path}`])

  return (
    <>
      <SEOHead title={title} description={topic ? `${topic[language].intro} ${t.by}` : t.description} url={`https://1saif.me${path}`} />
      <BreadcrumbStructuredData items={trail} />
      <PostListStructuredData name={title} path={path} arabic={arabic} posts={topicPosts(topic).map(post => ({ title: postText(post, language).title, slug: createSlugFromTitle(post.title) }))} />
      <BlogListing topic={topic} />
    </>
  )
}

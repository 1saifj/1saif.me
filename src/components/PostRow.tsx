import React from 'react'
import { Link } from 'react-router-dom'
import { BlogPost } from '../schemas/blogSchema'
import { postText, readTime } from '../data/blogs'
import { createSlugFromTitle } from '../utils/slugUtils'
import { formatDayOfYear, formatMonth } from '../i18n/dates'
import { useLanguage } from '../i18n/language'
import { PostThumb } from './PostThumb'

// One post in a list. /blog groups its rows under the year, so there the date is only the day and the month.
export const PostRow: React.FC<{ post: BlogPost; underYear?: boolean }> = ({ post, underYear }) => {
  const { language } = useLanguage()
  const text = postText(post, language)
  const date = (underYear ? formatDayOfYear : formatMonth)(new Date(post.createdAt), language)

  return (
    <Link to={`/blog/${createSlugFromTitle(post.title)}`} className="notebook-post-row">
      <div className="notebook-post-meta"><time dateTime={new Date(post.createdAt).toISOString()}>{date}</time><span>{readTime(post, language)}</span></div>
      <div className="notebook-post-text" lang={text.lang} dir={text.lang === 'ar' ? 'rtl' : 'ltr'}><h3>{text.title}</h3><p>{text.description}</p></div>
      <PostThumb src={post.featuredImage} />
    </Link>
  )
}

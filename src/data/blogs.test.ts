import { existsSync, readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { dayOf } from '../utils/activity'
import { processMarkdownFiles } from '../utils/markdownFiles'
import { publishedBlogs } from './blogs'

// The list repeats what stands in the files, so that a page loads only the post it shows.
it.each(publishedBlogs)('lists "$title" as its file says', ({ file = '', title, description, tags, featuredImage, createdAt, updatedAt = createdAt, words }) => {
  const [{ frontmatter, content }] = processMarkdownFiles({ [file]: readFileSync(`content/articles/${file}.md`, 'utf8') })
  const day = (date = frontmatter.createdAt) => new Date(Number(date)).toISOString().slice(0, 10)

  expect({ title, description, tags, featuredImage, created: dayOf(createdAt), updated: dayOf(updatedAt), words }).toEqual({
    title: frontmatter.title,
    description: String(frontmatter.description).replace(/\\"/g, '"'),
    tags: frontmatter.tags,
    featuredImage: frontmatter.featuredImage,
    created: day(),
    updated: day(frontmatter.updatedAt),
    words: content.trim().split(/\s+/).length,
  })
})

// The Content-Security-Policy in public/_headers lets a post show only pictures of this site.
it.each(publishedBlogs)('keeps every picture of "$title" on this site', ({ file = '' }) => {
  const pictures = [...readFileSync(`content/articles/${file}.md`, 'utf8').matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)].map(([, url]) => url)

  expect(pictures.filter(url => !url.startsWith('/') || !existsSync(`public${url}`))).toEqual([])
})

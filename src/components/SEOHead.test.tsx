import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { LanguageProvider } from '../i18n/language'
import SEOHead from './SEOHead'

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

let root: Root

beforeEach(() => {
  document.head.innerHTML = '<meta charset="utf-8"><meta data-head="" name="description" content="from the prerender">'
  root = createRoot(document.createElement('div'))
})

afterEach(() => act(() => root.unmount()))

const show = (page: React.ReactNode) => act(() => root.render(<MemoryRouter><LanguageProvider language="en">{page}</LanguageProvider></MemoryRouter>))

const contents = (selector: string) => [...document.head.querySelectorAll(selector)].map(tag => tag.getAttribute('content') ?? tag.getAttribute('href'))

it('replaces the head of the last page and keeps the tags that are not its own', () => {
  show(<SEOHead title="A <first> post" description={'Says "one" & two'} url="https://1saif.me/blog/first" type="article" tags={['go', 'sql']} />)
  expect(document.title).toContain('A <first> post')
  expect(contents('[name="description"]')).toEqual(['Says "one" & two'])
  expect(contents('[property="article:tag"]')).toEqual(['go', 'sql'])

  show(<SEOHead title="Writing" description="All posts" url="https://1saif.me/blog" />)
  expect(contents('[rel="canonical"]')).toEqual(['https://1saif.me/blog'])
  expect(contents('[hreflang="ar"]')).toEqual(['https://1saif.me/ar/blog'])
  expect(contents('[property="article:tag"]')).toEqual([])
  expect(document.head.querySelectorAll('meta[charset]')).toHaveLength(1)
})

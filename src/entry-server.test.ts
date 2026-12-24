// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs'
import { expect, it, vi } from 'vitest'
import { render } from './entry-server'

vi.stubGlobal('BUILD_MONTH', 2026 * 12 + 11)

// Two addresses for one picture split what search engines know about it.
it.each(['/', '/ar'])('names one portrait on %s, in the sitemap and in the feed', url => {
  const { html } = render(url)
  const portrait = html.match(/class="about-photo">.*?<img src="([^"]+)"/)?.[1]
  const address = `https://1saif.me${portrait}`
  const profile = [...html.matchAll(/ld\+json">(.*?)<\/script>/g)].map(([, json]) => JSON.parse(json)).find(data => data['@type'] === 'ProfilePage')

  expect(existsSync(`public${portrait}`)).toBe(true)
  expect([profile.primaryImageOfPage, profile.mainEntity.image]).toEqual([address, address])
  expect(readFileSync('public/sitemap.xml', 'utf8')).toContain(`<image:loc>${address}</image:loc>`)
  expect(JSON.parse(readFileSync('public/feed.json', 'utf8')).authors[0].avatar).toBe(address)
})

// A button that a script answers is no way for a search engine to reach the other language.
it.each([['/', '/ar'], ['/ar', '/'], ['/resume', '/ar/resume'], ['/ar/resume', '/resume']])('links %s to %s in the bar and in the phone menu', (url, other) => {
  const links = [...render(url).html.matchAll(/<a class="notebook-quiet-button" href="([^"]+)" hrefLang="([^"]+)"/gi)].map(([, href, language]) => [href, language])
  const link = [other, url.startsWith('/ar') ? 'en' : 'ar']

  expect(links).toEqual([link, link])
})

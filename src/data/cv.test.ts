import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { experience } from './experience'

// The CV is a page of its own, for print. Its text about each job is a copy of the résumé.
it('says about each job what the résumé says', () => {
  const page = new DOMParser().parseFromString(readFileSync('public/cv.html', 'utf8'), 'text/html').body.textContent!.replace(/\s+/g, ' ')
  const missing = experience.flatMap(job => [job.role, job.company, job.summary, ...job.highlights]).filter(text => !page.includes(text))

  expect(missing).toEqual([])
})

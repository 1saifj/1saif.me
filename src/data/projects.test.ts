import { describe, expect, it } from 'vitest'
import { arabicBodies, projects as files } from '../utils/projectContent'
import { projects } from './projects'

describe('projects', () => {
  it('has the same facts in the list and in the file of each project', () => {
    expect(files.map(file => file.frontmatter.name).sort()).toEqual(projects.map(project => project.name).sort())

    for (const { slug, frontmatter } of files) {
      const { name, description, order, url, language, wip, isPrivate, sourceType, role, impact } = projects.find(project => project.name === frontmatter.name)!

      expect(frontmatter, slug).toMatchObject(JSON.parse(JSON.stringify({ name, description, order, url, language, wip, isPrivate, sourceType, role, impact })))
    }
  })

  it('has an Arabic text for every project', () => {
    expect([...arabicBodies.keys()].sort()).toEqual(files.map(file => file.slug).sort())
    expect(projects.filter(project => !project.ar?.description)).toEqual([])
  })
})

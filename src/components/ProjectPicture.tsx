import React from 'react'
import type { projects } from '../data/projects'
import { pick, useLanguage } from '../i18n/language'
import { RelaySteps } from './RelaySteps'

/** What a project looks like: its public site as it is now, or the commands of RelayRook. The other projects have neither.
    workers/live takes the pictures again all day; public/live holds a copy of each. */
export const ProjectPicture: React.FC<{ project: (typeof projects)[number]; first?: boolean }> = ({ project, first }) => {
  const { language } = useLanguage()

  if (project.name === 'RelayRook') return <RelaySteps />

  if (!project.image || !project.imageAlt) return null

  const site = `${project.image}-${language}`

  return (
    <picture className="show-picture">
      <source media="(max-width: 699px) and (max-aspect-ratio: 6/5)" srcSet={`${site}-phone.webp`} />
      <img src={`${site}.webp`} alt={pick(language, project.imageAlt, project.ar?.imageAlt)} loading={first ? undefined : 'lazy'} decoding="async" />
    </picture>
  )
}

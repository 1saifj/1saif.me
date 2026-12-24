import React from 'react'
import type { projects } from '../data/projects'
import { pick, useLanguage } from '../i18n/language'
import { RelaySteps } from './RelaySteps'
import { Shot } from './Shot'

/** What a project looks like: its public start page, or the commands of RelayRook. The other projects have neither. */
export const ProjectPicture: React.FC<{ project: (typeof projects)[number]; first?: boolean }> = ({ project, first }) => {
  const { language } = useLanguage()

  if (project.name === 'RelayRook') return <RelaySteps />

  if (!project.image || !project.imageAlt) return null

  return <div className="show-picture"><Shot image={project.image} alt={pick(language, project.imageAlt, project.ar?.imageAlt)} sizes="(max-width: 899px) 220vw, 100vw" first={first} /></div>
}

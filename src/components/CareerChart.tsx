import React from 'react'
import { formatMonth, Job, jobs } from '../data/experience'
import { Language, pick } from '../i18n/language'

const monthIndex = (value: string) => Number(value.slice(0, 4)) * 12 + Number(value.slice(5, 7)) - 1

const start = Math.min(...jobs.map(job => monthIndex(job.start)))

// A job counts its first and last month: one brick for each month he worked there.
const course = (from: string, to: string | undefined, now: number) => {
  const first = monthIndex(from) - start

  return { '--from': first, '--span': (to ? monthIndex(to) : now) - start - first + 1 }
}

// The prerendered month can lag the visitor's clock at the turn of a month, so these styles may differ on hydration.
export const CareerChart: React.FC<{ language: Language; present: string }> = ({ language, present }) => {
  const today = new Date()
  const now = today.getFullYear() * 12 + today.getMonth()
  const months = now - start + 1
  const firstJanuary = (12 - (start % 12)) % 12
  const years = Array.from({ length: Math.ceil((months - firstJanuary) / 12) }, (_, i) => ({ at: firstJanuary + i * 12, year: Math.floor((start + firstJanuary) / 12) + i }))
  const firstYear = Math.floor(start / 12)

  const period = (from: string, to?: string) => <span className="career-dates"><time dateTime={from}>{formatMonth(from, language)}</time> – {to ? <time dateTime={to}>{formatMonth(to, language)}</time> : present}</span>

  const row = (job: Job) => {
    const style = course(job.start, job.end, now)
    const late = monthIndex(job.start) - start > months / 2

    return (
      <li key={job.company} className={job.end ? undefined : 'is-current'}>
        <div className="career-copy">
          <h3>{pick(language, job.company, job.companyAr)}</h3>
          {job.roles.map((role, i) => <p key={role.role} className="career-role">{pick(language, role.role, role.ar.role)} <span>{pick(language, role.mode, role.ar.mode)}{i > 0 && <> · {period(role.start, role.end)}</>}</span></p>)}
          <p className="career-summary">{pick(language, job.roles[0].summary, job.roles[0].ar.summary)}</p>
        </div>
        <div className="career-track">
          <p className={late ? 'career-period is-late' : 'career-period'} style={style} suppressHydrationWarning>{period(job.start, job.end)}</p>
          {/* A second role at the same company is a second course on top of the first. */}
          {job.roles.slice(1).map(role => <div key={role.role} className="career-course" style={course(role.start, role.end, now)} aria-hidden="true" />)}
          <div className="career-course" style={style} aria-hidden="true" suppressHydrationWarning />
        </div>
      </li>
    )
  }

  return (
    <ol className="career" style={{ '--months': months, '--first-january': firstJanuary }} suppressHydrationWarning>
      <li className="career-axis" aria-hidden="true"><span className="career-axis-space" /><div className="career-track">{firstJanuary > 0 && <span className="is-partial">{firstYear}</span>}{years.map(({ at, year }) => <span key={year} style={{ '--at': at }}>{year}</span>)}</div></li>
      {jobs.map(row)}
    </ol>
  )
}

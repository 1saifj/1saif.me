import React from 'react'
import { formatMonth, jobs, monthIndex } from '../data/experience'
import { Language, pick } from '../i18n/language'

const first = Math.min(...jobs.map(job => monthIndex(job.start)))

/** Every job on one line of time. `short` leaves out the roles, for the page that has them below. */
export const CareerChart: React.FC<{ language: Language; present: string; short?: boolean }> = ({ language, present, short }) => {
  // Not the visitor's clock: the app must draw what the prerendered page shows, or React throws that page away.
  const now = BUILD_MONTH
  const januaries = Array.from({ length: Math.floor(now / 12) - Math.floor(first / 12) }, (_, i) => (Math.floor(first / 12) + i + 1) * 12)

  const period = (from: string, to?: string) => <><time dateTime={from}>{formatMonth(from, language)}</time> – {to ? <time dateTime={to}>{formatMonth(to, language)}</time> : present}</>

  return (
    <div className="lanes" style={{ '--all': now - first + 1 }}>
      <ol className="lane-years" aria-hidden="true">{januaries.map(month => <li key={month} style={{ '--from': month - first }}>{month / 12}</li>)}</ol>
      <ol>
        {jobs.map(job => (
          <li key={job.company} className={job.end ? 'lane' : 'lane is-current'}>
            <div className="lane-copy">
              <h3>{pick(language, job.company, job.companyAr)}</h3>
              <p className="lane-dates">{period(job.start, job.end)}</p>
              {!short && job.roles.map((role, i) => <p key={role.role} className="lane-role">{pick(language, role.role, role.ar.role)}<span>{pick(language, role.mode, role.ar.mode)}{i > 0 && <>, {period(role.start, role.end)}</>}</span></p>)}
            </div>
            {/* A job counts its first and its last month. */}
            <div className="lane-bar" aria-hidden="true" style={{ '--from': monthIndex(job.start) - first, '--count': (job.end ? monthIndex(job.end) : now) - monthIndex(job.start) + 1 }} />
          </li>
        ))}
      </ol>
    </div>
  )
}

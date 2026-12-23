import { Language, SITE_TIME_ZONE } from './language'

// Browsers do not agree on short dates ("Sep" or "Sept", a comma before the year in Arabic). A date that differs
// from the prerendered one makes React throw the whole page away and draw it again, so the names are written here.
const MONTHS = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  ar: ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'],
}

// Swedish dates are 2026-12-24 everywhere.
const isoDay = new Intl.DateTimeFormat('sv-SE', { timeZone: SITE_TIME_ZONE })

const partsOf = (date: Date, language: Language) => {
  const [year, month, day] = isoDay.format(date).split('-').map(Number)
  const name = MONTHS[language][month - 1]

  return { year, day, name, short: language === 'ar' ? name : name.slice(0, 3) }
}

export const yearOf = (date: Date) => partsOf(date, 'en').year

export const formatDay = (date: Date, language: Language) => {
  const { year, day, name } = partsOf(date, language)

  return `${day} ${name} ${year}`
}

export const formatDayOfYear = (date: Date, language: Language) => {
  const { day, short } = partsOf(date, language)

  return `${day} ${short}`
}

export const formatMonth = (date: Date, language: Language) => {
  const { year, short } = partsOf(date, language)

  return `${short} ${year}`
}

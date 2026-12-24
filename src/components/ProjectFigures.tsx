import React, { useState } from 'react'
import { Language } from '../i18n/language'
// Imported so the build hashes their names and they can be cached for a year.
import gradsDesktopEn from '../assets/grads-desktop-en.avif'
import gradsDesktopEnWebp from '../assets/grads-desktop-en.webp'
import gradsPhoneEn from '../assets/grads-phone-en.avif'
import gradsDesktopAr from '../assets/grads-desktop-ar.avif'
import gradsDesktopArWebp from '../assets/grads-desktop-ar.webp'
import gradsPhoneAr from '../assets/grads-phone-ar.avif'

export type Figure = React.FC<{ language: Language }>

// '' is a half brick with no text: it breaks the joints between courses, as in a real wall.
const wall = {
  en: {
    caption: 'The top row is what people use. Each row below holds it up.',
    courses: [
      { kind: 'is-lit', bricks: ['Quiz apps in Arabic, English and Kurdish', 'Partner dashboards'] },
      { kind: 'is-edge', bricks: ['', 'Go service that ends TLS', 'Partner API with circuit breakers'] },
      { kind: '', bricks: ['Integrations', 'Billing callbacks', 'Content API', 'Reporting'] },
      { kind: '', bricks: ['', 'PostgreSQL', 'Valkey', 'Cloud Run'] },
      { kind: '', bricks: ['Load tests', 'Preview environments', 'Production alerts', ''] },
      { kind: 'is-ground', bricks: ['Google Cloud, written as code in Pulumi'] },
    ],
  },
  ar: {
    caption: 'الصف الأعلى هو ما يستخدمه الناس، وكل صف تحته يحمله.',
    courses: [
      { kind: 'is-lit', bricks: ['تطبيقات مسابقات بالعربية والإنجليزية والكردية', 'لوحات تحكم الشركاء'] },
      { kind: 'is-edge', bricks: ['', 'خدمة Go تتولّى TLS', 'واجهة للشركاء بقواطع حماية'] },
      { kind: '', bricks: ['التكاملات', 'استدعاءات الفوترة', 'واجهة المحتوى', 'التقارير'] },
      { kind: '', bricks: ['', 'PostgreSQL', 'Valkey', 'Cloud Run'] },
      { kind: '', bricks: ['اختبارات الحمل', 'بيئات معاينة', 'تنبيهات الإنتاج', ''] },
      { kind: 'is-ground', bricks: ['Google Cloud مكتوبة ككود في Pulumi'] },
    ],
  },
}

export const PlatformWall: Figure = ({ language }) => {
  const t = wall[language]

  return (
    <figure className="figure wall-figure night">
      <ul className="courses">
        {t.courses.map(course => <li key={course.bricks.join()} className={course.kind || undefined}>
          {course.bricks.map((brick, i) => <span key={brick || i}>{brick}</span>)}
        </li>)}
      </ul>
      <figcaption>{t.caption}</figcaption>
    </figure>
  )
}

const race = {
  en: {
    locked: 'With the lock', open: 'Without it', choose: 'Show the job', instance: 'Instance', instances: ['A', 'B', 'C'],
    read: 'Reads the order', take: 'Takes the lock', refused: 'Finds it locked', skip: 'Skips it', pending: 'Sees “pending”', approve: 'Approves it', again: 'Approves it again',
    result: (approvals: number) => approvals === 1 ? 'approval for one order' : 'approvals for one order',
    caption: 'One card-issuing job, running on several instances at once. A Redis lock for each order and a version check in PostgreSQL keep it to one approval.',
  },
  ar: {
    locked: 'مع القفل', open: 'بدونه', choose: 'اعرض المهمة', instance: 'النسخة', instances: ['أ', 'ب', 'ج'],
    read: 'تقرأ الطلب', take: 'تأخذ القفل', refused: 'تجده مقفلاً', skip: 'تتجاوزه', pending: 'تراه «معلّقاً»', approve: 'توافق عليه', again: 'توافق عليه ثانيةً',
    result: (approvals: number) => approvals === 1 ? 'موافقة واحدة لطلب واحد' : 'موافقات لطلب واحد',
    caption: 'مهمة إصدار بطاقات واحدة تعمل على عدة نسخ في اللحظة نفسها. قفل في Redis لكل طلب، وفحص للإصدار في PostgreSQL، يُبقيانها عند موافقة واحدة.',
  },
}

export const ApprovalRace: Figure = ({ language }) => {
  const t = race[language]
  const [locked, setLocked] = useState(true)
  // The steps play only after a visitor picks a side; the first paint shows the finished job.
  const [played, setPlayed] = useState(false)

  const show = (withLock: boolean) => {
    setLocked(withLock)
    setPlayed(true)
  }

  const steps = (first: boolean) => locked
    ? first
      ? [{ text: t.read }, { text: t.take }, { text: t.approve, tone: 'is-good' }]
      : [{ text: t.read }, { text: t.refused }, { text: t.skip, tone: 'is-idle' }]
    : [{ text: t.read }, { text: t.pending }, first ? { text: t.approve, tone: 'is-good' } : { text: t.again, tone: 'is-bad' }]

  const approvals = locked ? 1 : t.instances.length

  return (
    <figure className="figure race-figure">
      <div className="race-switch" role="group" aria-label={t.choose}>
        <button type="button" aria-pressed={locked} onClick={() => show(true)}>{t.locked}</button>
        <button type="button" aria-pressed={!locked} onClick={() => show(false)}>{t.open}</button>
      </div>
      {/* Keyed by side, so the steps play again on every switch. */}
      <table key={String(locked)} className="race" data-played={played || undefined}>
        <tbody>
          {t.instances.map((instance, row) => <tr key={instance}>
            <th scope="row"><span className="race-word">{t.instance} </span>{instance}</th>
            {steps(row === 0).map((step, column) => <td key={step.text} className={step.tone} style={{ '--step': column + row * 0.2 }}>{step.text}</td>)}
          </tr>)}
        </tbody>
      </table>
      <p className="race-result" data-tone={approvals > 1 ? 'bad' : undefined} aria-live="polite"><strong>{approvals}</strong> {t.result(approvals)}</p>
      <figcaption>{t.caption}</figcaption>
    </figure>
  )
}

const ticket = {
  en: { name: 'Wusool', line: 'Live buses and QR tickets for the University of Kufa', open: 'Scan or tap to open', code: 'QR code that opens wusool.to' },
  ar: { name: 'وصول', line: 'حافلات مباشرة وتذاكر QR لجامعة الكوفة', open: 'امسح الرمز أو اضغط لفتح', code: 'رمز QR يفتح wusool.to' },
}

// https://wusool.to/en as a version 2 QR code with medium error correction, one subpath per run of dark modules.
const wusoolCode = 'M0 0h7v1h-7zM8 0h1v1h-1zM11 0h2v1h-2zM14 0h1v1h-1zM16 0h1v1h-1zM18 0h7v1h-7zM0 1h1v1h-1zM6 1h1v1h-1zM8 1h1v1h-1zM10 1h2v1h-2zM16 1h1v1h-1zM18 1h1v1h-1zM24 1h1v1h-1zM0 2h1v1h-1zM2 2h3v1h-3zM6 2h1v1h-1zM8 2h1v1h-1zM11 2h1v1h-1zM13 2h2v1h-2zM18 2h1v1h-1zM20 2h3v1h-3zM24 2h1v1h-1zM0 3h1v1h-1zM2 3h3v1h-3zM6 3h1v1h-1zM9 3h1v1h-1zM13 3h1v1h-1zM15 3h2v1h-2zM18 3h1v1h-1zM20 3h3v1h-3zM24 3h1v1h-1zM0 4h1v1h-1zM2 4h3v1h-3zM6 4h1v1h-1zM8 4h1v1h-1zM14 4h1v1h-1zM16 4h1v1h-1zM18 4h1v1h-1zM20 4h3v1h-3zM24 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM9 5h3v1h-3zM14 5h1v1h-1zM16 5h1v1h-1zM18 5h1v1h-1zM24 5h1v1h-1zM0 6h7v1h-7zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h7v1h-7zM9 7h1v1h-1zM13 7h1v1h-1zM16 7h1v1h-1zM0 8h1v1h-1zM3 8h6v1h-6zM14 8h2v1h-2zM17 8h1v1h-1zM20 8h1v1h-1zM22 8h3v1h-3zM0 9h1v1h-1zM2 9h4v1h-4zM9 9h1v1h-1zM13 9h3v1h-3zM17 9h1v1h-1zM19 9h5v1h-5zM0 10h1v1h-1zM5 10h4v1h-4zM12 10h2v1h-2zM15 10h1v1h-1zM18 10h2v1h-2zM21 10h1v1h-1zM24 10h1v1h-1zM1 11h1v1h-1zM8 11h1v1h-1zM10 11h2v1h-2zM15 11h1v1h-1zM18 11h2v1h-2zM21 11h4v1h-4zM0 12h2v1h-2zM3 12h1v1h-1zM5 12h4v1h-4zM10 12h2v1h-2zM13 12h2v1h-2zM16 12h1v1h-1zM18 12h1v1h-1zM24 12h1v1h-1zM0 13h1v1h-1zM2 13h1v1h-1zM4 13h2v1h-2zM7 13h1v1h-1zM9 13h1v1h-1zM12 13h1v1h-1zM14 13h2v1h-2zM17 13h1v1h-1zM20 13h1v1h-1zM23 13h1v1h-1zM0 14h2v1h-2zM6 14h1v1h-1zM14 14h3v1h-3zM18 14h1v1h-1zM20 14h5v1h-5zM0 15h1v1h-1zM2 15h2v1h-2zM7 15h1v1h-1zM10 15h1v1h-1zM12 15h3v1h-3zM17 15h1v1h-1zM19 15h1v1h-1zM21 15h2v1h-2zM24 15h1v1h-1zM0 16h1v1h-1zM4 16h3v1h-3zM11 16h2v1h-2zM16 16h5v1h-5zM22 16h2v1h-2zM8 17h1v1h-1zM11 17h1v1h-1zM16 17h1v1h-1zM20 17h1v1h-1zM22 17h2v1h-2zM0 18h7v1h-7zM8 18h3v1h-3zM12 18h3v1h-3zM16 18h1v1h-1zM18 18h1v1h-1zM20 18h1v1h-1zM24 18h1v1h-1zM0 19h1v1h-1zM6 19h1v1h-1zM8 19h4v1h-4zM13 19h1v1h-1zM15 19h2v1h-2zM20 19h1v1h-1zM24 19h1v1h-1zM0 20h1v1h-1zM2 20h3v1h-3zM6 20h1v1h-1zM8 20h1v1h-1zM11 20h1v1h-1zM13 20h1v1h-1zM15 20h6v1h-6zM23 20h2v1h-2zM0 21h1v1h-1zM2 21h3v1h-3zM6 21h1v1h-1zM8 21h2v1h-2zM12 21h2v1h-2zM15 21h1v1h-1zM17 21h2v1h-2zM23 21h2v1h-2zM0 22h1v1h-1zM2 22h3v1h-3zM6 22h1v1h-1zM11 22h1v1h-1zM13 22h1v1h-1zM16 22h2v1h-2zM20 22h5v1h-5zM0 23h1v1h-1zM6 23h1v1h-1zM10 23h4v1h-4zM19 23h2v1h-2zM22 23h3v1h-3zM0 24h7v1h-7zM8 24h6v1h-6zM16 24h1v1h-1zM21 24h1v1h-1zM24 24h1v1h-1z'

export const BusTicket: Figure = ({ language }) => {
  const t = ticket[language]

  return (
    <figure className="figure ticket-figure">
      <div className="route" aria-hidden="true">
        <i /><i /><i /><i /><i />
        <span className="route-bus"><svg viewBox="0 0 44 28"><path fill="#ffd27a" d="M4 2h33a5 5 0 0 1 5 4.4L43 16v6a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V5a3 3 0 0 1 3-3Z" /><path fill="#131b33" d="M5 6h7v8H5zM14 6h7v8h-7zM23 6h7v8h-7zM32 6h5.4l1 8H32z" /><circle cx="11" cy="24" r="4" fill="#131b33" /><circle cx="33" cy="24" r="4" fill="#131b33" /></svg></span>
      </div>
      <a className="ticket" href="https://wusool.to/en" target="_blank" rel="noreferrer">
        <span className="ticket-stub"><span><strong>{t.name}</strong>{t.line}</span><span>{t.open} <bdi>wusool.to</bdi></span></span>
        <span className="ticket-code"><svg viewBox="0 0 25 25" role="img" aria-label={t.code}><path fill="#131b33" d={wusoolCode} /></svg></span>
      </a>
    </figure>
  )
}

const grads = {
  en: { desktop: gradsDesktopEn, webp: gradsDesktopEnWebp, phone: gradsPhoneEn, alt: 'The front page of the University of Kufa employment platform, with a job search by title and province' },
  ar: { desktop: gradsDesktopAr, webp: gradsDesktopArWebp, phone: gradsPhoneAr, alt: 'الصفحة الأولى لمنصة جامعة الكوفة للتوظيف، وفيها بحث عن الوظائف حسب المسمى والمحافظة' },
}

export const GradsPlatform: Figure = ({ language }) => {
  const shot = grads[language]

  return (
    <figure className="figure shot-figure">
      <picture>
        <source type="image/avif" media="(max-width: 560px)" srcSet={shot.phone} width="780" height="1130" />
        <source type="image/avif" srcSet={shot.desktop} />
        <img src={shot.webp} width="1920" height="824" loading="lazy" decoding="async" alt={shot.alt} />
      </picture>
    </figure>
  )
}

import React from 'react'
import { useLanguage } from '../i18n/language'

const steps = {
  en: [
    ['doctor', 'reports the installed CLIs and whether they are ready'],
    ['route', 'picks the backend, the model and the effort, and gives the reason'],
    ['start', 'opens a persistent session'],
    ['prompt', 'sends one turn at a time'],
    ['wait', 'returns the state, the new events and the result'],
  ],
  ar: [
    ['doctor', 'يعرض الأدوات المثبّتة ومدى جاهزيتها'],
    ['route', 'يحدّد الأداة والنموذج ومستوى الجهد، ويذكر السبب'],
    ['start', 'يفتح جلسة دائمة'],
    ['prompt', 'يرسل دورة واحدة في كل مرة'],
    ['wait', 'يعيد الحالة والأحداث الجديدة والنتيجة'],
  ],
}

/** RelayRook has no screen to show, so its commands take that place. */
export const RelaySteps: React.FC = () => {
  const { language } = useLanguage()

  return <ol className="steps on-red" dir="ltr">{steps[language].map(([command, does]) => <li key={command}><code>{command}</code><span lang={language} dir="auto">{does}</span></li>)}</ol>
}

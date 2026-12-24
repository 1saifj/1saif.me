import React, { useRef, useState } from 'react'
import type { Language } from '../i18n/language'

const copy = {
  en: {
    hide: 'Hide',
    show: 'Show again',
    hidden: 'Hidden',
    block: 'Block',
    unblock: 'Unblock',
    blocked: 'Blocked',
    confirm: (login: string) => `Block @${login} with all their comments and likes?`,
    cancel: 'Cancel',
    failed: 'Not saved. Try again.',
  },
  ar: {
    hide: 'إخفاء',
    show: 'إظهار',
    hidden: 'مخفي',
    block: 'حظر',
    unblock: 'إلغاء الحظر',
    blocked: 'محظور',
    confirm: (login: string) => `أتحظر \u2066@${login}\u2069 مع كل تعليقات هذا الحساب وإعجاباته؟`,
    cancel: 'إلغاء',
    failed: 'لم يُحفظ. حاول مرة أخرى.',
  },
}

export type CommentAction = 'hide' | 'show' | 'block' | 'unblock'

interface Props {
  language: Language
  slug: string
  id: number
  login: string
  hidden?: boolean
  blocked?: boolean
  onDone: (action: CommentAction) => void
  children?: React.ReactNode
}

// The owner's tools for a comment of someone else. Only the owner's browser loads this file.
const CommentTools: React.FC<Props> = ({ language, slug, id, login, hidden, blocked, onDone, children }) => {
  const t = copy[language]
  const [asking, setAsking] = useState(false)
  const [failed, setFailed] = useState(false)
  // Each step swaps the buttons, so the first new one takes the focus of the one that went.
  const used = useRef(false)

  async function run(action: CommentAction) {
    setFailed(false)

    const response = await fetch(`/api/posts/${slug}/comments/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }) }).catch(() => undefined)

    if (!response?.ok) {
      setFailed(true)

      return
    }

    used.current = true
    setAsking(false)
    onDone(action)
  }

  function ask(next: boolean) {
    used.current = true
    setFailed(false)
    setAsking(next)
  }

  const problem = <span className="post-comment-question" data-tone="error" role="status">{failed ? t.failed : ''}</span>

  if (asking) return (
    <div key="ask" className="post-comment-actions" role="group" aria-labelledby={`block-${id}`} onKeyDown={event => { if (event.key === 'Escape') ask(false) }}>
      <span id={`block-${id}`} className="post-comment-question">{t.confirm(login)}</span>
      <button type="button" className="post-comment-delete" autoFocus onClick={() => void run('block')}>{t.block}</button>
      <button type="button" onClick={() => ask(false)}>{t.cancel}</button>
      {problem}
    </div>
  )

  if (blocked || hidden) return (
    <div key="off" className="post-comment-actions">
      <span className="post-comment-question">{blocked ? t.blocked : t.hidden}</span>
      <button type="button" autoFocus={used.current} onClick={() => void run(blocked ? 'unblock' : 'show')}>{blocked ? t.unblock : t.show}</button>
      {problem}
    </div>
  )

  return (
    <div key="on" className="post-comment-actions">
      {children}
      <button type="button" autoFocus={used.current} onClick={() => void run('hide')}>{t.hide}</button>
      <button type="button" className="post-comment-delete" onClick={() => ask(true)}>{t.block}</button>
      {problem}
    </div>
  )
}

export default CommentTools

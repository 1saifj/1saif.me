import { act } from 'react'
import { createRoot, Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PostReactions } from './PostReactions'

// React reads this flag to allow act() outside a test renderer.
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

let reveal: () => void = () => {}

class FakeObserver {
  constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
    reveal = () => callback([{ isIntersecting: true }])
  }

  observe() {}

  disconnect() {}
}

let root: Root

let container: HTMLDivElement

const loaded = { likes: 2, comments: [{ id: 1, body: 'First line\nsecond line', createdAt: 1793221200000, author: { id: 7, login: 'ali', name: '<b>Ali</b>' } }] }

// The Worker sets this cookie at sign-in; jsdom refuses __Host- cookies on http, so the getter is stubbed.
const signIn = () => vi.spyOn(document, 'cookie', 'get').mockReturnValue(`__Host-viewer=${btoa(JSON.stringify({ id: 42, login: 'octocat', name: 'The Octocat' }))}`)

async function render(answers: (() => Promise<Response>)[], inView = true) {
  const fetch = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () => (answers.shift() ?? (async () => Response.json({}, { status: 500 })))())

  vi.stubGlobal('fetch', fetch)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  await act(async () => root.render(<PostReactions slug="a-post" title="A post" language="en" />))

  if (inView) await act(async () => reveal())

  return fetch
}

const like = () => container.querySelector<HTMLElement>('.post-like-button')!

// React tracks the value through the native setter, so a plain assignment would not reach onChange.
async function type(area: HTMLTextAreaElement, value: string) {
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(area, value)
  await act(async () => area.dispatchEvent(new Event('input', { bubbles: true })))
}

const own = { id: 2, body: 'Mine', createdAt: 1793221300000, editedAt: null, author: { id: 42, login: 'octocat', name: 'The Octocat' } }

const withOwn = { ...loaded, comments: [...loaded.comments, own] }

const count = () => container.querySelector('.post-like-count')!.textContent

const box = () => container.querySelector<HTMLTextAreaElement>('.post-comment-form textarea')!

const open = () => act(async () => box().focus())

// jsdom does not lay out, so it has no scrollIntoView.
const scrolled = vi.fn()

beforeEach(() => {
  scrolled.mockClear()
  Object.assign(Element.prototype, { scrollIntoView: scrolled })
  vi.stubGlobal('IntersectionObserver', FakeObserver)
  sessionStorage.clear()
})

afterEach(() => {
  history.replaceState(null, '', location.pathname)
  act(() => root.unmount())
  container.remove()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('PostReactions', () => {
  it('loads once in view and shows comments as plain text', async () => {
    const fetch = await render([async () => Response.json(loaded)])

    expect(fetch.mock.calls).toEqual([['/api/posts/a-post']])
    expect(count()).toBe('2 likes')
    expect(container.querySelector('.post-comment-meta strong')!.textContent).toBe('<b>Ali</b>')
    expect(container.querySelector('.post-comments b')).toBeNull()
    expect(container.querySelector('.post-comment-meta a')!.getAttribute('href')).toBe('https://github.com/ali')
  })

  it('is one line until the reader uses it, and says nothing about an empty list', async () => {
    await render([async () => Response.json({ likes: 0, comments: [] })])

    expect(container.textContent).toBe('Likewith GitHubCommentsWrite a comment')
    expect(container.querySelector('.comment-toolbar')).toBeNull()

    await open()
    expect(container.querySelectorAll('.comment-tool')).toHaveLength(9)
    expect(container.querySelector('.post-comment-form .github-signin')!.getAttribute('href')).toBe('/api/auth/github?return=%2Fblog%2Fa-post')
  })

  it('keeps what a signed-out reader wrote over a reload, and offers it as an email', async () => {
    await render([async () => Response.json(loaded)])
    await type(box(), 'Is 100% & more fine?')

    expect(container.querySelector('.post-comment-as a')!.getAttribute('href')).toBe('mailto:hello@1saif.me?subject=A%20post&body=Is%20100%25%20%26%20more%20fine%3F')

    act(() => root.unmount())
    container.remove()
    await render([async () => Response.json(loaded)])
    expect(box().value).toBe('Is 100% & more fine?')
    expect(container.querySelector('.post-comment-form .github-signin')).not.toBeNull()
  })

  it('takes Ctrl+Enter of a signed-out reader to GitHub and posts nothing', async () => {
    const fetch = await render([async () => Response.json(loaded)])
    const left = vi.fn((event: Event) => event.preventDefault())

    container.addEventListener('click', left)
    await type(box(), 'Hello')
    await act(async () => box().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true })))

    expect(left).toHaveBeenCalledTimes(1)
    expect(sessionStorage.getItem('comment-intent:a-post')).toBe('comment')
    expect(sessionStorage.getItem('comment-draft:a-post')).toBe('Hello')
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('shows the first letter of the name when a picture does not load', async () => {
    await render([async () => Response.json({ ...loaded, comments: [own] })])
    const picture = container.querySelector<HTMLImageElement>('.post-comments img')!

    expect(picture.closest<HTMLElement>('.avatar')!.dataset.letter).toBe('T')
    await act(async () => picture.dispatchEvent(new Event('error')))
    expect(picture.hidden).toBe(true)
  })

  it('sends a signed-out reader to GitHub and keeps the like for the way back', async () => {
    await render([async () => Response.json(loaded)])
    // jsdom cannot navigate, so the link only records the click.
    container.addEventListener('click', event => event.preventDefault())

    expect(like().tagName).toBe('A')
    expect(like().getAttribute('href')).toBe('/api/auth/github?return=%2Fblog%2Fa-post')
    await act(async () => like().click())
    expect(sessionStorage.getItem('like-intent:a-post')).toBe('1')
  })

  it('shows the signed-in reader\'s own like from its own request', async () => {
    signIn()
    const fetch = await render([async () => Response.json({ liked: true }), async () => Response.json(loaded)])

    expect(fetch.mock.calls.map(([url]) => url)).toEqual(['/api/posts/a-post/like', '/api/posts/a-post'])
    expect(like().getAttribute('aria-pressed')).toBe('true')
  })

  it('shows the count from the reader\'s own request, because the cached post reply may be older', async () => {
    signIn()
    await render([async () => Response.json({ likes: 3, liked: true }), async () => Response.json(loaded)])

    expect(count()).toBe('3 likes')
  })

  it('sends the like clicked before the sign-in, and its count wins over the cached one', async () => {
    signIn()
    sessionStorage.setItem('like-intent:a-post', '1')
    const fetch = await render([async () => Response.json({ likes: 3, liked: true }), async () => Response.json(loaded)])

    expect(fetch.mock.calls[0][1]?.method).toBe('PUT')
    expect(like().getAttribute('aria-pressed')).toBe('true')
    expect(count()).toBe('3 likes')
    expect(sessionStorage.getItem('like-intent:a-post')).toBeNull()
  })

  it('puts the like back when the request fails', async () => {
    signIn()
    await render([async () => Response.json({ liked: false }), async () => Response.json(loaded), async () => Response.json({ error: 'rate' }, { status: 429 })])
    await act(async () => like().click())

    expect(like().getAttribute('aria-pressed')).toBe('false')
    expect(count()).toBe('The like was not saved. Try again.')
  })

  it('takes the server count and state after a like', async () => {
    signIn()
    const fetch = await render([async () => Response.json({ liked: false }), async () => Response.json(loaded), async () => Response.json({ likes: 3, liked: true })])

    await act(async () => like().click())

    expect(like().getAttribute('aria-pressed')).toBe('true')
    expect(count()).toBe('3 likes')
    const [, init] = fetch.mock.calls[2]

    expect(init?.method).toBe('PUT')
    expect(JSON.parse(String(init?.body))).toEqual({ language: 'en' })
  })

  it('turns the button back into the sign-in link when the session has ended', async () => {
    signIn()
    await render([async () => Response.json({ liked: false }), async () => Response.json(loaded), async () => Response.json({ error: 'auth' }, { status: 401 })])
    vi.spyOn(document, 'cookie', 'get').mockReturnValue('')
    await act(async () => like().click())

    expect(like().tagName).toBe('A')
    expect(count()).toBe('Sign in with GitHub to like this post.')
  })

  it('says so when a blocked account\'s like is not stored', async () => {
    signIn()
    await render([async () => Response.json({ likes: 2, liked: false }), async () => Response.json(loaded), async () => Response.json({ likes: 2, liked: false })])
    await act(async () => like().click())

    expect(like().getAttribute('aria-pressed')).toBe('false')
    expect(count()).toBe('This account cannot like posts here.')
  })

  it('says when the account has reached the daily comment limit on this post', async () => {
    signIn()
    await render([async () => Response.json({ likes: 2, liked: false }), async () => Response.json(loaded), async () => Response.json({ error: 'daily' }, { status: 429 })])
    await type(container.querySelector('textarea')!, 'One more')
    await act(async () => container.querySelector('form')!.requestSubmit())

    expect(container.querySelector('.post-comment-form [role="status"]')!.textContent).toBe('You posted 10 comments on this post today. Try again tomorrow.')
    expect(box().value).toBe('One more')
  })

  it('edits the reader\'s own comment in the same editor, then marks it edited', async () => {
    signIn()
    const fetch = await render([async () => Response.json({ likes: 2, liked: false }), async () => Response.json(withOwn), async () => Response.json({ ...own, body: 'Mine, **fixed**', editedAt: 1793221400000 })])
    const edits = () => container.querySelectorAll<HTMLButtonElement>('.post-comment-edit')

    expect(edits()).toHaveLength(1)
    await act(async () => edits()[0].click())
    const area = container.querySelector<HTMLTextAreaElement>('.post-comment-editing textarea')!

    expect(area.value).toBe('Mine')
    expect(document.activeElement).toBe(area)
    expect(container.querySelector('.post-comment-editing .comment-toolbar')).not.toBeNull()
    // Two editors are open, so their IDs differ.
    expect(new Set([...container.querySelectorAll('textarea')].map(item => item.id)).size).toBe(2)

    await type(area, 'Mine, **fixed**')
    await act(async () => container.querySelector<HTMLFormElement>('.post-comment-editing')!.requestSubmit())

    const [url, init] = fetch.mock.calls[2]

    expect(url).toBe('/api/posts/a-post/comments/2')
    expect(init?.method).toBe('PATCH')
    expect(Object.fromEntries(new URLSearchParams(String(init?.body)))).toEqual({ message: 'Mine, **fixed**', language: 'en' })
    expect(container.querySelector('.post-comment-editing')).toBeNull()
    expect(container.querySelector('#comment-2 .post-comment-body')!.innerHTML).toContain('<strong>fixed</strong>')
    expect(container.querySelector('.post-comment-edited')!.textContent).toContain('edited')
    expect(document.activeElement).toBe(edits()[0])
  })

  it('sends no request for an unchanged edit, and keeps the editor open with the reason on a refusal', async () => {
    signIn()
    const fetch = await render([async () => Response.json({ likes: 2, liked: false }), async () => Response.json(withOwn), async () => Response.json({ error: 'edits' }, { status: 429 })])
    const edit = () => container.querySelector<HTMLButtonElement>('.post-comment-edit')!
    const form = () => container.querySelector<HTMLFormElement>('.post-comment-editing')

    await act(async () => edit().click())
    await act(async () => form()!.requestSubmit())
    expect(form()).toBeNull()
    expect(fetch).toHaveBeenCalledTimes(2)

    await act(async () => edit().click())
    await type(form()!.querySelector('textarea')!, 'Changed')
    await act(async () => form()!.requestSubmit())
    expect(form()!.querySelector('[role="status"]')!.textContent).toBe('This comment has reached its limit of 10 edits.')

    await act(async () => form()!.querySelector<HTMLButtonElement>('.post-comment-cancel')!.click())
    expect(form()).toBeNull()
    expect(container.querySelector('#comment-2 .post-comment-body')!.textContent).toBe('Mine')
    expect(container.querySelector('.post-comment-edited')).toBeNull()
    expect(fetch).toHaveBeenCalledTimes(3)
  })

  it('asks before a delete inside the comment, and keeps focus on a real control', async () => {
    signIn()
    const fetch = await render([async () => Response.json({ likes: 2, liked: false }), async () => Response.json(withOwn), async () => Response.json({ id: 2 })])
    const remove = () => container.querySelector<HTMLButtonElement>('.post-comment-delete')!

    await act(async () => remove().click())
    const question = container.querySelector('.post-comment-actions[role="group"]')!

    expect(question.textContent).toContain('Delete this comment for good?')
    expect(document.activeElement).toBe(remove())

    await act(async () => question.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })))
    expect(container.querySelector('.post-comment-actions[role="group"]')).toBeNull()
    expect(document.activeElement).toBe(remove())
    expect(fetch).toHaveBeenCalledTimes(2)

    await act(async () => remove().click())
    await act(async () => remove().click())

    expect(fetch.mock.calls[2][1]?.method).toBe('DELETE')
    expect(container.querySelectorAll('.post-comments li')).toHaveLength(1)
    expect(document.activeElement).toBe(container.querySelector('#comments-title'))
  })

  it('shows the newest first, the count, the Author badge on Saif\'s comments and a relative time with the full date on hover', async () => {
    const saif = { ...own, author: { id: 31359390, login: '1saifj', name: 'Saif' }, createdAt: Date.now() - 5 * 60_000 }

    await render([async () => Response.json({ ...loaded, comments: [...loaded.comments, saif] })])

    expect(container.querySelector('#comments-title')!.textContent).toBe('Comments2')
    expect([...container.querySelectorAll('.post-comment-badge')].map(item => item.closest('li')!.querySelector('strong')!.textContent)).toEqual(['Saif'])
    const time = container.querySelector('time')!

    expect(time.textContent).toBe('5 minutes ago')
    expect(time.getAttribute('title')).toMatch(/\d{4}/)
  })

  it('keeps Post off until there is text, sends on Ctrl+Enter, then closes the box and goes to the comment under it', async () => {
    signIn()
    sessionStorage.setItem('comment-draft:a-post', 'Saved before the reload')
    const fetch = await render([async () => Response.json({ likes: 2, liked: false }), async () => Response.json(loaded), async () => Response.json({ ...own, id: 3, body: 'Typed' })])
    const area = container.querySelector('textarea')!
    const post = () => container.querySelector<HTMLButtonElement>('.post-comment-form [type="submit"]')!

    expect(area.value).toBe('Saved before the reload')
    await type(area, '  ')
    expect(post().disabled).toBe(true)
    expect(sessionStorage.getItem('comment-draft:a-post')).toBe('  ')

    await type(area, 'Typed')
    expect(post().disabled).toBe(false)
    expect(sessionStorage.getItem('comment-draft:a-post')).toBe('Typed')
    await act(async () => area.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true })))

    expect(fetch.mock.calls[2][1]?.method).toBe('POST')
    expect(container.querySelector('.post-comments li')!.textContent).toContain('Typed')
    expect(container.querySelector('.is-fresh')!.id).toBe('comment-3')
    expect(sessionStorage.getItem('comment-draft:a-post')).toBeNull()
    expect(box().value).toBe('')
    expect(post()).toBeNull()
    expect(document.activeElement).toBe(container.querySelector('#comment-3 .post-comment-permalink'))
    expect(container.querySelector('.post-like [aria-live]')!.textContent).toBe('Your comment is posted.')
  })

  it('keeps the draft saved for the way back from GitHub while the page is signed out', async () => {
    sessionStorage.setItem('comment-draft:a-post', 'Written before the session ended')
    await render([async () => Response.json(loaded)])

    expect(sessionStorage.getItem('comment-draft:a-post')).toBe('Written before the session ended')
  })

  it('clears the drafts and likes kept for every post on sign-out, so the next account in the tab gets none', async () => {
    signIn()
    const fetch = await render([async () => Response.json({ likes: 2, liked: false }), async () => Response.json(loaded), async () => new Response(null, { status: 204 })])

    await type(container.querySelector('textarea')!, 'Half written')
    sessionStorage.setItem('comment-draft:other-post', 'Private thoughts')
    sessionStorage.setItem('like-intent:other-post', '1')
    sessionStorage.setItem('comment-intent:other-post', '1')
    sessionStorage.setItem('theme', 'dark')
    await act(async () => container.querySelector<HTMLButtonElement>('.post-comment-as button')!.click())

    expect(fetch.mock.calls[2][0]).toBe('/api/auth/logout')
    expect(Object.keys(sessionStorage)).toEqual(['theme'])
    expect(document.activeElement).toBe(container.querySelector('#comments-title'))
  })

  const replyBox = () => container.querySelector<HTMLTextAreaElement>('.post-comment-replying textarea')

  const button = (id: number, name: string) => [...container.querySelectorAll<HTMLButtonElement>(`#comment-${id} button`)].find(item => item.textContent === name)

  const press = (id: number, name: string) => act(async () => button(id, name)!.click())

  const answer = { ...own, id: 3, body: 'An answer', replyTo: 1 }

  it('puts each reply under the comment it answers, newest thread first, and keeps the replies of a removed comment', async () => {
    await render([async () => Response.json({ likes: 0, comments: [...loaded.comments, own, answer, { ...answer, id: 5 }, { ...answer, id: 6, replyTo: 4 }] })])

    expect(container.querySelector('#comments-title')!.textContent).toBe('Comments5')
    expect([...container.querySelectorAll('.post-comments > ol > li')].map(thread => [...thread.querySelectorAll('.post-comment')].map(item => item.id))).toEqual([['comment-6'], ['comment-2'], ['comment-1', 'comment-3', 'comment-5']])
    expect(container.querySelector('.post-comments li')!.firstElementChild!.textContent).toBe('This comment was removed.')
  })

  it('answers under the comment, and shows the reply in its thread', async () => {
    signIn()
    const fetch = await render([async () => Response.json({ likes: 2, liked: false }), async () => Response.json(withOwn), async () => Response.json({ error: 'rate' }, { status: 429 }), async () => Response.json(answer, { status: 201 })])

    await type(box(), 'My own point')
    await press(1, 'Reply')
    expect(document.activeElement).toBe(replyBox())
    expect(replyBox()!.placeholder).toBe('Reply to <b>Ali</b>')
    expect(button(1, 'Reply')!.disabled).toBe(true)
    await type(replyBox()!, 'An answer')
    await act(async () => replyBox()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', metaKey: true, bubbles: true })))
    expect(container.querySelector('.post-comment-replying [role="status"]')!.textContent).toBe('Too many comments were sent. Wait a minute, then try again.')
    expect(replyBox()!.value).toBe('An answer')

    await press(1, 'Reply')
    expect(String(fetch.mock.calls[3][1]!.body)).toBe('message=An+answer&language=en&replyTo=1')
    expect(replyBox()).toBeNull()
    expect(container.querySelector('.post-comment-replies #comment-3.is-fresh')!.textContent).toContain('An answer')
    expect(document.activeElement).toBe(container.querySelector('#comment-3 .post-comment-permalink'))
    // The new comment above is another text and stays.
    expect(box().value).toBe('My own point')
    expect(sessionStorage.getItem('comment-draft:a-post:reply')).toBeNull()
  })

  it('starts a reply with the selected words as a quote, and moves an open reply with its text', async () => {
    signIn()
    await render([async () => Response.json({ likes: 2, liked: false }), async () => Response.json(withOwn)])
    const words = document.createRange()

    words.selectNodeContents(container.querySelector('#comment-1 .post-comment-body p')!.firstChild!)
    window.getSelection()!.removeAllRanges()
    window.getSelection()!.addRange(words)
    await press(1, 'Reply')
    expect(replyBox()!.value).toBe('> First line\n\n')
    expect(replyBox()!.selectionStart).toBe(replyBox()!.value.length)

    await press(2, 'Reply')
    expect(container.querySelector('#comment-1 textarea')).toBeNull()
    expect(container.querySelector<HTMLTextAreaElement>('#comment-2 textarea')!.value).toBe('> First line\n\n')

    // Escape keeps a reply with text; Cancel drops it and gives the focus back.
    await act(async () => replyBox()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })))
    expect(replyBox()).not.toBeNull()
    await press(2, 'Cancel')
    expect(document.activeElement).toBe(button(2, 'Reply'))
    window.getSelection()!.removeAllRanges()
    await press(2, 'Reply')
    expect(replyBox()!.value).toBe('')
    await act(async () => replyBox()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })))
    expect(document.activeElement).toBe(button(2, 'Reply'))
  })

  it('keeps the reply of a signed-out reader over a reload and the sign-in', async () => {
    await render([async () => Response.json(loaded)])
    await press(1, 'Reply')
    await type(replyBox()!, 'Kept')
    act(() => root.unmount())
    container.remove()

    const fetch = await render([async () => Response.json(loaded)])

    container.addEventListener('click', event => event.preventDefault())
    expect(replyBox()!.value).toBe('Kept')
    expect(document.activeElement).not.toBe(replyBox())
    await act(async () => replyBox()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true })))
    expect(sessionStorage.getItem('comment-intent:a-post')).toBe('reply')
    expect(fetch).toHaveBeenCalledTimes(1)
    act(() => root.unmount())
    container.remove()

    signIn()
    await render([async () => Response.json({ likes: 2, liked: false }), async () => Response.json(loaded)])
    expect(replyBox()!.value).toBe('Kept')
    expect(document.activeElement).toBe(replyBox())
  })

  it('gives the tools for the comments of others to the owner only', async () => {
    const saif = { ...own, id: 4, author: { id: 31359390, login: '1saifj', name: 'Saif' } }
    const list = { likes: 0, comments: [...loaded.comments, own, { ...loaded.comments[0], id: 3 }, saif] }

    signIn()
    await render([async () => Response.json({ likes: 0, liked: false }), async () => Response.json(list)])
    expect(container.textContent).not.toContain('Block')
    act(() => root.unmount())
    container.remove()

    vi.spyOn(document, 'cookie', 'get').mockReturnValue(`__Host-viewer=${btoa(JSON.stringify(saif.author))}`)
    const done = async () => Response.json({ id: 1 })
    const fetch = await render([async () => Response.json({ likes: 0, liked: false }), async () => Response.json(list), async () => Response.json({}, { status: 404 }), done, done, done, done])

    await act(async () => { await import('./CommentTools') })
    expect(button(4, 'Hide')).toBeUndefined()

    const tools = () => container.querySelector('#comment-1 .post-comment-actions')!.textContent

    await press(1, 'Hide')
    expect(tools()).toBe('ReplyHideBlockNot saved. Try again.')
    await press(1, 'Hide')
    expect(tools()).toBe('HiddenShow again')
    expect(document.activeElement).toBe(button(1, 'Show again'))
    await press(1, 'Show again')
    expect(tools()).toBe('ReplyHideBlock')

    await press(1, 'Block')
    expect(tools()).toBe('Block @ali with all their comments and likes?BlockCancel')
    await press(1, 'Cancel')
    expect(fetch).toHaveBeenCalledTimes(5)
    await press(1, 'Block')
    await press(1, 'Block')
    expect(tools()).toBe('BlockedUnblock')
    // Every comment of that account goes, and nobody else's.
    expect([...container.querySelectorAll('[data-off]')].map(item => item.id)).toEqual(['comment-3', 'comment-1'])
    await press(3, 'Unblock')
    expect(container.querySelectorAll('[data-off]')).toHaveLength(0)
    expect(fetch.mock.calls.slice(2).map(([url, init]) => [url, init!.method, init!.body])).toEqual([
      ['/api/posts/a-post/comments/1', 'PUT', '{"action":"hide"}'],
      ['/api/posts/a-post/comments/1', 'PUT', '{"action":"hide"}'],
      ['/api/posts/a-post/comments/1', 'PUT', '{"action":"show"}'],
      ['/api/posts/a-post/comments/1', 'PUT', '{"action":"block"}'],
      ['/api/posts/a-post/comments/3', 'PUT', '{"action":"unblock"}'],
    ])
  })

  it('keeps an edit with changes open when another Edit is clicked, and lets an unchanged one go', async () => {
    signIn()
    const second = { ...own, id: 3, body: 'Also mine' }

    await render([async () => Response.json({ likes: 2, liked: false }), async () => Response.json({ ...withOwn, comments: [...withOwn.comments, second] }), () => new Promise<Response>(() => {})])
    const edit = (id: number) => act(async () => container.querySelector<HTMLButtonElement>(`#comment-${id} .post-comment-edit`)!.click())
    const form = () => container.querySelector<HTMLFormElement>('.post-comment-editing')!

    await edit(2)
    await edit(3)
    expect(form().querySelector('textarea')!.value).toBe('Also mine')

    await type(form().querySelector('textarea')!, 'Also mine, changed')
    await edit(2)
    expect(form().querySelector('textarea')!.value).toBe('Also mine, changed')
    expect(form().querySelector('[role="status"]')!.textContent).toBe('Save or cancel this edit first.')
    expect(document.activeElement).toBe(form().querySelector('textarea'))

    // While the save is out, another Edit changes nothing, so Save cannot send it twice.
    await act(async () => form().requestSubmit())
    await edit(2)
    expect(form().querySelector<HTMLButtonElement>('[type="submit"]')!.disabled).toBe(true)
  })

  it('closes an unchanged edit on Escape, and asks before a reload drops a changed one', async () => {
    signIn()
    await render([async () => Response.json({ likes: 2, liked: false }), async () => Response.json(withOwn)])
    const edit = () => container.querySelector<HTMLButtonElement>('.post-comment-edit')!
    const form = () => container.querySelector<HTMLFormElement>('.post-comment-editing')
    const escape = () => act(async () => form()!.querySelector('textarea')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })))

    const unload = () => {
      const event = new Event('beforeunload', { cancelable: true })

      window.dispatchEvent(event)

      return event.defaultPrevented
    }

    await act(async () => edit().click())
    expect(unload()).toBe(false)
    await escape()
    expect(form()).toBeNull()
    expect(document.activeElement).toBe(edit())

    await act(async () => edit().click())
    await type(form()!.querySelector('textarea')!, 'Mine, changed')
    expect(unload()).toBe(true)
    await escape()
    expect(form()!.querySelector('textarea')!.value).toBe('Mine, changed')

    await act(async () => form()!.querySelector<HTMLButtonElement>('.post-comment-cancel')!.click())
    expect(unload()).toBe(false)
  })

  it('glows again on a second save of the same comment', async () => {
    signIn()
    await render([async () => Response.json({ likes: 2, liked: false }), async () => Response.json(withOwn), async () => Response.json({ ...own, body: 'One', editedAt: 1 }), async () => Response.json({ ...own, body: 'Two', editedAt: 2 })])
    const item = () => container.querySelector<HTMLElement>('#comment-2')!
    // jsdom has no AnimationEvent, and React then listens for the prefixed name.
    const glowEnds = (animationName: string) => Object.assign(new Event('webkitAnimationEnd', { bubbles: true }), { animationName })

    for (const body of ['One', 'Two']) {
      await act(async () => container.querySelector<HTMLButtonElement>('.post-comment-edit')!.click())
      await type(container.querySelector<HTMLTextAreaElement>('.post-comment-editing textarea')!, body)
      await act(async () => container.querySelector<HTMLFormElement>('.post-comment-editing')!.requestSubmit())
      expect(item().className).toBe('post-comment is-fresh')
      // The ::before glow ends on the comment itself; a code block's own animation inside it must not clear the mark.
      await act(async () => item().querySelector('.post-comment-body')!.dispatchEvent(glowEnds('other')))
      expect(item().className).toBe('post-comment is-fresh')
      await act(async () => item().dispatchEvent(glowEnds('post-comment-fresh')))
      expect(item().className).toBe('post-comment')
    }
  })

  it('continues a list on Enter, and ends it on Enter in an empty item', async () => {
    signIn()
    // jsdom has no execCommand, so the editor takes its setRangeText fallback.
    Object.assign(document, { execCommand: () => false })
    await render([async () => Response.json({ likes: 2, liked: false }), async () => Response.json(loaded)])
    const area = container.querySelector<HTMLTextAreaElement>('.post-comment-form textarea')!
    const enter = () => act(async () => area.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })))

    await type(area, '1. one')
    area.setSelectionRange(6, 6)
    await enter()
    expect(area.value).toBe('1. one\n2. ')
    await enter()
    expect(area.value).toBe('1. one\n')
    expect(sessionStorage.getItem('comment-draft:a-post')).toBe('1. one\n')
    Reflect.deleteProperty(document, 'execCommand')
  })

  it('brings a reader back to the comment box after a sign-in started there', async () => {
    await render([async () => Response.json(loaded)])
    container.addEventListener('click', event => event.preventDefault())
    await open()
    await act(async () => container.querySelector<HTMLElement>('.github-signin')!.click())
    expect(sessionStorage.getItem('comment-intent:a-post')).toBe('comment')
    act(() => root.unmount())
    container.remove()

    signIn()
    await render([async () => Response.json({ likes: 2, liked: false }), async () => Response.json(loaded)])
    expect(document.activeElement).toBe(container.querySelector('.post-comment-form textarea'))
    expect(sessionStorage.getItem('comment-intent:a-post')).toBeNull()
  })

  it('loads at once for a link to one comment and goes to it, or to the heading when it is gone', async () => {
    history.replaceState(null, '', '#comment-2')
    const fetch = await render([async () => Response.json(withOwn)], false)

    expect(fetch).toHaveBeenCalledTimes(1)
    // The browser scrolls to it itself, on a new fragment navigation.
    expect(container.querySelector(':target')).toBe(container.querySelector('#comment-2'))
    expect(scrolled).not.toHaveBeenCalled()
    expect(container.querySelector('#comment-2 .post-comment-permalink')!.getAttribute('href')).toBe('#comment-2')

    act(() => root.unmount())
    container.remove()
    history.replaceState(null, '', '#comment-99')
    await render([async () => Response.json(withOwn)], false)
    expect(scrolled.mock.contexts).toEqual([container.querySelector('#comments-title')])
  })

  // 200 without a list: the post stays on the page.
  it.each([503, 200])('loads the list again on Try again after a %i without one, with the button off while it runs', async status => {
    const fetch = await render([async () => Response.json({}, { status }), async () => Response.json(loaded)])
    const retry = container.querySelector<HTMLButtonElement>('.post-comments-retry')!

    expect(container.querySelector('.post-comments-note')!.textContent).toBe('The comments did not load. Try again')
    act(() => retry.click())
    expect(retry.getAttribute('aria-disabled')).toBe('true')
    // A second click while it runs sends nothing more.
    act(() => retry.click())
    await act(async () => {})

    expect(fetch).toHaveBeenCalledTimes(2)
    expect(container.querySelectorAll('.post-comments li')).toHaveLength(1)
    expect(container.querySelector('.post-comments-retry')).toBeNull()
    expect(document.activeElement).toBe(container.querySelector('#comments-title'))
  })

  it('keeps focus on Try again when the list fails to load again', async () => {
    await render([async () => Response.json({}, { status: 503 }), async () => Response.json({}, { status: 503 })])
    const retry = container.querySelector<HTMLButtonElement>('.post-comments-retry')!

    retry.focus()
    await act(async () => retry.click())

    expect(retry.getAttribute('aria-disabled')).toBe('false')
    expect(document.activeElement).toBe(retry)
  })

  it('locks the text while a post is out, so nothing typed then is lost', async () => {
    signIn()
    Object.assign(document, { execCommand: () => false })
    let answer: (response: Response) => void = () => {}

    await render([async () => Response.json({ likes: 2, liked: false }), async () => Response.json(loaded), () => new Promise<Response>(resolve => { answer = resolve })])
    const area = container.querySelector<HTMLTextAreaElement>('.post-comment-form textarea')!

    await type(area, '- one')
    area.setSelectionRange(5, 5)
    await act(async () => container.querySelector('form')!.requestSubmit())
    expect(area.readOnly).toBe(true)
    expect(container.querySelector<HTMLButtonElement>('.post-comment-form .comment-tool')!.disabled).toBe(true)
    await act(async () => area.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })))
    expect(area.value).toBe('- one')

    await act(async () => answer(Response.json({ ...own, id: 3, body: '- one' })))
    expect(container.querySelector<HTMLTextAreaElement>('.post-comment-form textarea')!.readOnly).toBe(false)
    Reflect.deleteProperty(document, 'execCommand')
  })

  it('says so when the like kept over the sign-in is refused or not stored', async () => {
    signIn()
    sessionStorage.setItem('like-intent:a-post', '1')
    await render([async () => Response.json({ error: 'rate' }, { status: 429 }), async () => Response.json(loaded)])
    expect(count()).toBe('The like was not saved. Try again.')

    act(() => root.unmount())
    container.remove()
    sessionStorage.setItem('like-intent:a-post', '1')
    await render([async () => Response.json({ likes: 2, liked: false }), async () => Response.json(loaded)])
    expect(count()).toBe('This account cannot like posts here.')
  })

  it('announces a failed like again when the next one fails too', async () => {
    signIn()
    let answer: (response: Response) => void = () => {}

    await render([async () => Response.json({ liked: false }), async () => Response.json(loaded), async () => Response.json({ error: 'rate' }, { status: 429 }), () => new Promise<Response>(resolve => { answer = resolve })])
    const region = container.querySelector('.post-like [aria-live]')!

    await act(async () => like().click())
    expect(region.textContent).toBe('The like was not saved. Try again.')
    act(() => like().click())
    expect(region.textContent).toBe('')
    await act(async () => answer(Response.json({ error: 'rate' }, { status: 429 })))
    expect(region.textContent).toBe('The like was not saved. Try again.')
  })

  it('treats a comment deleted in another tab as gone, and says why its edit cannot be saved', async () => {
    signIn()
    const second = { ...own, id: 3, body: 'Also mine' }

    await render([async () => Response.json({ likes: 2, liked: false }), async () => Response.json({ ...withOwn, comments: [...withOwn.comments, second] }), async () => Response.json({ error: 'comment' }, { status: 404 }), async () => Response.json({ error: 'comment' }, { status: 404 })])
    await act(async () => container.querySelector<HTMLButtonElement>('#comment-2 .post-comment-delete')!.click())
    await act(async () => container.querySelector<HTMLButtonElement>('#comment-2 .post-comment-delete')!.click())
    expect(container.querySelector('#comment-2')).toBeNull()

    await act(async () => container.querySelector<HTMLButtonElement>('#comment-3 .post-comment-edit')!.click())
    await type(container.querySelector<HTMLTextAreaElement>('.post-comment-editing textarea')!, 'Changed')
    await act(async () => container.querySelector<HTMLFormElement>('.post-comment-editing')!.requestSubmit())
    expect(container.querySelector('.post-comment-editing [role="status"]')!.textContent).toBe('This comment was deleted, so the edit cannot be saved.')
  })

  it('names the shortcut key of the reader\'s platform', async () => {
    signIn()
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel')
    await render([async () => Response.json({ likes: 2, liked: false }), async () => Response.json(loaded)])

    await open()
    expect(container.querySelector('.post-comment-form [type="submit"]')!.getAttribute('title')).toBe('⌘ Enter')
    expect(container.querySelector('.comment-tool[aria-label="Bold"]')!.getAttribute('title')).toBe('Bold (⌘ B)')
  })

  it('drops a like or a comment kept for a sign-in that did not finish', async () => {
    sessionStorage.setItem('like-intent:a-post', '1')
    sessionStorage.setItem('comment-intent:a-post', 'comment')
    await render([async () => Response.json(loaded)])

    expect(sessionStorage.getItem('like-intent:a-post')).toBeNull()
    expect(sessionStorage.getItem('comment-intent:a-post')).toBeNull()
  })
})

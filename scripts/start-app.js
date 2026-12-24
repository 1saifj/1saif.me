// Inline in the <head> of every page; scripts/prerender.mjs puts it there and fills in the app's file.
//
// Every page is prerendered, so the app only adds interactivity. It starts when the page is parsed and its first frame
// is on screen: earlier, it competes with both. #root names the files the page needs, so they load together and not one
// after another. A browser that does not report its first paint starts the app after load.
//
// Until the app answers, a press on a button is held: it runs once the app has started, and it cannot send a form,
// which would put the visitor's message in the address. The search keys are held too, or the browser takes them for its
// address bar. The phone menu is a native popover and opens without the app.
let started = false

let held

const hold = event => {
  const button = event.type === 'click'
    ? event.target.closest('button:not([popovertarget])')
    : (event.metaKey || event.ctrlKey) && event.key?.toLowerCase() === 'k' && document.querySelector('[aria-keyshortcuts]')

  if (!button) return

  event.preventDefault()
  held = button
}

const start = () => {
  if (started) return

  started = true

  for (const file of document.getElementById('root').dataset.files.split(' ')) {
    const link = document.createElement('link')

    link.rel = file.endsWith('.css') ? 'preload' : 'modulepreload'

    if (link.rel === 'preload') link.as = 'style'

    // As Vite's own links, or the browser fetches the stylesheet twice.
    link.crossOrigin = ''
    link.fetchPriority = 'low'
    link.href = `/${file}`
    document.head.append(link)
  }

  const script = document.createElement('script')

  script.type = 'module'
  script.fetchPriority = 'low'
  script.src = 'APP_ENTRY'
  document.head.append(script)
}

addEventListener('click', hold, true)

addEventListener('keydown', hold, true)

// App.tsx sends 'app' when the page answers.
addEventListener('app', () => {
  removeEventListener('click', hold, true)
  removeEventListener('keydown', hold, true)
  held?.click()
}, { once: true })

document.addEventListener('DOMContentLoaded', () => new PerformanceObserver(start).observe({ type: 'paint', buffered: true }))

addEventListener('load', () => requestAnimationFrame(() => setTimeout(start)))

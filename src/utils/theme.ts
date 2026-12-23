// The inline script in index.html sets html.dark before first paint; this only switches it.
export function toggleTheme() {
  const root = document.documentElement
  const next = root.classList.contains('dark') ? 'light' : 'dark'

  const apply = () => {
    root.classList.remove('light', 'dark')
    root.classList.add(next)
  }

  // Night comes down the page and day comes up it (data-sky in index.html), where the browser can and the visitor did not ask for less motion.
  if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    root.dataset.sky = next
    void document.startViewTransition(apply).finished.finally(() => delete root.dataset.sky)
  } else apply()

  try {
    localStorage.setItem('theme', next)
  } catch {
    // The choice still applies for this visit when storage is unavailable.
  }
}

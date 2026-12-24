import { expect, it } from 'vitest'
import { toggleTheme } from './theme'

it('gives the bar of the browser the colour of the page', () => {
  document.head.innerHTML = '<meta name="theme-color" content="#ffffff">'
  const seen = () => [document.documentElement.className, document.querySelector('meta')!.content]

  toggleTheme()
  expect(seen()).toEqual(['dark', '#0b0b0c'])
  toggleTheme()
  expect(seen()).toEqual(['light', '#ffffff'])
})

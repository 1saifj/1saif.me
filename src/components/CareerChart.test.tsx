import { renderToString } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { CareerChart } from './CareerChart'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('draws the same chart in a later year as on the day of the build', () => {
  vi.stubGlobal('BUILD_MONTH', 2026 * 12 + 11)

  const [built, later] = ['2026-12-24', '2027-03-02'].map(day => {
    vi.setSystemTime(new Date(day))

    return renderToString(<CareerChart language="en" present="Present" />)
  })

  expect(built).toContain('2026</li>')
  expect(later).toBe(built)
})

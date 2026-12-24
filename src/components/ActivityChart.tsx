import React, { useState } from 'react'

export interface Bar {
  name: string
  visitors: number
  before: number
}

interface Props {
  title: string
  // What the grey bars are, or nothing when there is no period before to compare with.
  before?: string
  bars: Bar[]
  chosen?: number
  rtl: boolean
  number: Intl.NumberFormat
  onChoose?: (index: number) => void
}

// A round number for the top of the chart.
function niceCeil(value: number) {
  const step = 10 ** Math.floor(Math.log10(value))

  return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map(factor => factor * step).find(candidate => candidate >= value && Number.isInteger(candidate)) ?? value
}

/** Visitors as bars, each in front of the same day of the period before. The whole plot is one control, so a narrow bar is easy to hit. */
export const ActivityChart: React.FC<Props> = ({ title, before, bars, chosen, rtl, number, onChoose }) => {
  const [active, setActive] = useState<number>()
  const at = active ?? chosen
  const bar = at === undefined ? undefined : bars[at]
  const peak = niceCeil(Math.max(1, ...bars.map(item => Math.max(item.visitors, before ? item.before : 0))))
  const height = (value: number) => (value / peak) * 100
  // About as wide in a week as in a month.
  const width = Math.min(0.45, bars.length / 75)
  const last = bars.length - 1

  const indexAt = (event: React.PointerEvent | React.MouseEvent) => {
    const { left, width } = event.currentTarget.getBoundingClientRect()
    const share = (event.clientX - left) / width

    return Math.min(last, Math.max(0, Math.floor((rtl ? 1 - share : share) * bars.length)))
  }

  function onKeyDown(event: React.KeyboardEvent) {
    const step = new Map([['ArrowRight', rtl ? -1 : 1], ['ArrowUp', 1], ['ArrowLeft', rtl ? 1 : -1], ['ArrowDown', -1], ['Home', -bars.length], ['End', bars.length]]).get(event.key)

    if (step) {
      event.preventDefault()
      setActive(Math.min(last, Math.max(0, (at ?? last) + step)))
    } else if ((event.key === 'Enter' || event.key === ' ') && at !== undefined && onChoose) {
      event.preventDefault()
      onChoose(at)
    }
  }

  return (
    <section className="activity-chart">
      <h2>{title}</h2>
      <p className="activity-readout" aria-hidden>
        {bar && <><span>{bar.name}</span><strong>{number.format(bar.visitors)}</strong></>}
        {before && <span className="activity-before">{bar ? number.format(bar.before) : before}</span>}
      </p>
      <span className="activity-peak" aria-hidden>{number.format(peak)}</span>
      <div
        className="activity-plot" role="slider" tabIndex={0} data-choose={onChoose ? '' : undefined}
        aria-label={title} aria-valuemin={1} aria-valuemax={bars.length} aria-valuenow={(at ?? last) + 1}
        aria-valuetext={`${(bar ?? bars[last]).name}: ${number.format((bar ?? bars[last]).visitors)}${before ? ` (${before}: ${number.format((bar ?? bars[last]).before)})` : ''}`}
        onPointerMove={event => setActive(indexAt(event))} onPointerDown={event => setActive(indexAt(event))} onPointerLeave={() => setActive(undefined)} onBlur={() => setActive(undefined)}
        onClick={event => onChoose?.(indexAt(event))} onKeyDown={onKeyDown}
      >
        <svg viewBox={`0 0 ${bars.length} 100`} preserveAspectRatio="none" aria-hidden>
          {before && bars.map((item, index) => <rect key={item.name} x={index + 0.5 - width} width={2 * width} y={100 - height(item.before)} height={height(item.before)} />)}
          {bars.map((item, index) => <rect key={item.name} x={index + 0.5 - width / 2} width={width} y={100 - height(item.visitors)} height={height(item.visitors)} data-on={index === at} />)}
        </svg>
      </div>
      <p className="activity-axis" aria-hidden><span>{bars[0].name}</span>{last > 0 && <span>{bars[last].name}</span>}</p>
    </section>
  )
}

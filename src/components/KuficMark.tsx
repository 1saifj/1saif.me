import React from 'react'

// سيف, my first name, in square Kufic: every stroke and every gap is one unit wide. The first and the last row are its three dots.
const rows = [
  '...X.........',
  '.............',
  '..XXX........',
  '..X.X........',
  'X.XXX.X.X.X.X',
  'X...X.X.X.X.X',
  'XXXXXXXXXXXXX',
  '.............',
  '.....X.X.....',
]

const draw = (row: string, y: number) => [...row.matchAll(/X+/g)].map(({ 0: run, index }) => `M${index} ${y}h${run.length}v1h-${run.length}z`).join('')

const paths = rows.map(draw)

const dots = paths[0] + paths[rows.length - 1]

const strokes = paths.slice(1, -1).join('')

export const KuficMark: React.FC = () => (
  <svg className="kufic-mark" viewBox="0 0 13 9" fill="currentColor" aria-hidden="true" focusable="false"><path d={strokes} /><path className="kufic-dots" d={dots} /></svg>
)

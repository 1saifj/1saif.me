import React from 'react'
import { type Brick, bricksOf, mortar } from '../utils/bricks'

// سيف, my first name, in square Kufic: every stroke and every gap is one brick wide.
const courses = [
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

const strokes = courses.map((course, y) => [...course.matchAll(/X+/g)].map(({ 0: run, index }) => `M${index} ${y}h${run.length}v1h-${run.length}z`).join('')).join('')

export const BrickRect: React.FC<React.SVGProps<SVGRectElement> & { brick: Brick }> = ({ brick: { x, y }, ...rest }) =>
  <rect x={x + mortar / 2} y={y + mortar / 2} width={1 - mortar} height={1 - mortar} {...rest} />

const bricks = bricksOf(courses)

export const KuficMark: React.FC = () => (
  <svg className="kufic-mark" viewBox="0 0 13 9" fill="currentColor" aria-hidden="true" focusable="false"><path d={strokes} /></svg>
)

export const KuficWall: React.FC = () => (
  <div className="brick-wall" aria-hidden="true">
    <svg viewBox="0 0 13 9" fill="currentColor" focusable="false">
      {bricks.map((brick, i) => <BrickRect key={`${brick.x}-${brick.y}`} brick={brick} style={{ '--i': i }} />)}
    </svg>
  </div>
)

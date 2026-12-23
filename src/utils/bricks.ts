export type Brick = { x: number; y: number }

// The joint between two bricks, as a part of one brick.
export const mortar = 1 / 16

// In the order a wall is laid: from the ground up, and each course from the right, as Arabic is written.
export const bricksOf = (rows: string[]): Brick[] =>
  rows.flatMap((row, y) => [...row.matchAll(/X/g)].map(({ index }) => ({ x: index, y }))).sort((a, b) => b.y - a.y || b.x - a.x)

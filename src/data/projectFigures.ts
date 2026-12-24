import { BusTicket, type Figure, GradsPlatform } from '../components/ProjectFigures'

// The projects that show the thing itself, by English name, which is their key everywhere else too.
// `kind` sets the size on the home page (.feature in index.html).
export const projectFigures = new Map<string, { kind: string; Figure: Figure }>([
  ['Wusool', { kind: 'is-wusool', Figure: BusTicket }],
  ['Kufa Grad Tracking Platform', { kind: 'is-grads', Figure: GradsPlatform }],
])

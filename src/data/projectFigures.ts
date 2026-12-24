import { ApprovalRace, BusTicket, type Figure, GradsPlatform, PlatformWall } from '../components/ProjectFigures'

// The projects that show the thing itself, by English name, which is their key everywhere else too.
// `kind` sets the size on the home page (.feature in index.html).
export const projectFigures = new Map<string, { kind: string; Figure: Figure }>([
  ['Backend Platform and Cloud Infrastructure', { kind: 'is-platform', Figure: PlatformWall }],
  ['Al Qaseh Financial Services', { kind: 'is-finance', Figure: ApprovalRace }],
  ['Wusool', { kind: 'is-wusool', Figure: BusTicket }],
  ['Kufa Grad Tracking Platform', { kind: 'is-grads', Figure: GradsPlatform }],
])

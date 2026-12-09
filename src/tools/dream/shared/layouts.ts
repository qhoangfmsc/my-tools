/** Ways to divide a 600×800 page into frames, comic style: the more dramatic the more diagonal the cuts. */
export const PAGE = { width: 600, height: 800 }

type Point = [number, number]
export interface Slot {
  points: Point[]
  /** Bounding box of a frame: coordinate origin and size of the drawing frame. */
  x: number
  y: number
  w: number
  h: number
  /** Area certain not to be covered by the cut lines, in frame coordinates. */
  safe: { x: number; y: number; w: number; h: number }
}

/** Four-corner polygon in order: top-left, top-right, bottom-right, bottom-left. */
function slot(points: Point[], safeArea?: [number, number, number, number]): Slot {
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  const x = Math.min(...xs)
  const y = Math.min(...ys)
  const [tl, tr, br, bl] = points as [Point, Point, Point, Point]
  const [left, top, right, bottom] = safeArea ?? [Math.max(tl[0], bl[0]), Math.max(tl[1], tr[1]), Math.min(tr[0], br[0]), Math.min(bl[1], br[1])]
  return { points, x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y, safe: { x: left - x, y: top - y, w: right - left, h: bottom - top } }
}
const box = (x0: number, y0: number, x1: number, y1: number) => slot([[x0, y0], [x1, y0], [x1, y1], [x0, y1]])

export const LAYOUTS: Record<string, { use: string; slots: Slot[] }> = {
  one: { use: 'one full-page panel: the climax, an overwhelming scene, waking up', slots: [box(10, 10, 590, 790)] },
  two: { use: 'two wide panels: slow pacing, before and after', slots: [box(10, 10, 590, 395), box(10, 405, 590, 790)] },
  three: { use: 'three panels: a normal opening, telling the story', slots: [box(10, 10, 590, 390), box(10, 400, 295, 790), box(305, 400, 590, 790)] },
  'three-slanted': {
    use: 'three slanted panels: something starts to feel off',
    slots: [
      slot([[10, 10], [590, 10], [590, 225], [10, 295]]),
      slot([[10, 307], [590, 237], [590, 535], [10, 480]]),
      slot([[10, 492], [590, 547], [590, 790], [10, 790]])
    ]
  },
  'four-grid': { use: 'four even cells: peaceful, one thing at a time', slots: [box(10, 10, 295, 395), box(305, 10, 590, 395), box(10, 405, 295, 790), box(305, 405, 590, 790)] },
  five: { use: 'five panels: many things in a row', slots: [box(10, 10, 295, 260), box(305, 10, 590, 260), box(10, 270, 590, 530), box(10, 540, 295, 790), box(305, 540, 590, 790)] },
  'four-dramatic': {
    use: 'four slanted panels: mounting tension',
    slots: [
      slot([[10, 10], [590, 10], [590, 175], [10, 280]]),
      slot([[10, 292], [590, 187], [590, 465], [10, 385]]),
      slot([[10, 397], [260, 431], [230, 790], [10, 790]]),
      slot([[272, 433], [590, 477], [590, 790], [242, 790]])
    ]
  },
  'four-strips': {
    use: 'four narrow slanted strips: chases, falling, fleeing',
    slots: [
      slot([[10, 10], [590, 10], [590, 165], [10, 215]]),
      slot([[10, 227], [590, 177], [590, 385], [10, 400]]),
      slot([[10, 412], [590, 397], [590, 565], [10, 615]]),
      slot([[10, 627], [590, 577], [590, 790], [10, 790]])
    ]
  },
  'six-zigzag': {
    use: 'six panels with a zigzag cut in the middle: two sides facing off',
    slots: [
      box(10, 10, 295, 220),
      box(305, 10, 590, 220),
      slot([[10, 230], [380, 230], [300, 400], [335, 415], [250, 570], [10, 570]], [10, 230, 250, 570]),
      slot([[392, 230], [590, 230], [590, 570], [262, 570], [347, 425], [312, 405]], [392, 230, 590, 570]),
      box(10, 580, 295, 790),
      box(305, 580, 590, 790)
    ]
  }
}

const BY_COUNT = ['one', 'two', 'three', 'four-grid', 'five', 'six-zigzag']

/** If the layout the AI chose does not match the frame count, switch to a layout with enough room. */
export function layoutFor(name: string, count: number): string {
  const found = LAYOUTS[name]
  if (found && found.slots.length === count) return name
  return BY_COUNT[Math.min(count, BY_COUNT.length) - 1] ?? 'one'
}

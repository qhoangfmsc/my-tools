/**
 * Building blocks of the layered hairstyles (drawn by `Hair`). Picture coordinates: the skull tops out at y -179, is
 * 36 wide each side of the centre, brows sit at -147, eyes at -133 (x ±17), ears at ±36..42 around -132, chin at -101,
 * shoulders around -100. The hair shell rises about 24 above the skull, chibi proportions without a long head.
 */
export type P = [number, number]
/**
 * A lock ending in a pointed tip `t`, `w` wide at its fullest. It starts at the style's whorl unless a root `r` is given.
 * `b` bends it sideways (positive = towards the right of the picture), `f` flicks the tip the same way, `wave` adds an
 * S-curve of that size along it.
 */
export interface Lock { t: P; w: number; r?: P; b?: number; f?: number; wave?: number }
/** Accessories and tied-up parts: buns, bows, hairpins, braids. */
export type Ornament =
  | { kind: 'bun'; at: P; r: number }
  | { kind: 'ribbon'; at: P; size: number; color?: string; tails?: number; angle?: number }
  | { kind: 'pin'; at: P; angle: number; color?: string }
  | { kind: 'braid'; from: P; to: P; w: number }
export interface Style {
  /** The whorl the locks spring from. */
  part: P
  /** The volume shell under the locks: crown height, half width, and how low it reaches at the sides. */
  cap: { top: number; side: number; low: number }
  /** Combed back: the hairline is drawn, arching this far above `cap.low`, and the forehead stays bare. */
  arch?: number
  /** Darker locks behind the head (and behind the body, for long hair). */
  back?: Lock[]
  /** Front locks, drawn in order: later ones lie on top. */
  locks: Lock[]
  /** Loose locks falling over a combed-back hairline, not cut to the shell. */
  over?: Lock[]
  ornaments?: Ornament[]
}

export const mirror = (locks: Lock[]): Lock[] =>
  locks.flatMap((l) => [l, { ...l, t: [-l.t[0], l.t[1]], r: l.r && [-l.r[0], l.r[1]], b: -(l.b ?? 0), f: -(l.f ?? 0), wave: l.wave && -l.wave }])
/** Spikes fanned around a centre, for spiky crowns: angles in degrees (0 = straight up), lengths alternating. */
export const fan = (cy: number, from: number, lengths: number[], w: number, angles: number[]): Lock[] =>
  angles.map((a, i) => {
    const rad = (a * Math.PI) / 180
    const at = (radius: number): P => [Math.sin(rad) * radius, cy - Math.cos(rad) * radius]
    return { r: at(from), t: at(lengths[i % lengths.length]!), w, b: a > 0 ? 2 : -2, f: a > 0 ? 2 : -2 }
  })
/** A row of short fringe points at alternating heights, tips flicking alternately. */
export const row = (xs: number[], ys: [number, number], w: number, flick = 1.5): Lock[] =>
  xs.map((x, i) => ({ t: [x, ys[i % 2]!], w, b: x < 0 ? -2 : 2, f: i % 2 ? flick : -flick }))

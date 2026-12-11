/**
 * Body proportions of the hand-built character per build. Arms and legs are drawn through five points (root, middle of
 * the upper part, joint, middle of the lower part, end) so each build gets its own silhouette: muscle bulging at the
 * biceps, thighs and calves, or thin limbs with knobbly elbows and knees for the elderly.
 */
import type { Look } from '../shared/types'

export type P = [number, number]
type Build = Look['build']

export const between = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

/** The point `t` of the way from `a` to `b`, pushed `off` to the side (to the right of the direction of travel). */
export function along(a: P, b: P, t: number, off: number): P {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  const [x, y] = between(a, b, t)
  return [x - ((b[1] - a[1]) / length) * off, y + ((b[0] - a[0]) / length) * off]
}

/** The outline of an arm or leg segment through its joints, widening or narrowing by `widths`. */
export function tube(joints: P[], widths: number[]) {
  const left: P[] = []
  const right: P[] = []
  joints.forEach((point, i) => {
    const from = joints[Math.max(0, i - 1)]!
    const to = joints[Math.min(joints.length - 1, i + 1)]!
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1
    const [nx, ny] = [-(to[1] - from[1]) / length, (to[0] - from[0]) / length]
    left.push([point[0] + (nx * widths[i]!) / 2, point[1] + (ny * widths[i]!) / 2])
    right.unshift([point[0] - (nx * widths[i]!) / 2, point[1] - (ny * widths[i]!) / 2])
  })
  const r = (w: number) => w / 2
  return `M${left.join('L')}A${r(widths.at(-1)!)} ${r(widths.at(-1)!)} 0 0 0 ${right[0]}L${right.slice(1).join('L')}A${r(widths[0]!)} ${r(widths[0]!)} 0 0 0 ${left[0]}Z`
}

/** The five drawing points of a limb. The upper bulge sits a little above the middle, like a biceps or a thigh. */
export const limbPoints = (root: P, joint: P, end: P): P[] => [root, between(root, joint, 0.45), joint, between(joint, end, 0.45), end]

/**
 * Torso shape of each build: horizontal stretch of the whole body, belly bulge, extra shoulder width, waist taken in
 * (negative) or let out, how far the hips flare, and how clearly muscle shows (0 none, 1 full).
 */
const BUILD: Record<Build, { wide: number; belly: number; shoulder: number; waist: number; hips: number; tone: number }> = {
  slim: { wide: 0.88, belly: 0, shoulder: 0, waist: -1.5, hips: 0, tone: 0 },
  medium: { wide: 1, belly: 0, shoulder: 0, waist: 0, hips: 0, tone: 0 },
  stocky: { wide: 1.14, belly: 12, shoulder: 0, waist: 4.8, hips: 0, tone: 0 },
  muscular: { wide: 1.08, belly: 0, shoulder: 3, waist: 0, hips: 0, tone: 1 },
  elderly: { wide: 0.9, belly: 0, shoulder: -2, waist: 0, hips: 0, tone: 0 },
  // A V-shaped torso: broad shoulders over a narrow waist.
  athletic: { wide: 1.1, belly: 0, shoulder: 5.5, waist: -3, hips: 0, tone: 1 },
  lean: { wide: 0.98, belly: 0, shoulder: 2, waist: -2, hips: 0, tone: 0.55 },
  // An hourglass: small waist, full hips, thick thighs narrowing to slim calves.
  curvy: { wide: 1, belly: 0, shoulder: 0, waist: -2, hips: 7, tone: 0 },
  model: { wide: 0.96, belly: 0, shoulder: 0, waist: -1.5, hips: 3, tone: 0.35 }
}
export const buildOf = (look: Look) => BUILD[look.build] ?? BUILD.medium

/** Skin widths at the five points: shoulder, biceps, elbow, forearm, wrist. */
const ARM: Record<Build, number[]> = {
  slim: [7, 6, 5.4, 5.4, 4.6],
  medium: [9.5, 8.8, 7.6, 7.4, 6.2],
  stocky: [13, 13.5, 11.5, 11, 8.5],
  muscular: [14.5, 15.5, 8.8, 11.6, 7.2],
  elderly: [6.6, 5, 6.2, 4.6, 4.6],
  athletic: [15.5, 17, 9.5, 12.5, 7.6],
  lean: [10.5, 10.5, 7.4, 8.6, 6.4],
  curvy: [9.5, 8.8, 7.2, 7, 5.8],
  model: [8.8, 8, 6.8, 6.8, 5.6]
}
/** Skin widths at the five points: hip, thigh, knee, calf, ankle. */
const LEG: Record<Build, number[]> = {
  slim: [9, 7.6, 6.4, 6.8, 5],
  medium: [12, 10.6, 8.8, 9, 7],
  stocky: [17, 16, 13, 12, 9.5],
  muscular: [16, 17, 10, 13, 8],
  elderly: [8.6, 6.4, 7.8, 5.6, 5.2],
  athletic: [17, 18, 10.5, 13.8, 8.4],
  lean: [12.5, 11.8, 8.6, 9.6, 7],
  curvy: [19, 17.5, 10, 10.4, 7.2],
  model: [13.5, 12, 9, 9.6, 6.8]
}
/** Women's limbs are a touch finer, muscle included. */
const finer = (look: Look, widths: number[]) => (look.gender === 'female' ? widths.map((w) => w * 0.9) : widths)
export const armWidths = (look: Look) => finer(look, ARM[look.build] ?? ARM.medium)
export const legWidths = (look: Look) => finer(look, LEG[look.build] ?? LEG.medium)

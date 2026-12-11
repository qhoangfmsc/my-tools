/**
 * The chosen facial features of a character, drawn anime style: eyes, brows, nose, resting mouth, jaw and ears.
 * Face coordinates: eyes centred at (±17, -134), brows around y -151, nose tip -121, mouth -115, chin about -101.
 * Expressions (`Face`) reuse these and only bend the brows, close the eyes or swap the mouth.
 */
import type { Actor, Look } from '../shared/types'
import { INK, line, tint } from './ink'

type FaceKind = Actor['face']

/** How each eye shape is built. Sizes are half width / half height of the eye opening; `slant` tilts the outer corner (negative = up). */
interface EyeForm {
  w: number
  h: number
  slant: number
  /** Iris width as a share of the eye width. */
  iris: number
  /** Upper lash line thickness. */
  lid: number
  /** Double-eyelid crease above. */
  crease?: boolean
  /** Lash line flicking out past the outer corner. */
  wing?: boolean
  /** Extra lashes at the outer corner (female characters get two anyway). */
  lashes?: number
  /** Share of the eye covered by a heavy upper lid. */
  half?: number
  slit?: boolean
  sparkle?: boolean
}

const EYE_FORM: Record<Exclude<Look['eyeShape'], 'dot'>, EyeForm> = {
  round: { w: 9, h: 10, slant: 0, iris: 0.8, lid: 3.2 },
  almond: { w: 10.5, h: 7.6, slant: -4, iris: 0.66, lid: 3, crease: true },
  monolid: { w: 10, h: 6.2, slant: -3, iris: 0.6, lid: 3.8 },
  upturned: { w: 10, h: 8, slant: -11, iris: 0.68, lid: 3.2, crease: true, wing: true },
  droopy: { w: 9.5, h: 9, slant: 9, iris: 0.74, lid: 3, crease: true },
  sparkle: { w: 10, h: 12.5, slant: 0, iris: 0.86, lid: 3.6, crease: true, lashes: 3, sparkle: true },
  sharp: { w: 11.5, h: 5.2, slant: -7, iris: 0.52, lid: 3.8, wing: true },
  sleepy: { w: 9.5, h: 9, slant: 3, iris: 0.74, lid: 3, half: 0.42, crease: true },
  cat: { w: 10.5, h: 8.2, slant: -14, iris: 0.72, lid: 3.4, wing: true, slit: true }
}

const SMALL: FaceKind[] = ['scared', 'surprised', 'furious', 'hatred']
const NARROW: FaceKind[] = ['cool', 'angry', 'hatred', 'gritted']

/** Four-point star glint of the sparkly eyes. */
const star = (x: number, y: number, r: number) => `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`

/** One eye at horizontal position `x`. `id` must be unique per character (for the clip path keeping the iris inside the lids). */
export function Eye({ x, face, look, id }: { x: number; face: FaceKind; look: Look; id: string }) {
  const s = x < 0 ? -1 : 1
  const small = SMALL.includes(face)
  const narrow = NARROW.includes(face)
  const female = look.gender === 'female'
  if (look.eyeShape === 'dot') {
    return (
      <g transform={`translate(${x} -134)`}>
        <ellipse rx={small ? 2.8 : 3.8} ry={narrow ? 2.4 : small ? 3.8 : 5.4} fill="#1d1420" />
        <circle cx={1.3} cy={-1.9} r={1.3} fill="#fff" />
        {female && <path d={`M${s * 3} -5l${s * 3} -2.5M${s * 4} -2.5l${s * 3.5} -1`} stroke={INK} strokeWidth={1.4} strokeLinecap="round" />}
      </g>
    )
  }
  const form = EYE_FORM[look.eyeShape] ?? EYE_FORM.round
  const { w, iris: share, slant } = form
  const h = narrow ? Math.min(form.h, 5.5) : small ? form.h * 1.08 : form.h
  const top = (t: number) => `C${-w * 0.75} ${-h * 1.3} ${w * 0.7} ${-h * 1.35} ${t}`
  const outline = `M${-w} ${h * 0.2}${top(w)} ${-h * 0.25}C${w * 0.85} ${h * 1.2} ${-w * 0.65} ${h * 1.25} ${-w} ${h * 0.2}Z`
  const rx = small ? 3.4 : w * share
  const ry = small ? 4.2 : Math.max(h * 0.95, rx * 1.12)
  const cy = small ? 0.5 : h * 0.12
  const color = look.eyes
  const clip = `${id}${s < 0 ? 'l' : 'r'}`
  // A heavy lid: everything above this line is lid (skin), the lash line sits on it.
  const lidY = form.half && !small ? -h + 2 * h * form.half : null
  const lashes = Math.max(form.lashes ?? 0, female ? 2 : 0)
  // Inside this group +x is always the outer corner; glints use `s *` so both eyes catch light from the same side.
  return (
    <g transform={`translate(${x} -134) rotate(${s * slant}) scale(${s} 1)`}>
      <clipPath id={clip}><path d={outline} /></clipPath>
      {form.crease && !narrow && <path d={`M${-w * 0.45} ${-h * 1.25 - 1.5}Q${w * 0.2} ${-h * 1.6 - 1.5} ${w * 0.85} ${-h * 0.95 - 1}`} fill="none" stroke={INK} strokeWidth={1} strokeLinecap="round" opacity={0.75} />}
      <g clipPath={`url(#${clip})`}>
        <path d={outline} fill="#fff" />
        <ellipse cy={cy} rx={rx} ry={ry} fill={tint(color, -0.2)} />
        <ellipse cy={cy + ry * 0.42} rx={rx * 0.74} ry={ry * 0.46} fill={tint(color, 0.45)} />
        <ellipse cy={cy - ry * 0.62} rx={rx * 1.15} ry={ry * 0.6} fill={tint(color, -0.6)} opacity={0.75} />
        <ellipse cy={cy + 0.5} rx={form.slit ? rx * 0.16 : rx * 0.42} ry={form.slit ? ry * 0.78 : ry * 0.46} fill="#120a16" />
        <ellipse cy={cy} rx={rx} ry={ry} fill="none" stroke={tint(color, -0.65)} strokeWidth={0.9} />
        {/* Shade the lid casts on the white. */}
        <path d={`M${-w} ${-h * 0.1}${top(w)} ${-h * 0.5}V${-h * 0.25}Q0 ${-h * 0.85} ${-w} ${h * 0.35}Z`} fill={INK} opacity={0.12} />
        <circle cx={s * rx * 0.45} cy={cy - ry * 0.42} r={small ? 1.6 : Math.max(2, rx * 0.36)} fill="#fff" />
        {!small && <circle cx={-s * rx * 0.4} cy={cy + ry * 0.45} r={Math.max(1, rx * 0.17)} fill="#fff" />}
        {form.sparkle && !small && <><path d={star(-s * rx * 0.35, cy - ry * 0.35, 2.6)} fill="#fff" /><circle cx={s * rx * 0.1} cy={cy + ry * 0.62} r={0.9} fill="#fff" opacity={0.85} /></>}
        {lidY !== null && <path d={`M${-w - 2} ${-h * 1.6}H${w + 2}V${lidY}Q0 ${lidY - 2.5} ${-w - 2} ${lidY + 1}Z`} fill={look.skin} />}
      </g>
      {lidY !== null
        ? <path d={`M${-w - 0.5} ${lidY + 1}Q0 ${lidY - 2.5} ${w + 1} ${lidY - 0.5}`} fill="none" stroke={INK} strokeWidth={form.lid} strokeLinecap="round" />
        : <path d={`M${-w - 0.5} ${h * 0.25}${top(w + 1)} ${-h * 0.25}${form.wing ? `L${w + 4.5} ${-h * 0.6 - 1}` : ''}`} fill="none" stroke={INK} strokeWidth={form.lid} strokeLinecap="round" strokeLinejoin="round" />}
      {lashes > 0 && (
        <path d={[`M${w} ${-h * 0.35}l4.5 -2.2`, `M${w - 2.5} ${-h * 0.85}l3.6 -3.4`, `M${w - 6} ${-h * 1.12}l2 -4`].slice(0, lashes).join('')} stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
      )}
      <path d={`M${-w * 0.15} ${h * 1.0}Q${w * 0.5} ${h * 0.95} ${w * 0.88} ${h * 0.4}`} fill="none" stroke={INK} strokeWidth={1.2} strokeLinecap="round" opacity={0.85} />
    </g>
  )
}

/** Resting brow line of each style (used on the calm face; expressions bend the brows their own way). */
const CALM_BROWS: Record<Look['brows'], string> = {
  soft: 'M-25 -150Q-17 -154 -9 -151M25 -150Q17 -154 9 -151',
  arched: 'M-26 -148Q-20 -158 -9 -152M26 -148Q20 -158 9 -152',
  straight: 'M-26 -151Q-17 -152.5 -9 -151.5M26 -151Q17 -152.5 9 -151.5',
  thick: 'M-26 -150Q-17 -155 -9 -151.5M26 -150Q17 -155 9 -151.5',
  thin: 'M-25 -151Q-17 -155 -10 -152M25 -151Q17 -155 10 -152',
  dot: ''
}
/** Which way the inner ends of short "dot" brows tilt for an expression: 1 raised (worried), -1 lowered (cross). */
const DOT_TILT: Partial<Record<FaceKind, 1 | -1>> = {
  sad: 1, cry: 1, sob: 1, scared: 1, pleading: 1, despair: 1, shy: 1, pain: 1,
  angry: -1, furious: -1, fierce: -1, gritted: -1, hatred: -1, sly: -1, cool: -1
}
const RAISED: FaceKind[] = ['surprised', 'scared', 'happy', 'laugh', 'love']

export function Brows({ face, look, shape }: { face: FaceKind; look: Look; shape: string }) {
  const style = look.brows ?? 'soft'
  const color = tint(look.hairColor, -0.35)
  if (style === 'dot') {
    const tilt = DOT_TILT[face] ?? 0
    const y = RAISED.includes(face) ? -155 : -151
    return (
      <g fill={color}>
        {[-1, 1].map((s) => <ellipse key={s} cx={s * 17} cy={y} rx={4.2} ry={2.6} transform={`rotate(${s * tilt * 22} ${s * 17} ${y})`} />)}
      </g>
    )
  }
  const width = style === 'thick' ? 4.6 : style === 'thin' ? 1.3 : look.gender === 'female' ? 2 : 3.2
  return <path d={face === 'normal' ? CALM_BROWS[style] : shape} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
}

export function Nose({ look }: { look: Look }) {
  const shade = tint(look.skin, -0.32)
  switch (look.nose) {
    case 'high': return <><path d="M0.5 -131Q1 -126 3.5 -121.5Z" fill={shade} opacity={0.6} /><path d="M0 -132Q1 -126 3.5 -121.5L0 -120.5" fill="none" {...line} strokeWidth={1.4} /></>
    case 'round': return <path d="M-3 -121.5q3 3.5 6 0" fill="none" {...line} strokeWidth={1.4} />
    case 'button': return <ellipse cx={0.6} cy={-121.5} rx={1.7} ry={1.1} fill={shade} />
    case 'anime': return <path d="M2 -125.5L-0.5 -121.5L2.5 -121" fill="none" stroke={tint(look.skin, -0.5)} strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" />
    case 'pointed': return <><path d="M1 -130.5L4 -121.5L0 -121Z" fill={shade} opacity={0.75} /><path d="M4 -121.5L0.5 -121" fill="none" {...line} strokeWidth={1.3} /></>
    case 'snub': return <><path d="M0.5 -126Q2.5 -123 1.5 -121" fill="none" stroke={shade} strokeWidth={1.2} strokeLinecap="round" /><path d="M-2.6 -121.2q1 1.4 2.2 0.2M0.8 -121q1.2 1.2 2.4 -0.2" fill="none" {...line} strokeWidth={1.2} /></>
    case 'hook': return <><path d="M0 -133Q1.5 -128 4.5 -124Q5.5 -121 2 -120.5" fill="none" {...line} strokeWidth={1.5} /><path d="M0.5 -131Q2 -127 4 -124L1 -124Z" fill={shade} opacity={0.6} /></>
    case 'wide': return <path d="M-5 -122.5q-1.5 2.5 1.5 2.5q2 -1 3.5 0.5q1.5 -1.5 3.5 -0.5q3 0 1.5 -2.5" fill="none" {...line} strokeWidth={1.4} />
    case 'dot': return <circle cx={0.5} cy={-122} r={0.9} fill={tint(look.skin, -0.55)} />
    case 'bridge': return <><path d="M-1 -140Q0 -132 1.5 -123" fill="none" stroke={shade} strokeWidth={1.4} strokeLinecap="round" /><path d="M-2.5 -121.5q2.5 2.2 5 0" fill="none" {...line} strokeWidth={1.3} /></>
    default: return <path d="M1 -124q2 2 0 3.5" fill="none" {...line} strokeWidth={1.4} />
  }
}

const LIP = '#e2707f'
/** The mouth for a calm face; other expressions use their own mouths. */
export function CalmMouth({ look }: { look: Look }) {
  switch (look.mouth) {
    case 'wide': return <path d="M-10 -116Q0 -108 10 -116" fill="none" {...line} strokeWidth={1.9} />
    case 'full': return <path d="M-7 -114Q-4 -118 0 -115.5Q4 -118 7 -114Q0 -107 -7 -114Z" fill="#d9606f" {...line} strokeWidth={1.3} />
    case 'cat': return <path d="M-8 -116Q-4 -111 0 -115Q4 -111 8 -116" fill="none" {...line} strokeWidth={1.9} />
    case 'heart': return <path d="M-5 -115.5Q-2.5 -118.5 0 -116.5Q2.5 -118.5 5 -115.5Q0 -110 -5 -115.5Z" fill={LIP} {...line} strokeWidth={1.2} />
    case 'smirk': return <path d="M-6 -114Q1 -112 7 -117M7 -117q1.5 0.5 1.5 2" fill="none" {...line} strokeWidth={1.8} />
    case 'fang': return <><path d="M2.4 -113.6L3.8 -110.6L5.2 -114Z" fill="#fff" {...line} strokeWidth={1} /><path d="M-7 -116Q0 -110 7 -116" fill="none" {...line} strokeWidth={1.8} /></>
    case 'pout': return <path d="M-3.5 -114.5Q0 -117.5 3.5 -114.5Q0 -111.5 -3.5 -114.5Z" fill={LIP} {...line} strokeWidth={1.2} />
    case 'open': return <><path d="M-7 -117Q0 -115.5 7 -117Q5 -109 0 -109Q-5 -109 -7 -117Z" fill="#8a2f45" {...line} strokeWidth={1.6} /><path d="M-3.5 -110.6Q0 -113.5 3.5 -110.6Q0 -109.2 -3.5 -110.6Z" fill="#ff8f9f" /></>
    default: return <path d="M-5 -115Q0 -111 5 -115" fill="none" {...line} strokeWidth={1.9} />
  }
}

/** Face outline of each build with the soft jaw: slim has a narrow V jaw, stocky full round cheeks. */
const SOFT_HEAD: Record<Look['build'], string> = {
  slim: 'M-35 -150C-35 -128 -25 -112 -10 -105Q0 -101 10 -105C25 -112 35 -128 35 -150C35 -189 -35 -189 -35 -150Z',
  medium: 'M-36 -150C-37 -126 -28 -112 -12 -106Q0 -101 12 -106C28 -112 37 -126 36 -150C36 -189 -36 -189 -36 -150Z',
  stocky: 'M-37 -150C-41 -122 -31 -104 -12 -100Q0 -97 12 -100C31 -104 41 -122 37 -150C37 -190 -37 -190 -37 -150Z',
  muscular: 'M-36 -150C-36 -129 -33 -114 -21 -107Q-10 -101 0 -101Q10 -101 21 -107C33 -114 36 -129 36 -150C36 -189 -36 -189 -36 -150Z',
  elderly: 'M-35 -150C-36 -126 -28 -110 -13 -104Q0 -99 13 -104C28 -110 36 -126 35 -150C35 -188 -35 -188 -35 -150Z',
  athletic: 'M-36 -150C-36 -129 -33 -114 -21 -107Q-10 -101 0 -101Q10 -101 21 -107C33 -114 36 -129 36 -150C36 -189 -36 -189 -36 -150Z',
  lean: 'M-36 -150C-37 -126 -28 -112 -12 -106Q0 -101 12 -106C28 -112 37 -126 36 -150C36 -189 -36 -189 -36 -150Z',
  curvy: 'M-36 -150C-37 -126 -28 -112 -12 -106Q0 -101 12 -106C28 -112 37 -126 36 -150C36 -189 -36 -189 -36 -150Z',
  model: 'M-35 -150C-35 -128 -25 -112 -10 -105Q0 -101 10 -105C25 -112 35 -128 35 -150C35 -189 -35 -189 -35 -150Z'
}
/** The other jaws, drawn on a medium head and widened or narrowed by build. */
const JAW: Record<Exclude<Look['chin'], 'soft'>, string> = {
  'slim-v': 'M-36 -150C-36 -129 -29 -116 -15 -107Q-4 -101 0 -100.5Q4 -101 15 -107C29 -116 36 -129 36 -150C36 -189 -36 -189 -36 -150Z',
  v: 'M-36 -150C-36 -131 -28 -119 -16 -109Q-5 -100 0 -99Q5 -100 16 -109C28 -119 36 -131 36 -150C36 -189 -36 -189 -36 -150Z',
  round: 'M-36 -150C-38 -122 -22 -103 0 -102C22 -103 38 -122 36 -150C36 -189 -36 -189 -36 -150Z',
  square: 'M-36 -150C-36 -130 -34 -115 -25 -108Q-13 -101 0 -101Q13 -101 25 -108C34 -115 36 -130 36 -150C36 -189 -36 -189 -36 -150Z'
}
const WIDTH: Record<Look['build'], number> = { slim: 0.97, medium: 1, stocky: 1.04, muscular: 1.02, elderly: 0.99, athletic: 1.02, lean: 0.99, curvy: 1, model: 0.97 }

/** Age lines of the elderly build: forehead, crow's feet, smile folds. */
const WRINKLES = 'M-13 -165q6.5 -2.5 13 0q6.5 2.5 13 0M-9 -170q4.5 -2 9 0q4.5 2 9 0M-29 -133l-4 -2M-29 -129l-4 1M29 -133l4 -2M29 -129l4 1M-11 -124q-3 4 -1 9M11 -124q3 4 1 9'

export function Head({ look }: { look: Look }) {
  const chin = look.chin ?? 'soft'
  const head = chin === 'soft'
    ? <path d={SOFT_HEAD[look.build] ?? SOFT_HEAD.medium} fill={look.skin} {...line} />
    : <path d={JAW[chin] ?? JAW.v} transform={`scale(${WIDTH[look.build] ?? 1} 1)`} fill={look.skin} {...line} />
  if (look.build !== 'elderly') return head
  return <>{head}<path d={WRINKLES} fill="none" stroke={tint(look.skin, -0.38)} strokeWidth={1.2} strokeLinecap="round" /></>
}

/** One ear on side `s` (-1 left, 1 right) centred at `x`. */
export function Ear({ s, x, look }: { s: -1 | 1; x: number; look: Look }) {
  const shade = tint(look.skin, -0.2)
  const ears = look.ears ?? 'round'
  if (ears === 'pointed') {
    return (
      <g transform={`translate(${x} -132) scale(${s} 1)`}>
        <path d="M-3 -8Q10 -16 19 -27Q14 -2 3 9Q-4 5 -3 -8Z" fill={look.skin} {...line} />
        <path d="M1 -3Q8 -9 12 -16" fill="none" stroke={shade} strokeWidth={1.5} strokeLinecap="round" />
      </g>
    )
  }
  const [rx, ry, cy] = ears === 'small' ? [5, 7, -133] : ears === 'big' ? [8.5, 11.5, -131] : [6.5, 9, -132]
  return (
    <g>
      <ellipse cx={x} cy={cy} rx={rx} ry={ry} fill={look.skin} {...line} />
      <path d={`M${x} ${cy - ry * 0.45}q${s * rx * 0.45} ${ry * 0.45} 0 ${ry * 0.9}`} fill="none" stroke={shade} strokeWidth={1.5} strokeLinecap="round" />
    </g>
  )
}

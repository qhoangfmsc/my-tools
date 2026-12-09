/** The pot and the plant at each stage, drawn in SVG. The plant's base sits at (100, 150). */
import { memo, useMemo } from 'react'
import type { View } from '../../../../core/renderer/motion/canvas'
import { MotionCanvas } from '../../../../core/renderer/motion/MotionCanvas'
import { rarityOf, type Species } from '../../shared/catalog'
import { plantEffect } from './plantEffects'
import { POT_EFFECTS } from './potEffects'

export type Stage = 0 | 1 | 2 | 3 | 4

const STEM = '#4f9d4a'
const LEAF = '#6cc25a'
const LEAF_DARK = '#4caa48'
const TRUNK = '#a0714a'

const leaf = (x: number, y: number, turn: number, size = 1, fill = LEAF) => (
  <path transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`} d="M0 0C8-13 26-14 34-3 25 9 9 10 0 0Z" fill={fill} />
)

const stem = (top: number) => <path d={`M100 150Q${96} ${(150 + top) / 2} 100 ${top}`} fill="none" stroke={STEM} strokeWidth="6" strokeLinecap="round" />

function Sprout() {
  return <>{stem(126)}{leaf(100, 128, -30)}{leaf(100, 128, 210)}</>
}

const around = (count: number) => Array.from({ length: count }, (_, i) => (360 / count) * i)

function Moonflower({ species }: { species: Species }) {
  return (
    <g transform="translate(100 56)">
      {around(10).map((turn) => <path key={turn} d="M0 0C-12-14-8-32 0-40 8-32 12-14 0 0Z" fill={species.bloom} stroke="#e9cf7a" transform={`rotate(${turn})`} />)}
      {around(7).map((turn) => <path key={turn} d="M0 0C-8-10-5-20 0-25 5-20 8-10 0 0Z" fill="#fff" stroke="#e9cf7a" transform={`rotate(${turn + 25})`} />)}
      <circle r="10" fill={species.core} /><path d="M3-6a7 7 0 1 0 3 11 6 6 0 0 1-3-11Z" fill="#fff" />
    </g>
  )
}

const HUES = ['#ff5d73', '#ff9f43', '#ffd93d', '#6bcb77', '#4d96ff', '#9b72ff', '#ff7ed4']

function Rainbow({ species }: { species: Species }) {
  return (
    <g transform="translate(100 56)">
      {around(14).map((turn, i) => <ellipse key={turn} cy="-27" rx="9" ry="17" fill={HUES[i % HUES.length]} transform={`rotate(${turn})`} />)}
      {around(7).map((turn, i) => <circle key={turn} cy="-13" r="9" fill={HUES[(i + 3) % HUES.length]} transform={`rotate(${turn})`} />)}
      <circle r="11" fill={species.core} />
      <circle r="5" fill="#ffb703" />
    </g>
  )
}

function Flower({ species, stage }: { species: Species; stage: Stage }) {
  const top = stage === 2 ? 98 : 66
  return (
    <>
      {stem(top)}
      {leaf(99, 134, -20, 1.1)}{leaf(99, 126, 205, 1.1)}
      {leaf(100, 106, -40, 0.85, LEAF_DARK)}
      {stage === 2 && <>{leaf(100, top + 2, -60, 0.8)}{leaf(100, top + 2, 240, 0.8)}</>}
      {stage === 3 && (
        <g transform="translate(100 62)">
          <ellipse rx="11" ry="15" fill={LEAF_DARK} />
          <path d="M-6-11Q0-26 6-11Z" fill={species.bloom} />
        </g>
      )}
      {stage === 4 && species.id === 'tulip' && (
        <g transform="translate(100 60)">
          <path d="M-24-24Q-30 14 0 16 30 14 24-24L12-8 0-30-12-8Z" fill={species.bloom} />
          <path d="M-12-8Q-10 10 0 14 10 10 12-8L0-30Z" fill={species.core} opacity="0.55" />
        </g>
      )}
      {stage === 4 && species.id === 'moonflower' && <Moonflower species={species} />}
      {stage === 4 && species.id === 'rainbow' && <Rainbow species={species} />}
      {stage === 4 && species.id === 'sunflower' && (
        <g transform="translate(100 58)">
          {Array.from({ length: 12 }, (_, i) => <ellipse key={i} cy="-26" rx="8" ry="16" fill={species.bloom} transform={`rotate(${i * 30})`} />)}
          <circle r="19" fill={species.core} />
          {[[0, 0], [-8, -6], [8, -6], [-8, 7], [8, 7], [0, -11], [0, 11]].map(([x, y]) => <circle key={`${x},${y}`} cx={x} cy={y} r="2.4" fill="#5c3a18" />)}
        </g>
      )}
    </>
  )
}

function Bush({ species, stage }: { species: Species; stage: Stage }) {
  if (stage === 2) return <>{stem(110)}{leaf(100, 136, -20)}{leaf(100, 136, 200)}{leaf(100, 120, -50)}{leaf(100, 120, 230)}{leaf(100, 112, -95, 0.8)}</>
  const spots: [number, number][] = [[72, 116], [126, 108], [100, 80], [88, 126], [120, 132]]
  return (
    <>
      {stem(90)}
      <g fill={LEAF_DARK}><circle cx="76" cy="118" r="27" /><circle cx="124" cy="118" r="27" /></g>
      <g fill={LEAF}><circle cx="100" cy="96" r="32" /><circle cx="100" cy="128" r="24" /></g>
      {stage === 3 && spots.map(([x, y]) => (
        <g key={`${x}-${y}`}><circle cx={x} cy={y} r="6" fill="#fff" /><circle cx={x} cy={y} r="2.5" fill="#ffd75e" /></g>
      ))}
      {stage === 4 && spots.map(([x, y]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          {species.id === 'strawberry'
            ? <><path d="M-10-5Q0-12 10-5 9 6 0 13-9 6-10-5Z" fill={species.bloom} />
              <g fill={species.core}><circle cx="-4" cy="0" r="1.2" /><circle cx="4" cy="0" r="1.2" /><circle cy="6" r="1.2" /></g></>
            : <><circle r="11" fill={species.bloom} /><circle cx="-4" cy="-4" r="3" fill={species.core} /></>}
          <path d="M-6-9L0-6 6-9 0-12Z" fill={STEM} />
        </g>
      ))}
    </>
  )
}

function Cactus({ species, stage }: { species: Species; stage: Stage }) {
  const height = stage === 2 ? 44 : 78
  const top = 152 - height
  return (
    <>
      {stage >= 3 && (
        <g fill="none" stroke={LEAF_DARK} strokeWidth="17" strokeLinecap="round" strokeLinejoin="round">
          <path d="M92 122H68V100" /><path d="M108 110H132V88" />
        </g>
      )}
      <rect x="82" y={top} width="36" height={height} rx="18" fill={LEAF} />
      <g stroke="#e9ffd9" strokeWidth="2" strokeLinecap="round">
        {[0.25, 0.5, 0.75].map((at) => <path key={at} d={`M90 ${top + height * at}l4 3M110 ${top + height * at - 7}l-4 3`} />)}
      </g>
      {stage === 3 && <circle cx="100" cy={top} r="7" fill={species.bloom} />}
      {stage === 4 && (
        <>
          {[[100, top, 1], [68, 96, 0.7], [132, 84, 0.7]].map(([x, y, size]) => (
            <g key={x} transform={`translate(${x} ${y}) scale(${size})`}>
              {Array.from({ length: 7 }, (_, i) => <ellipse key={i} cy="-10" rx="6" ry="10" fill={species.bloom} transform={`rotate(${i * 51.4})`} />)}
              <circle r="6" fill={species.core} />
            </g>
          ))}
        </>
      )}
    </>
  )
}

const BLOSSOMS: [number, number][] = [[62, 78], [84, 52], [112, 44], [138, 70], [100, 74], [74, 100], [124, 96], [146, 92], [56, 94]]

function Tree({ species, stage }: { species: Species; stage: Stage }) {
  if (stage === 2) return (
    <>
      <path d="M100 150V108" stroke={TRUNK} strokeWidth="8" strokeLinecap="round" />
      <circle cx="100" cy="98" r="24" fill={LEAF} /><circle cx="86" cy="108" r="13" fill={LEAF_DARK} />
    </>
  )
  const fruit = species.id === 'apple'
  const coins = species.id === 'money'
  // Apricot, cherry and flame trees in bloom have flowers covering the whole canopy.
  const blossom = !fruit && !coins
  const canopy = stage === 4 && blossom ? species.core : coins && stage === 4 ? LEAF_DARK : LEAF
  return (
    <>
      <path d="M92 152L96 108 78 88M108 152L104 108 124 86M100 140V80" fill="none" stroke={TRUNK} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <g fill={canopy} opacity={stage === 4 && blossom ? 0.35 : 1}>
        <circle cx="70" cy="86" r="28" /><circle cx="132" cy="84" r="29" /><circle cx="100" cy="62" r="36" /><circle cx="102" cy="94" r="24" />
      </g>
      {stage === 3 && BLOSSOMS.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="4.5" fill={species.bloom} />)}
      {stage === 4 && BLOSSOMS.map(([x, y]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          {coins ? <><circle r="10" fill={species.bloom} stroke={species.core} strokeWidth="2" /><rect x="-3" y="-3" width="6" height="6" fill={species.core} /></>
            : fruit
            ? <><circle r="9" fill={species.bloom} /><circle cx="-3" cy="-3" r="2.5" fill={species.core} /><path d="M0-8l3-6" stroke={TRUNK} strokeWidth="2" /></>
            : <>{Array.from({ length: 5 }, (_, i) => <circle key={i} cy="-7.5" r="6.5" fill={species.bloom} transform={`rotate(${i * 72})`} />)}<circle r="3.5" fill={species.core} /></>}
        </g>
      ))}
    </>
  )
}

const SHAPES = { flower: Flower, bush: Bush, cactus: Cactus, tree: Tree }

export function Greenery({ species, stage }: { species: Species; stage: Stage }) {
  if (stage === 0) {
    const fill = species.rarity === 'common' ? '#d9a35f' : rarityOf(species.rarity).color
    return <ellipse cx="100" cy="147" rx="9" ry="7" fill={fill} stroke="#8a5a2b" strokeWidth="2" transform="rotate(-18 100 147)" />
  }
  if (stage === 1) return <Sprout />
  const Shape = SHAPES[species.shape]
  return <Shape species={species} stage={stage} />
}

/** The rarer the plant the more it sparkles: Epic has stars, Legend and Mythic add a halo. */

interface Skin { body: string; rim: string }

export const SKINS: Record<string, Skin> = {
  'pot-clay': { body: '#f2a477', rim: '#f8b98f' },
  'pot-mint': { body: '#8fd8bd', rim: '#b4ead6' },
  'pot-sky': { body: '#8cc7f0', rim: '#c4e4fb' },
  'pot-berry': { body: '#ff8fa8', rim: '#ffb6c6' },
  'pot-barrel': { body: '#b5793f', rim: '#d19a5c' },
  'pot-royal': { body: '#8a63d2', rim: '#ffd35c' },
  'pot-sun': { body: '#ffc94d', rim: '#ffe08a' },
  'pot-melon': { body: '#ff6f6f', rim: '#5cb85c' },
  'pot-night': { body: '#40508c', rim: '#6576bd' },
  'pot-rainbow': { body: '#fffaf5', rim: '#ffd3e4' },
  'pot-phoenix': { body: '#d93a2b', rim: '#ffc02e' },
  'pot-galaxy': { body: '#2b2158', rim: '#8f7cf0' }
}

function Trim({ skin }: { skin: string }) {
  if (skin === 'pot-clay') return <path d="M60 188h80l-1.4 6H61.4Z" fill="#fff" opacity="0.35" />
  if (skin === 'pot-mint') return <g fill="#fff" opacity="0.8">{[76, 100, 124].map((x) => <path key={x} d={`M${x} 200c-14-9-9-22 0-14 9-8 14 5 0 14Z`} />)}</g>
  if (skin === 'pot-sky') return <g fill="#fff" opacity="0.7"><path d="M60 201h80l-1.5 6h-77Z" /><path d="M58 175h84l-1 6H59Z" /></g>
  if (skin === 'pot-berry') return <g fill="#fff" opacity="0.75">{[[70, 178], [100, 174], [130, 178], [84, 196], [116, 196], [100, 211]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="4.5" />)}</g>
  if (skin === 'pot-barrel') return <><path d="M80 167v52M100 167v53M120 167v52" stroke="#8c5a2b" strokeWidth="2" /><g fill="#6d6f78"><path d="M57 176h86l-1.4 7H58.4Z" /><path d="M64 204h72l-1.6 7H65.6Z" /></g></>
  if (skin === 'pot-sun') return <g><circle cx="100" cy="195" r="11" fill="#fff6c2" /><path d="M100 176v6M100 208v6M81 195h6M113 195h6M87 182l4 4M109 204l4 4M113 182l-4 4M91 204l-4 4" stroke="#fff6c2" strokeWidth="3.5" strokeLinecap="round" /></g>
  if (skin === 'pot-melon') return <><path d="M59 170h82l-.7 6H59.7Z" fill="#f4ffe8" /><g fill="#4a2c2a">{[[76, 190], [96, 185], [118, 191], [86, 205], [108, 207], [128, 204]].map(([x, y]) => <path key={`${x}-${y}`} d={`M${x} ${y! - 5}q5 6 0 9q-5-3 0-9Z`} />)}</g></>
  if (skin === 'pot-night') return <g fill="#ffe680"><path d="M118 180a13 13 0 1 0 9 21 11 11 0 0 1-9-21Z" />{[[74, 184], [90, 206], [96, 178], [72, 208]].map(([x, y]) => <path key={`${x}-${y}`} d={`M${x} ${y! - 6}l2 4 4 2-4 2-2 4-2-4-4-2 4-2Z`} />)}</g>
  if (skin === 'pot-rainbow') return <g fill="none" strokeWidth="6">{['#ff6b6b', '#ffb347', '#ffe066', '#74d680', '#5aa9ff'].map((color, i) => <path key={color} d={`M${66 + i * 6} 214a${34 - i * 6} ${34 - i * 6} 0 0 1 ${68 - i * 12} 0`} stroke={color} />)}</g>
  if (skin === 'pot-phoenix') return <><path d="M100 214c-18-6-20-20-10-30 0 10 4 10 6 8-4-12 4-18 8-24 0 10 14 16 12 30-1 10-7 15-16 16Z" fill="#ffc02e" /><path d="M101 210c-8-4-8-12-1-19 7 7 9 15 1 19Z" fill="#fff0a8" /><path d="M64 204h14M122 204h14M60 188q10 6 22 0M118 188q10 6 22 0" stroke="#ffc02e" strokeWidth="3" strokeLinecap="round" fill="none" /></>
  if (skin === 'pot-galaxy') return <><path d="M66 200c18-30 54-30 66-14-14-8-34-4-36 8s16 14 24 6c-8 20-44 20-54 0Z" fill="#8f7cf0" opacity="0.7" /><circle cx="100" cy="192" r="6" fill="#fff3b0" /><g fill="#fff">{[[70, 176], [128, 174], [136, 200], [78, 212], [112, 212], [90, 172]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2" />)}</g></>
  if (skin === 'pot-royal') return <g fill="#ffd35c"><path d="M84 199l-3-22 11 10 8-15 8 15 11-10-3 22Z" /><path d="M64 204h72l-1.5 6h-69Z" /></g>
  return null
}

/** Shadow and soil, lying under the plant. */
export const Soil = () => (
  <>
    <ellipse cx="100" cy="220" rx="62" ry="8" fill="#000" opacity="0.15" />
    <ellipse cx="100" cy="150" rx="48" ry="8" fill="#6b4430" />
  </>
)

/** The pot body, lying in front of the plant. */
export function PotFront({ skin }: { skin: string }) {
  const { body, rim } = SKINS[skin] ?? SKINS['pot-clay']!
  return (
    <>
      <path d="M54 160H146L134 212Q132 220 122 220H78Q68 220 66 212Z" fill={body} />
      <path d="M54 160H146L143.5 171H56.5Z" fill="#000" opacity="0.1" />
      <path d="M44 150q56 14 112 0v9q0 6-6 7-50 10-100 0-6-1-6-7Z" fill={rim} />
      <Trim skin={skin} />
    </>
  )
}

const WHOLE: View = [0, 0, 200, 230]
const POT_ONLY: View = [10, 114, 180, 118]

/**
 * An empty `species` is a pot with nothing sown. `bare`: just admire the pot, cutting out the room for the plant.
 * `className` must give both width and height: the picture shrinks to fit that frame.
 * Layers from bottom to top: hidden effects, soil, plant, pot body, effects in front.
 */
export const Pot = memo(function Pot({ species, stage = 0, skin = 'pot-clay', bare, className = '' }: { species?: Species; stage?: Stage; skin?: string; bare?: boolean; className?: string }) {
  const view = bare ? POT_ONLY : WHOLE
  const [back, front] = useMemo(() => {
    const effects = [POT_EFFECTS[skin], species && plantEffect(species.rarity, stage)]
    return [effects.flatMap((effect) => effect?.back ?? []), effects.flatMap((effect) => effect?.front ?? [])]
  }, [skin, species, stage])
  const svg = { viewBox: view.join(' '), className: 'absolute inset-0 size-full' }
  return (
    <span className={`pot-box ${className}`}>
      <span className="pot-frame" role="img" aria-label={species ? `Chậu ${species.name}` : 'Chậu trống'} style={{ '--ratio': view[2] / view[3] } as React.CSSProperties}>
        {back.length > 0 && <MotionCanvas painters={back} view={view} className="pot-fx" />}
        <svg {...svg} aria-hidden>
          <Soil />
        </svg>
        {species && (
          // A separate layer for the plant: sways and "stretches" without redrawing the shape.
          <span className="pot-grow">
            <span className="pot-sway">
              <svg {...svg} aria-hidden><Greenery species={species} stage={stage} /></svg>
            </span>
          </span>
        )}
        <svg {...svg} aria-hidden>
          <PotFront skin={skin} />
        </svg>
        {front.length > 0 && <MotionCanvas painters={front} view={view} className="pot-fx" />}
      </span>
    </span>
  )
})

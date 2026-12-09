/** A pet in the room corner: every breed is drawn from one common mould, differing in ears, tail, coat. 120×100 frame, feet touching the bottom. */
import type { Mood } from '../../shared/pet'
import { CRITTERS } from './Critters'

export interface Look {
  body: string
  light: string
  dark: string
  ears: 'point' | 'round' | 'fold' | 'prick' | 'floppy' | 'curly' | 'pug' | 'long'
  tail: 'long' | 'fluffy' | 'short' | 'stub' | 'curl' | 'brush' | 'pom' | 'puff'
  coat?: 'stripes' | 'patches' | 'points' | 'tux' | 'blaze' | 'husky' | 'pug'
  /** Cat whiskers. */
  cat?: boolean
  /** Black nose (dog). */
  dog?: boolean
  /** Fluffy fur. */
  fluff?: boolean
  /** Light-coloured fur needs an outline to stand out against a light wall. */
  edge?: boolean
  eye?: string
  /** Colour of the closed-eye and mouth strokes when the fur is dark. */
  eyeLine?: string
  mouthLine?: string
  muzzle?: string
}

export const LOOKS: Record<string, Look> = {
  'pet-cat': { body: '#f6a85c', light: '#fff1dc', dark: '#d97b32', ears: 'point', tail: 'long', coat: 'stripes', cat: true },
  'pet-cat-tabby': { body: '#ab9d8c', light: '#f1ebe2', dark: '#6b5d51', ears: 'point', tail: 'long', coat: 'stripes', cat: true, eye: '#8aa84a' },
  'pet-cat-black': { body: '#47434f', light: '#66616f', dark: '#2d2b34', ears: 'point', tail: 'long', cat: true, eye: '#ffd23f', eyeLine: '#ffe9a0', mouthLine: '#f3eefc' },
  'pet-cat-calico': { body: '#fbf6ee', light: '#ffffff', dark: '#cdbcae', ears: 'point', tail: 'long', coat: 'patches', cat: true, edge: true },
  'pet-cat-tux': { body: '#423e4a', light: '#ffffff', dark: '#2b2932', ears: 'point', tail: 'long', coat: 'tux', cat: true, eye: '#8fd16a', eyeLine: '#d8f5c6' },
  'pet-cat-siamese': { body: '#e6cca6', light: '#f6e8d0', dark: '#6d4c3d', ears: 'point', tail: 'long', coat: 'points', cat: true, edge: true, eye: '#4a9be0', eyeLine: '#fbe9d0', mouthLine: '#fbe9d0', muzzle: '#8a6552' },
  'pet-cat-british': { body: '#a9b3c1', light: '#e7ecf2', dark: '#76849a', ears: 'round', tail: 'fluffy', cat: true, eye: '#e8952c' },
  'pet-cat-persian': { body: '#fdf8f1', light: '#ffffff', dark: '#d3c1ae', ears: 'round', tail: 'fluffy', cat: true, fluff: true, edge: true, eye: '#4a9be0' },
  'pet-cat-fold': { body: '#dcb68a', light: '#fff3e2', dark: '#a97c4e', ears: 'fold', tail: 'long', coat: 'stripes', cat: true },
  'pet-dog': { body: '#c8905c', light: '#f7e3c8', dark: '#8d5a34', ears: 'floppy', tail: 'short', dog: true },
  'pet-dog-poodle': { body: '#d99b6c', light: '#efc29c', dark: '#a96d44', ears: 'curly', tail: 'pom', dog: true, fluff: true },
  'pet-dog-pug': { body: '#e8c99d', light: '#f4dfbc', dark: '#54413a', ears: 'pug', tail: 'curl', coat: 'pug', dog: true, muzzle: '#54413a', mouthLine: '#f4dfbc' },
  'pet-dog-corgi': { body: '#eea34f', light: '#ffffff', dark: '#c67a30', ears: 'prick', tail: 'stub', coat: 'blaze', dog: true },
  'pet-dog-shiba': { body: '#e09c55', light: '#fdeeda', dark: '#b4702d', ears: 'prick', tail: 'curl', coat: 'blaze', dog: true },
  'pet-dog-husky': { body: '#8f98a7', light: '#ffffff', dark: '#586274', ears: 'prick', tail: 'brush', coat: 'husky', dog: true, eye: '#45a6ea' },
  'pet-bunny': { body: '#fbf7f4', light: '#ffffff', dark: '#cfb9b2', ears: 'long', tail: 'puff', edge: true }
}

const INK = '#3d2c29'
const PINK = '#ffb3b8'
const ORANGE = '#f2a24f'
const SOOT = '#4b414a'

const both = (path: string, fill: string) => <><path d={path} fill={fill} /><path d={path} fill={fill} transform="scale(-1 1)" /></>

/** Ears sit behind the head; `back` is the view from behind so the inner ear is not seen. */
function EarsBehind({ look, back }: { look: Look; back?: boolean }) {
  const fill = look.coat === 'points' ? look.dark : look.body
  const inner = back ? 'none' : PINK
  switch (look.ears) {
    case 'point':
      return <>{both('M-23-6L-20-30-3-21Z', fill)}{both('M-19-12L-18-24-9-19Z', inner)}</>
    case 'round':
      return <>{both('M-25-6Q-28-28-17-27Q-9-26-6-20Z', fill)}{both('M-21-12Q-22-23-16-22Q-12-21-11-18Z', inner)}</>
    case 'prick':
      return <>{both('M-24-4Q-28-36-19-35Q-8-29-4-21Z', look.coat === 'husky' ? look.dark : look.body)}{both('M-20-12Q-22-28-18-28Q-12-24-10-19Z', inner)}</>
    case 'long':
      return (
        <>
          {[-1, 1].map((side) => (
            <g key={side} transform={`rotate(${side * 12} ${side * 10} -16)`}>
              <ellipse cx={side * 10} cy="-32" rx="7" ry="20" fill={look.body} stroke={look.dark} strokeWidth="1.5" />
              <ellipse cx={side * 10} cy="-32" rx="3" ry="14" fill={inner} />
            </g>
          ))}
        </>
      )
    default:
      return null
  }
}

/** Drooping and fluffy ears lie over the head. */
function EarsFront({ look }: { look: Look }) {
  switch (look.ears) {
    case 'floppy':
      return <g fill={look.dark}><ellipse cx="-22" cy="0" rx="8" ry="16" transform="rotate(18 -22 0)" /><ellipse cx="22" cy="0" rx="8" ry="16" transform="rotate(-18 22 0)" /></g>
    case 'curly':
      return (
        <g fill={look.body} stroke={look.dark} strokeWidth="1">
          {[-1, 1].map((s) => <g key={s}><circle cx={s * 23} cy="-3" r="8" /><circle cx={s * 25} cy="8" r="8" /><circle cx={s * 20} cy="14" r="7" /></g>)}
          <circle cx="-8" cy="-21" r="8" /><circle cx="8" cy="-21" r="8" /><circle cx="0" cy="-26" r="9" />
        </g>
      )
    case 'pug':
      return both('M-24-6Q-33-26-9-21Q-14-12-24-6Z', look.dark)
    case 'fold':
      return <>{both('M-23-11Q-24-29-6-22Q-12-14-23-11Z', look.body)}{both('M-21-14Q-16-22-8-21Q-13-16-21-14Z', look.dark)}</>
    default:
      return null
  }
}

/** A fluffy fur outline around an oval. */
function Fluff({ look, cx = 0, cy = 0, rx, ry }: { look: Look; cx?: number; cy?: number; rx: number; ry: number }) {
  if (!look.fluff) return null
  return (
    <g fill={look.body} stroke={look.edge ? look.dark : 'none'} strokeWidth="1">
      {Array.from({ length: 14 }, (_, i) => <circle key={i} cx={cx + (rx - 2) * Math.cos((i / 14) * 2 * Math.PI)} cy={cy + (ry - 2) * Math.sin((i / 14) * 2 * Math.PI)} r="6" />)}
    </g>
  )
}

const forehead = (look: Look) => <path d="M-6-22q1 6 0 9M0-23v10M6-22q-1 6 0 9" stroke={look.dark} strokeWidth="2.5" strokeLinecap="round" fill="none" />

/** Patches of colour on the face. */
function Mask({ look }: { look: Look }) {
  switch (look.coat) {
    case 'stripes':
      return forehead(look)
    case 'patches':
      return <><path d="M-24-4Q-23-23-3-22Q-3-9-15-5Z" fill={ORANGE} /><path d="M24-4Q23-23 6-22Q7-10 15-7Z" fill={SOOT} /></>
    case 'points':
      return <ellipse cy="4" rx="18" ry="16" fill={look.dark} opacity="0.92" />
    case 'tux':
      return <path d="M0-9Q6 1 22 8Q17 22 0 23Q-17 22-22 8Q-6 1 0-9Z" fill={look.light} />
    case 'blaze':
      return <path d="M-3-22h6L5-1Q22 3 21 11Q15 23 0 23Q-15 23-21 11Q-22 3-5-1Z" fill={look.light} />
    case 'husky':
      return (
        <g fill={look.light}>
          <path d="M0-9Q7-20 15-11Q24 3 19 13Q11 23 0 23Q-11 23-19 13Q-24 3-15-11Q-7-20 0-9Z" />
          <circle cx="-9" cy="-12" r="3" /><circle cx="9" cy="-12" r="3" />
        </g>
      )
    case 'pug':
      return <path d="M-9-17q9 5 18 0M-6-12q6 3 12 0" stroke="#b9956a" strokeWidth="2" strokeLinecap="round" fill="none" />
    default:
      return null
  }
}

function Head({ look, eyes }: { look: Look; eyes: 'open' | 'shut' | 'happy' }) {
  return (
    <>
      <EarsBehind look={look} />
      <Fluff look={look} rx={25} ry={23} />
      <ellipse rx="25" ry="23" fill={look.body} stroke={look.edge && !look.fluff ? look.dark : 'none'} strokeWidth="1.5" />
      <Mask look={look} />
      {eyes === 'open' ? (
        <g>
          {[-9, 9].map((x) => (
            <g key={x}>
              <circle cx={x} cy="-1" r={look.eye ? 4.2 : 3.4} fill={look.eye ?? INK} />
              {look.eye && <circle cx={x} cy="-1" r="2.2" fill={INK} />}
              <circle cx={x + 1.2} cy="-2.4" r="1.2" fill="#fff" />
            </g>
          ))}
        </g>
      ) : (
        <path d={eyes === 'happy' ? 'M-13 1q4-6 8 0M5 1q4-6 8 0' : 'M-13-1q4 5 8 0M5-1q4 5 8 0'} stroke={look.eyeLine ?? INK} strokeWidth="2" strokeLinecap="round" fill="none" />
      )}
      <ellipse cy="10" rx={look.coat === 'pug' ? 14 : 11} ry={look.coat === 'pug' ? 10 : 8} fill={look.muzzle ?? look.light} />
      <ellipse cy="6.5" rx={look.dog ? 4 : 3.2} ry={look.dog ? 3 : 2.4} fill={look.dog ? '#2f2523' : '#f2808c'} />
      <path d="M0 9v3M-4 12q2 3 4 0q2 3 4 0" stroke={look.mouthLine ?? INK} strokeWidth="1.3" strokeLinecap="round" fill="none" />
      <g fill="#ff9aa8" opacity="0.55"><ellipse cx="-17" cy="8" rx="4" ry="2.6" /><ellipse cx="17" cy="8" rx="4" ry="2.6" /></g>
      {look.cat && <path d="M-14 9l-14-2M-14 13l-13 3M14 9l14-2M14 13l13 3" stroke={look.eyeLine ?? look.dark} strokeWidth="1" strokeLinecap="round" />}
      <EarsFront look={look} />
    </>
  )
}

/** The tail grows from the right hip (0,0). */
function Tail({ look }: { look: Look }) {
  const color = look.coat === 'points' ? look.dark : look.body
  const edge = look.edge ? look.dark : 'none'
  const stroke = (path: string, width: number, fill = color) => <path d={path} stroke={fill} strokeWidth={width} strokeLinecap="round" fill="none" />
  switch (look.tail) {
    case 'puff':
      return <circle cx="4" cy="-2" r="9" fill={color} stroke={edge} strokeWidth="1.5" />
    case 'stub':
      return <ellipse cx="3" cy="-4" rx="8" ry="6" fill={color} />
    case 'pom':
      return <>{stroke('M0 0q12-6 12-20', 4)}<circle cx="13" cy="-25" r="9" fill={color} stroke={look.dark} strokeWidth="1" /></>
    case 'short':
      return stroke('M0 0q16-2 16-20', 9, look.dark)
    case 'curl':
      return stroke('M-2-6q22 2 20-16t-16-9q-7 8 5 13', 8)
    case 'brush':
      return <>{stroke('M0 0q28 2 22-28', 15)}<circle cx="22" cy="-28" r="7.5" fill={look.light} /></>
    case 'fluffy':
      return <>{look.edge && stroke('M0 0q24 4 20-16t6-18', 18, look.dark)}{stroke('M0 0q24 4 20-16t6-18', 15)}</>
    default:
      return <>{look.edge && stroke('M0 0q24 4 20-16t6-20', 11, look.dark)}{stroke('M0 0q24 4 20-16t6-20', 9, look.coat === 'patches' ? SOOT : color)}</>
  }
}

const paws = (look: Look) => (look.coat === 'points' ? look.dark : look.light)

function Body({ look }: { look: Look }) {
  return (
    <>
      <g transform="translate(80 86)"><g className="garden-wag"><Tail look={look} /></g></g>
      <Fluff look={look} cx={60} cy={74} rx={25} ry={22} />
      <ellipse cx="60" cy="74" rx="25" ry="22" fill={look.body} stroke={look.edge && !look.fluff ? look.dark : 'none'} strokeWidth="1.5" />
      {look.coat === 'patches' && <><path d="M36 70q4-14 16-16 2 14-16 16Z" fill={ORANGE} /><path d="M85 74q0 14-12 20-4-16 12-20Z" fill={SOOT} /></>}
      <ellipse cx="60" cy="78" rx="14" ry="15" fill={look.coat === 'points' ? look.body : look.light} />
      <g fill={paws(look)} stroke={look.dark} strokeWidth="1"><ellipse cx="47" cy="93" rx="10" ry="6" /><ellipse cx="73" cy="93" rx="10" ry="6" /></g>
    </>
  )
}

function Sleeping({ look }: { look: Look }) {
  const rounded = look.tail === 'puff' || look.tail === 'stub' || look.tail === 'pom'
  return (
    <>
      <g className="garden-breathe">
        <Fluff look={look} cx={68} cy={78} rx={40} ry={20} />
        <ellipse cx="68" cy="78" rx="40" ry="20" fill={look.body} stroke={look.edge && !look.fluff ? look.dark : 'none'} strokeWidth="1.5" />
        {look.coat === 'stripes' && <path d="M70 60q4 8 0 14M82 61q4 8 0 14M94 66q3 6 0 11" stroke={look.dark} strokeWidth="3" strokeLinecap="round" fill="none" />}
        {look.coat === 'patches' && <><ellipse cx="72" cy="66" rx="13" ry="8" fill={ORANGE} /><ellipse cx="94" cy="76" rx="10" ry="9" fill={SOOT} /></>}
        {rounded
          ? <circle cx="106" cy="82" r="9" fill={look.body} stroke={look.dark} strokeWidth="1.5" />
          : <path d="M106 82q4 18-34 15" stroke={look.coat === 'patches' ? SOOT : look.dark} strokeWidth={look.tail === 'long' ? 8 : 12} strokeLinecap="round" fill="none" />}
      </g>
      <g transform="translate(34 75) rotate(-10) scale(0.9)"><Head look={look} eyes="shut" /></g>
      <g fill="#fff" stroke="#5b6bb5" strokeWidth="2.5" paintOrder="stroke" fontWeight="900">
        {[[52, 46, 10], [62, 36, 13], [74, 24, 16]].map(([x, y, size], i) => (
          <text key={i} className="garden-z" x={x} y={y} fontSize={size} style={{ animationDelay: `${i * 0.7}s` }}>z</text>
        ))}
      </g>
    </>
  )
}

function Watching({ look }: { look: Look }) {
  const edge = look.edge && !look.fluff ? look.dark : 'none'
  return (
    <>
      <Fluff look={look} cx={60} cy={76} rx={26} ry={21} />
      <ellipse cx="60" cy="76" rx="26" ry="21" fill={look.body} stroke={edge} strokeWidth="1.5" />
      {look.coat === 'stripes' && <path d="M48 66q12 6 24 0M46 76q14 7 28 0" stroke={look.dark} strokeWidth="3" strokeLinecap="round" fill="none" />}
      {look.coat === 'patches' && <><ellipse cx="49" cy="70" rx="11" ry="9" fill={ORANGE} /><ellipse cx="73" cy="83" rx="10" ry="8" fill={SOOT} /></>}
      {look.coat === 'husky' && <ellipse cx="60" cy="68" rx="16" ry="10" fill={look.dark} />}
      <g transform="translate(60 40)">
        <EarsBehind look={look} back />
        <Fluff look={look} rx={25} ry={23} />
        <ellipse rx="25" ry="23" fill={look.body} stroke={edge} strokeWidth="1" />
        {look.coat === 'stripes' && forehead(look)}
        {look.coat === 'patches' && <path d="M-20-12Q-6-26 4-20Q0-6-20-12Z" fill={ORANGE} />}
        <EarsFront look={look} />
      </g>
      <g transform="translate(62 94)"><g className="garden-wag"><Tail look={look} /></g></g>
    </>
  )
}

function Awake({ look, mood }: { look: Look; mood: Mood }) {
  return (
    <>
      <Body look={look} />
      {mood === 'eat' ? (
        <>
          <g className="garden-nod"><g transform="translate(60 55)"><Head look={look} eyes="happy" /></g></g>
          <g fill="#a9693a">{[48, 55, 62, 69, 74].map((x, i) => <circle key={x} cx={x} cy={81 - (i % 2) * 3} r="4.5" />)}</g>
          <path d="M36 82h48l-6 16H42Z" fill="#6bb7e0" /><path d="M36 82h48" stroke="#4c97c2" strokeWidth="4" strokeLinecap="round" />
        </>
      ) : (
        <g transform={`translate(60 43) rotate(${mood === 'groom' ? 12 : mood === 'play' ? -9 : 0})`}>
          <Head look={look} eyes={mood === 'groom' ? 'shut' : mood === 'play' ? 'happy' : 'open'} />
        </g>
      )}
      {mood === 'groom' && (
        <g className="garden-nod">
          <path d="M44 72Q36 66 47 55" stroke={look.coat === 'points' ? look.dark : look.body} strokeWidth="10" strokeLinecap="round" fill="none" />
          <ellipse cx="49" cy="54" rx="8" ry="7" fill={paws(look)} stroke={look.dark} strokeWidth="1" />
        </g>
      )}
      {mood === 'play' && (
        <g className="garden-roll">
          <circle cx="104" cy="87" r="11" fill="#ff6f7d" />
          <path d="M94 83q10 8 20 1M97 95q-2-12 11-18" stroke="#fff" strokeWidth="2.5" fill="none" />
        </g>
      )}
    </>
  )
}

export function Pet({ id, mood, className }: { id: string; mood: Mood; className?: string }) {
  const Critter = CRITTERS[id]
  const look = LOOKS[id] ?? LOOKS['pet-cat']!
  return (
    <svg className={className} viewBox="0 0 120 100" overflow="visible">
      <ellipse cx="62" cy="97" rx="42" ry="4" fill="#000" opacity="0.12" />
      {Critter ? <Critter mood={mood} /> : mood === 'sleep' ? <Sleeping look={look} /> : mood === 'watch' ? <Watching look={look} /> : <Awake look={look} mood={mood} />}
    </svg>
  )
}

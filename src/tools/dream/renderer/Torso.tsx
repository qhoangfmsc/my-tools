/**
 * The torso and everything worn on it. A top is the body outline filled with cloth; sleeveless and low-cut tops clip
 * the cloth to a shape (`cut`) and show skin under the rest. Bare tops show the build's anatomy (`Physique`).
 */
import { useId } from 'react'
import { Bust, bustShape, DeepVNeck, deepV, LaceHem, NightgownNeck, nightgownV, ScoopNeck } from './Bust'
import { buildOf } from './body'
import { Beads, GOWN_V, gownSlit, GownTrim, Train } from './Gown'
import { INK, line, tint } from './ink'
import type { Dressed } from './outfit'
import { BareChest, Bikini, Bra, ChestTattoo } from './Physique'
import { fashionCut, FashionTrim, MicroBikini, swimsuitTip } from './Fashion'
import { AoDaiFlaps, AoDaiTrim, SweaterKnit } from './Seasonal'
import { CostumeBack, costumeFit, CostumeTrim, isCostume, lifted, ROYAL_TIP, royalCut } from './Costume'

/** A woman's bust size as a number for `bustShape`. */
const BUST: Record<Dressed['bust'], number> = { small: 0.7, medium: 1.7, large: 3.6 }
const DRESSES: Dressed['top'][] = ['dress', 'scoop-dress']

/** Neck and deep armholes of the gym stringer, and the scoop and racer-back of the sports top (each a closed hole). */
const STRINGER_HOLES = 'M-10 -104Q-10 -86 0 -86Q10 -86 10 -104ZM-60 -115H-9Q-8 -76 -18 -66H-60ZM60 -115H9Q8 -76 18 -66H60Z'
const SPORTS_HOLES = 'M-9 -104Q-9 -93 0 -93Q9 -93 9 -104ZM-60 -115H-12Q-10 -92 -16 -86H-60ZM60 -115H12Q10 -92 16 -86H60Z'

/** Small flowers printed over the open boss shirt. */
function BossPrint({ color }: { color: string }) {
  const light = tint(color, 0.55)
  return (
    <g fill={light}>
      {[[-14, -90], [13, -84], [-11, -70], [15, -66], [-16, -58], [10, -97]].map(([x, y]) => (
        <g key={`${x}${y}`}>{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={x} cy={y! - 2} rx={1.2} ry={2} transform={`rotate(${a} ${x} ${y})`} />)}<circle cx={x} cy={y} r={0.9} fill={tint(color, -0.3)} /></g>
      ))}
    </g>
  )
}

/** Wide lapels of the open shirt, its front edges and a gold chain. */
function BossCollar({ color, hem }: { color: string; hem: number }) {
  return (
    <g>
      <path d="M-7 -103L-14 -92L-8 -86L-6 -103ZM7 -103L14 -92L8 -86L6 -103Z" fill={tint(color, 0.15)} {...line} strokeWidth={1.5} />
      <path d={`M-9 -86L-14 ${hem + 2}M9 -86L14 ${hem + 2}`} fill="none" {...line} strokeWidth={1.6} />
      <path d="M-8 -101Q0 -84 8 -101" fill="none" stroke="#e0b44c" strokeWidth={1.8} strokeDasharray="1.6 1" />
    </g>
  )
}

/** Neck and armholes of the men's tank top, cut out of the torso (each is a closed hole). */
const TANK_HOLES = 'M-8 -104Q-8 -92 0 -92Q8 -92 8 -104ZM-60 -115H-13Q-12 -88 -19 -80H-60ZM60 -115H13Q12 -88 19 -80H60Z'

export function Torso({ look }: { look: Dressed }) {
  const clip = `cut${useId().replace(/\W/g, '')}`
  const base = look.topColor
  const dark = tint(base, -0.3)
  const skinDark = tint(look.skin, -0.25)
  const female = look.gender === 'female'
  const build = buildOf(look)
  const { belly } = build
  const bust = female && look.top !== 'cloak' ? (BUST[look.bust] ?? 1) : 0
  const waist = (look.top === 'hiphop' ? 20 : female ? 12.5 : 16) + build.waist
  const strong = build.tone >= 1
  const shoulder = (look.top === 'hiphop' ? 23 : female ? 16.5 : 20) + build.shoulder
  // A bust pushes the side outline out round it and the waist line down below it.
  const royal = look.top === 'royal-gown'
  const shape = royal ? lifted(bustShape(bust)) : bustShape(bust)
  const side = Math.max(shape.x + shape.r + 1, shoulder + bust * 1.2)
  const waistY = bust ? Math.max(-78, shape.y + shape.r + 1) : -78
  const gala = look.top === 'gala-gown'
  const bare = look.top === 'shirtless' || look.top === 'tattoo'
  const swim = look.top === 'bra' || look.top === 'bikini'
  const sports = look.top === 'gym' && female
  const stringer = look.top === 'gym' && !female
  const boss = look.top === 'boss'
  // Tops that leave the belly bare: the torso is skin down to the waistband.
  const skinOnly = bare || swim || look.top === 'micro-bikini'
  const slip = look.top === 'slip-dress'
  const qipao = look.top === 'qipao'
  const swimsuit = look.top === 'swimsuit'
  const blazer = look.top === 'blazer-bra'
  const cropped = look.top === 'tube' || look.top === 'halter'
  const aoDai = look.top === 'ao-dai'
  const sweater = look.top === 'sweater'
  const costume = isCostume(look.top) ? look.top : null
  const fit = costume ? costumeFit(costume, female) : null
  const cloth = fit?.fill ?? base
  /** Tops whose cloth is shaped by `fashionCut`; the bust inside them takes the cloth colour. */
  const fitted = ['tube', 'halter', 'corset', 'off-shoulder'].includes(look.top)
  const hem = fit ? fit.hem : aoDai ? -56 : sweater ? -36 : skinOnly || sports || cropped ? -57 : boss || blazer ? -52 : qipao ? -10 : slip ? -36 : gala ? -4 : look.top === 'cloak' || look.top === 'nightgown' ? -16 : DRESSES.includes(look.top) ? -30 : look.top === 'bodycon' ? -36 : look.top === 'hiphop' ? -48 : look.top === 'croptop' ? Math.max(-72, waistY + 5) : -55
  const wide = fit ? fit.wide : sweater ? (female ? 19 : 21) : slip ? 19 : qipao ? 17 : gala ? 28 : look.top === 'cloak' ? 32 : look.top === 'nightgown' ? 24 : DRESSES.includes(look.top) ? 31 : look.top === 'bodycon' ? 14.5 : look.top === 'hiphop' ? 25 : female ? 17 : 19
  const chest = (s: number, to: string) => (bust ? `Q${s * side} ${shape.y - shape.r} ${s * side} ${shape.y}Q${s * side} ${shape.y + shape.r} ${to}` : `L${to}`)
  const chestUp = (s: number) => (bust ? `Q${s * side} ${shape.y + shape.r} ${s * side} ${shape.y}Q${s * side} ${shape.y - shape.r} ${s * shoulder} -94` : `L${s * shoulder} -94`)
  // Shoulder, chest (curving out for a bust), waist, then the belly or hips bulging out; down the left, up the right.
  const round = belly > 0 && hem > -50 && look.top !== 'bodycon'
  const hips = Math.max(look.top === 'bodycon' ? 6 : 0, build.hips)
  const plunge = look.top === 'nightgown' || slip
  const tank = look.top === 'tank'
  const vset = look.top === 'deep-v'
  const braBottom = bust ? shape.y + shape.r + 3 : -82
  // Sleepwear tops are the body outline in skin with the top cut out of it: a V down to the navel, or a tank top's neck and armholes.
  const slitted = gala || qipao
  const cut = (royal ? royalCut() : null) ?? fashionCut(look.top, shape, hem) ?? (swimsuit ? `M-60 -96L${deepV(swimsuitTip(shape)).slice(1)}L60 -96V0H-60Z` : qipao ? `M-60 -130H60V20H-60Z${gownSlit(wide, hem)}` : null) ?? (plunge ? `M-60 -96L${nightgownV(shape.y).slice(1)}L60 -96V0H-60Z` : vset ? `M-60 -96L${deepV().slice(1)}L60 -96V0H-60Z` : gala ? `M-60 -96L${deepV(GOWN_V).slice(1)}L60 -96V20H-60Z${gownSlit(wide, hem)}` : tank ? `M-60 -120H60V0H-60Z${TANK_HOLES}`
    : stringer ? `M-60 -120H60V0H-60Z${STRINGER_HOLES}` : sports ? `M-60 -120H60V${braBottom}H-60Z${SPORTS_HOLES}` : boss ? `M-60 -120H60V0H-60ZM-7 -103L-14 ${hem + 2}H14L7 -103Z` : null)
  const tummy = (s: number, to: string) => (round || hips ? `Q${s * (wide + Math.max(belly, hips))} ${(hem + waistY) / 2} ${to}` : `L${to}`)
  const outline = `M-6 -103Q${1 - shoulder} -101 ${-shoulder} -94${chest(-1, `${-waist} ${waistY}`)}${tummy(-1, `${-wide} ${hem}`)}Q0 ${hem + 7} ${wide} ${hem}`
    + `${tummy(1, `${waist} ${waistY}`)}${chestUp(1)}Q${shoulder - 1} -101 6 -103Q0 -99 -6 -103Z`
  return (
    <g>
      {look.top === 'croptop' && <path d="M-13 -76Q0 -72 13 -76L16 -58Q0 -54 -16 -58Z" fill={look.skin} {...line} />}
      {gala && <Train wide={wide} hem={hem} color={base} />}
      {costume && <CostumeBack top={costume} color={base} wide={wide} hem={hem} />}
      {aoDai && <AoDaiFlaps color={base} waist={waist} />}
      {cut && <><clipPath id={clip}><path d={cut} clipRule="evenodd" /></clipPath>{slitted && <clipPath id={`${clip}s`}><path d={`M-60 -130H60V20H-60Z${gownSlit(wide, hem)}`} clipRule="evenodd" /></clipPath>}<path d={outline} fill={look.skin} clipPath={slitted ? `url(#${clip}s)` : undefined} {...line} />
        {blazer && <><Bust size={bust} color={look.skin} /><BareChest look={look} /><Bra shape={shape} color="#1f1d24" skin={look.skin} /></>}</>}
      <g clipPath={cut ? `url(#${clip})` : undefined}>
      <path d={outline} fill={skinOnly ? look.skin : look.top === 'korean' ? '#f6f3ee' : cloth} {...(cut ? {} : line)} />
      {/* Dark patch on the right and under the chin. */}
      <path d={`M9 -98L${shoulder} -94${chest(1, `${waist} ${waistY}`)}${tummy(1, `${wide} ${hem}`)}Q${wide / 2} ${hem + 4} ${wide * 0.35} ${hem + 3}L8 -76Z`} fill={skinOnly ? skinDark : tint(cloth, -0.3)} opacity={skinOnly ? 0.3 : 0.4} />
      {(plunge || vset || gala || sports || fitted || swimsuit || qipao || royal) && bust > 0 && <Bust size={bust} color={base} shape={shape} />}
      {boss && <BossPrint color={base} />}
      {gala && <Beads color={base} waist={waist} waistY={waistY} wide={wide} hem={hem} />}
      </g>
      {!skinOnly && !fitted && !cropped && !swimsuit && <path d="M-9 -101Q0 -88 9 -101Q0 -97 -9 -101Z" fill={dark} opacity={0.6} />}
      {!skinOnly && !blazer && !swimsuit && !cropped && <path d={`M-12 ${hem - 6}q6 -2 11 1${bust ? '' : 'M-10 -80q4 4 9 4'}`} fill="none" stroke={tint(base, -0.45)} strokeWidth={1.4} strokeLinecap="round" />}
      {look.top === 'tshirt' && <path d={`M-7 -102.5Q0 -95 7 -102.5${bust ? '' : 'M5 -87h8v8q-4 2 -8 0Z'}`} fill="none" {...line} strokeWidth={1.4} />}
      {look.top === 'jacket' && (
        <>
          <path d={`M-6 -101L0 -80L6 -101V${hem + 4}H-6Z`} fill="#f4f1ec" {...line} strokeWidth={1.5} />
          <path d="M-7 -103L-13 -90L-2 -80M7 -103L13 -90L2 -80" fill={tint(base, 0.15)} {...line} strokeWidth={1.6} />
        </>
      )}
      {look.top === 'hoodie' && <path d="M-13 -102Q0 -80 13 -102Q0 -94 -13 -102ZM-4 -89v14M4 -89v14M-11 -64h22l-3 -9h-16Z" fill={dark} {...line} strokeWidth={1.5} />}
      {DRESSES.includes(look.top) && <path d="M-16 -72Q0 -66 16 -72M-12 -66L-18 -33M0 -66V-27M12 -66L18 -33" fill="none" stroke={tint(base, -0.4)} strokeWidth={1.6} strokeLinecap="round" />}
      {look.top === 'shirt' && <path d={`M-7 -103L-11 -93L0 -97L11 -93L7 -103M0 -97V${hem + 3}M-1 -89h2M-1 -80h2M-1 -71h2`} fill={tint(base, 0.2)} {...line} strokeWidth={1.6} />}
      {look.top === 'korean' && (
        <g>
          <path d={`M-14 -97L0 -77L14 -97L${waist + 2} -78L${wide + 2} ${hem}Q0 ${hem + 7} ${-wide - 2} ${hem}L${-waist - 2} -78Z`} fill={base} {...line} />
          <path d="M-7 -103L-10 -94L0 -97L10 -94L7 -103" fill="#fff" {...line} strokeWidth={1.5} />
          <path d={`M-13 -95L0 -77L13 -95M${-wide} ${hem - 4}Q0 ${hem + 2} ${wide} ${hem - 4}`} fill="none" stroke={tint(base, -0.4)} strokeWidth={2} />
        </g>
      )}
      {look.top === 'vest' && (
        <g>
          <path d="M-8 -102L0 -76L8 -102Q0 -98 -8 -102Z" fill="#fff" {...line} strokeWidth={1.5} />
          <path d="M-2.5 -97h5l-1 4l2 14l-3.5 4l-3.5 -4l2 -14Z" fill={tint(look.bottomColor, -0.2)} {...line} strokeWidth={1.2} />
          <path d={`M-9 -102L-13 -91L-7 -89L0 -74L7 -89L13 -91L9 -102M0 -74V${hem + 3}`} fill="none" {...line} strokeWidth={1.8} />
          <circle cx={3} cy={-68} r={1.6} fill={INK} />
        </g>
      )}
      {look.top === 'sporty' && <path d={`M-7 -103L-8 -94H8L7 -103M0 -94V${hem + 3}M${-waist} -78L-4 -86M${waist} -78L4 -86`} fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" />}
      {look.top === 'cardigan' && (
        <g>
          <path d={`M-7 -102L0 -82L7 -102Q0 -97 -7 -102Z`} fill="#fff" {...line} strokeWidth={1.4} />
          <path d={`M0 -82V${hem + 3}`} stroke={tint(base, -0.4)} strokeWidth={1.8} />
          {[-76, -68, -60].map((y) => <circle key={y} cx={3} cy={y} r={1.7} fill="#fff" stroke={INK} strokeWidth={1} />)}
        </g>
      )}
      {look.top === 'hiphop' && (
        <g>
          <path d="M-8 -101Q-9 -78 0 -74Q9 -78 8 -101" fill="none" stroke="#f2c14e" strokeWidth={3} strokeDasharray="3.5 1.5" />
          <circle cy={-72} r={4.5} fill="#f2c14e" {...line} strokeWidth={1.4} />
          <path d={`M${-wide + 3} -58Q0 -52 ${wide - 3} -58`} fill="none" stroke="#fff" strokeWidth={3} />
        </g>
      )}
      {look.top === 'croptop' && <path d="M-12 -74Q0 -70 12 -74" fill="none" stroke={tint(base, -0.4)} strokeWidth={2} />}
      {look.top === 'cloak' && <path d="M0 -99V-14M-17 -68H17" fill="none" stroke={tint(base, 0.45)} strokeWidth={3} />}
      {round && <path d={`M${-wide * 0.55} ${hem - 9}Q0 ${hem - 1} ${wide * 0.55} ${hem - 9}`} fill="none" stroke={tint(base, -0.4)} strokeWidth={1.5} strokeLinecap="round" />}
      {bust > 0 && !plunge && !vset && !gala && !sports && !fitted && !swimsuit && !qipao && !blazer && !royal && <Bust size={bust} color={skinOnly ? look.skin : look.top === 'korean' ? '#f6f3ee' : cloth} />}
      {(skinOnly || sports || boss || stringer || cropped) && <BareChest look={look} />}
      {(look.top === 'tattoo' || boss) && <ChestTattoo />}
      {look.top === 'bra' && <Bra shape={shape} color={base} skin={look.skin} />}
      {look.top === 'bikini' && <Bikini shape={shape} color={base} skin={look.skin} />}
      {look.top === 'micro-bikini' && <MicroBikini shape={shape} color={base} skin={look.skin} />}
      {swimsuit && <DeepVNeck skin={look.skin} trim={tint(base, -0.35)} strap={base} bust={bust} tip={swimsuitTip(shape)} />}
      <FashionTrim top={look.top} shape={shape} color={base} skin={look.skin} hem={hem} />
      {aoDai && <AoDaiTrim color={base} />}
      {costume && <CostumeTrim look={look} shape={shape} bust={bust} waist={waist} wide={wide} hem={hem} shoulder={shoulder} />}
      {royal && <DeepVNeck skin={look.skin} trim="#e0b44c" strap={base} bust={bust} tip={ROYAL_TIP} shape={shape} />}
      {sweater && <SweaterKnit color={base} wide={wide} hem={hem} />}
      {sports && <path d={`M${-waist - 3} ${braBottom}Q0 ${braBottom + 2.5} ${waist + 3} ${braBottom}`} fill="none" stroke={tint(base, -0.4)} strokeWidth={2.6} strokeLinecap="round" />}
      {sports && <path d="M-9 -104Q-9 -93 0 -93Q9 -93 9 -104M-12 -103Q-10 -92 -16 -86M12 -103Q10 -92 16 -86" fill="none" stroke={tint(base, -0.4)} strokeWidth={1.6} strokeLinejoin="round" />}
      {stringer && <path d="M-10 -103Q-10 -86 0 -86Q10 -86 10 -103M-9 -103Q-8 -76 -18 -66M9 -103Q8 -76 18 -66" fill="none" stroke={tint(base, -0.4)} strokeWidth={1.6} strokeLinejoin="round" />}
      {boss && <BossCollar color={base} hem={hem} />}
      {strong && !female && !skinOnly && !boss && !costume && !['korean', 'vest', 'jacket', 'cloak', 'hiphop'].includes(look.top) && (
        <path d="M-17 -89Q-9 -81 -1 -85M17 -89Q9 -81 1 -85" fill="none" stroke={tint(base, -0.4)} strokeWidth={1.4} strokeLinecap="round" />
      )}
      {tank && <path d="M-8 -103Q-8 -92 0 -92Q8 -92 8 -103M-13 -103Q-12 -88 -19 -80M13 -103Q12 -88 19 -80" fill="none" stroke={tint(base, -0.4)} strokeWidth={1.8} strokeLinejoin="round" />}
      {look.top === 'nightgown' && <path d={`M${-wide + 2} ${hem - 4}Q0 ${hem + 2} ${wide - 2} ${hem - 4}M-6 -60L-9 ${hem - 2}M6 -60L9 ${hem - 2}`} fill="none" stroke={tint(base, 0.35)} strokeWidth={1.6} strokeLinecap="round" />}
      {look.top === 'nightgown' && <LaceHem wide={wide} hem={hem} color={base} />}
      {plunge && <NightgownNeck shape={bustShape(bust)} skin={look.skin} trim={tint(base, -0.35)} strap={base} />}
      {look.top === 'bodycon' && (
        <g>
          <path d={`M-12 -101.5V${bust ? shape.y - shape.r * 0.7 : -94}Q0 ${bust ? shape.y - shape.r * 0.2 : -91} 12 ${bust ? shape.y - shape.r * 0.7 : -94}V-101.5Q0 -98 -12 -101.5Z`} fill={look.skin} />
          <path d={`M-12 -101.5V${bust ? shape.y - shape.r * 0.7 : -94}Q0 ${bust ? shape.y - shape.r * 0.2 : -91} 12 ${bust ? shape.y - shape.r * 0.7 : -94}V-101.5`} fill="none" stroke={tint(base, -0.35)} strokeWidth={2} strokeLinecap="round" />
          <path d={`M${-waist + 3} ${waistY + 6}Q0 ${waistY + 9} ${waist - 3} ${waistY + 6}M${-wide + 4} ${hem - 10}Q0 ${hem - 6} ${wide - 4} ${hem - 10}`} fill="none" stroke={tint(base, -0.4)} strokeWidth={1.3} strokeLinecap="round" />
        </g>
      )}
      {vset && <DeepVNeck skin={look.skin} trim={tint(base, -0.35)} strap={base} bust={bust} />}
      {gala && <><GownTrim wide={wide} hem={hem} color={base} /><DeepVNeck skin={look.skin} trim={tint(base, 0.5)} strap={base} bust={bust} tip={GOWN_V} /></>}
      {look.top === 'scoop-dress' && <ScoopNeck skin={look.skin} trim={tint(base, -0.35)} bust={bust} />}
    </g>
  )
}


/**
 * One story page, drawn in three layers: (1) the frames, cut neatly to their borders; (2) the characters and shapes spilling outside the frames;
 * (3) all the text, always on top.
 * 
 * While reading (`live`) only the newest frame moves, and the page splits into three stacked pictures: a still background,
 * the moving frame, the text. Each picture is a separate graphics-card layer so the motion does not force the background to redraw.
 */
import { useMemo } from 'react'
import { burstOut, captionBlock, placeBubbles, type Box, type Bubble, type TextBlock } from '../shared/bubbles'
import { LAYOUTS, PAGE, type Slot } from '../shared/layouts'
import { DEFAULT_PAPER } from '../shared/paper'
import { cleanSvg, MOTIONS } from '../shared/svg'
import { DEFAULT_LOOK, type Page, type Panel, type Role } from '../shared/types'
import { Character } from './Character'
import { pairUp } from './pairs'
import { Caption, SoundEffect, SpeechBubble } from './Lettering'

/** Fixed numbers by order, so rain and snow do not jump around on each redraw. */
const spread = (i: number, size: number) => ((i * 137.5) % 100) / 100 * size
const points = (slot: Slot) => slot.points.map((p) => p.join(',')).join(' ')
/** A whole frame's motion only runs once the frame has appeared. */
const camera = (panel: Panel, shown: boolean) => (!shown ? undefined : panel.effect === 'shake' ? 'dm-quake' : panel.effect === 'zoom' ? 'dm-zoom' : undefined)

function Weather({ effect, slot }: { effect: Panel['effect']; slot: Slot }) {
  const { w, h } = slot
  if (effect === 'rain') return <g stroke="#cfe8ff" strokeWidth={2} opacity={0.7}>{Array.from({ length: 40 }, (_, i) => <path key={i} className="dm-rain" style={{ animationDelay: `${-(i % 9) / 10}s` }} d={`M${spread(i, w)} ${spread(i * 7, h)}l-5 20`} />)}</g>
  if (effect === 'snow') return <g fill="#fff">{Array.from({ length: 36 }, (_, i) => <circle key={i} className="dm-snow" style={{ animationDelay: `${-(i % 17) / 3}s` }} cx={spread(i, w)} cy={spread(i * 7, h)} r={2 + (i % 3)} />)}</g>
  if (effect === 'speed') {
    const reach = Math.hypot(w, h) / 2
    // Comic-style speed lines: sharp triangles stabbing from the edge toward the middle.
    return <g className="dm-pulse" fill="#fff" opacity={0.75}>{Array.from({ length: 56 }, (_, i) => {
      const angle = (i / 56) * Math.PI * 2 + (i % 3) * 0.04
      const from = reach * (0.58 + (i % 7) / 22)
      const at = (a: number, r: number) => `${w / 2 + Math.cos(a) * r},${h / 2 + Math.sin(a) * r}`
      return <polygon key={i} points={`${at(angle, from)} ${at(angle - 0.016, reach)} ${at(angle + 0.016, reach)}`} />
    })}</g>
  }
  if (effect === 'flash') return <rect className="dm-flash" width={w} height={h} fill="#fff" />
  if (effect === 'dark') return <rect width={w} height={h} fill="#0b0f2a" opacity={0.3} />
  if (effect === 'blur') return <rect className="dm-haze" width={w} height={h} fill="#d9c9ff" />
  return null
}

type Looks = Map<string, Role>

const Actors = ({ panel, looks, out }: { panel: Panel; looks: Looks; out: boolean }) => (
  <>{panel.actors.map((actor, i) => !!actor.out === out && <Character key={i} actor={actor} role={looks.get(actor.who) ?? { look: DEFAULT_LOOK }} delay={-i * 0.7} />)}</>
)

/** `part`: "back" draws only the background, "rest" draws the rest over the background drawn in the layer below. */
function Frame({ panel, slot, id, looks, shown, part = 'all', enter }: { panel: Panel; slot: Slot; id: string; looks: Looks; shown: boolean; part?: 'all' | 'back' | 'rest'; enter?: boolean }) {
  const back = useMemo(() => cleanSvg(panel.back, `${id}b-`), [panel.back, id])
  const front = useMemo(() => cleanSvg(panel.front, `${id}f-`), [panel.front, id])
  const clip = part === 'rest' ? `${id}r` : id
  return (
    <g className={`${shown ? 'dm-panel' : 'dm-panel dm-hidden'} ${enter ? 'dm-enter' : ''}`}>
      <clipPath id={clip}><polygon points={points(slot)} /></clipPath>
      <g clipPath={`url(#${clip})`}>
        <g transform={`translate(${slot.x} ${slot.y})`}>
          {part !== 'rest' && <rect width={slot.w} height={slot.h} fill="#e8eef7" />}
          <g key={String(shown)} className={camera(panel, shown)}>
            {part !== 'rest' && <g dangerouslySetInnerHTML={{ __html: back }} />}
            {part !== 'back' && (
              <>
                <Actors panel={panel} looks={looks} out={false} />
                <g dangerouslySetInnerHTML={{ __html: front }} />
              </>
            )}
          </g>
          {part !== 'back' && (
            <>
              <Weather effect={panel.effect} slot={slot} />
              {/* Darken the four corners for depth. */}
              <rect width={slot.w} height={slot.h} fill="url(#dm-vignette)" />
            </>
          )}
        </g>
      </g>
      {part !== 'back' && <polygon points={points(slot)} fill="none" stroke="#17121f" strokeWidth={5} strokeLinejoin="round" />}
    </g>
  )
}

/**
 * Shapes spilling over the frame. Standing still, the white outline and drop shadow use a filter; while moving, the outline is a white-filled copy
 * placed behind, because recomputing the filter on every shape is expensive.
 */
function PopOut({ panel, slot, id, looks, shown, moving }: { panel: Panel; slot: Slot; id: string; looks: Looks; shown: boolean; moving?: boolean }) {
  const art = useMemo(() => cleanSvg(panel.out ?? '', `${id}o-`), [panel.out, id])
  if (!art && !panel.actors.some((a) => a.out)) return null
  const figures = (
    <>
      <g dangerouslySetInnerHTML={{ __html: art }} />
      <Actors panel={panel} looks={looks} out />
    </>
  )
  return (
    <g className={shown ? 'dm-panel' : 'dm-panel dm-hidden'}>
      <g transform={`translate(${slot.x} ${slot.y})`}>
        {moving ? (
          <>
            <g className="dm-rim" aria-hidden>{figures}</g>
            {figures}
          </>
        ) : (
          <g className="dm-popout">{figures}</g>
        )}
      </g>
    </g>
  )
}

/** A frame with a moving background scene or a shaking, zooming camera cannot have its background on the still layer. */
const shifting = (panel: Panel) => !!camera(panel, true) || MOTIONS.some((name) => new RegExp(`class=['"][^'"]*\\b${name}\\b`).test(panel.back))

interface Words { caption: TextBlock | null; bubbles: Bubble[] }

/** Lays out the text of the whole page in one go, so this frame's text does not overlap another frame's text. */
function letter(page: Page, slots: Slot[]): Words[] {
  const captions = slots.map((slot, i) => (page.panels[i] ? captionBlock(page.panels[i].caption, slot, page.panels[i].actors) : null))
  const taken: Box[] = captions.filter((c): c is TextBlock => !!c)
  return slots.map((slot, i) => {
    const panel = page.panels[i]
    const bubbles = panel ? placeBubbles(panel.lines, panel.actors, slot, taken) : []
    taken.push(...bubbles)
    return { caption: captions[i] ?? null, bubbles }
  })
}

/** One story page. `reveal` is the number of frames shown; left empty shows them all. `paper` is the page background colour. */
export function ComicPage({ page: source, id, cast = [], reveal = Infinity, paper = DEFAULT_PAPER, crop, className, live }: { page: Page; id: string; cast?: Role[]; reveal?: number; paper?: string; crop?: Slot; className?: string; live?: boolean }) {
  const looks = useMemo(() => new Map(cast.map((r) => [r.id, r])), [cast])
  const slots = LAYOUTS[source.layout]?.slots ?? LAYOUTS.one!.slots
  const page = useMemo(() => {
    const lookOf = (who: string) => (looks.get(who)?.art ? undefined : looks.get(who)?.look)
    const place = (panel: Panel, slot: Slot) => pairUp(panel.actors.map((a) => burstOut(a, slot)), lookOf)
    return { ...source, panels: source.panels.map((panel, i) => ({ ...panel, actors: place(panel, slots[i] ?? slots[0]!) })) }
  }, [source, slots, looks])
  const words = useMemo(() => letter(page, slots), [page, slots])
  const each = <T,>(draw: (panel: Panel, slot: Slot, i: number) => T) => slots.map((slot, i) => page.panels[i] && draw(page.panels[i], slot, i))
  const viewBox = crop ? `${crop.x} ${crop.y} ${crop.w} ${crop.h}` : `0 0 ${PAGE.width} ${PAGE.height}`
  const label = page.panels.map((p) => p.caption).join(' ')
  const ground = (
    <>
      <defs>
        <radialGradient id="dm-vignette" cx="50%" cy="45%" r="75%"><stop offset="0.6" stopColor="#140a24" stopOpacity="0" /><stop offset="1" stopColor="#140a24" stopOpacity="0.32" /></radialGradient>
      </defs>
      <rect className="dm-paper" width={PAGE.width} height={PAGE.height} style={{ fill: paper }} />
    </>
  )
  const texts = each((panel, slot, i) => (
    <g key={i} className={i < reveal ? 'dm-panel' : 'dm-panel dm-hidden'}>
      {panel.sfx?.map((sfx, k) => <SoundEffect key={k} sfx={sfx} x={slot.x + sfx.x} y={slot.y + sfx.y} />)}
      {words[i]!.caption && <Caption block={words[i]!.caption} />}
      {words[i]!.bubbles.map((bubble, k) => (
        <g key={`${k}-${i < reveal}`} className="dm-pop" style={{ animationDelay: `${0.25 + k * 0.4}s` }}><SpeechBubble bubble={bubble} /></g>
      ))}
    </g>
  ))
  const frame = (panel: Panel, slot: Slot, i: number) => <Frame key={i} panel={panel} slot={slot} id={`${id}-${i}`} looks={looks} shown={i < reveal} />
  const popOut = (panel: Panel, slot: Slot, i: number) => <PopOut key={i} panel={panel} slot={slot} id={`${id}-${i}`} looks={looks} shown={i < reveal} />

  if (!live) {
    return (
      <svg viewBox={viewBox} className={className} role="img" aria-label={label}>
        {ground}
        {each(frame)}
        {each(popOut)}
        {texts}
      </svg>
    )
  }

  // The newest frame is the one being read; frames already read stand still.
  const now = Math.min(reveal, page.panels.length) - 1
  const panel = page.panels[now]
  const slot = slots[now]
  const split = !!panel && !shifting(panel)
  return (
    <div className={`relative ${className ?? ''}`} role="img" aria-label={label}>
      <svg viewBox={viewBox} className="dm-layer dm-still" aria-hidden>
        {ground}
        {each((p, at, i) => i !== now && frame(p, at, i))}
        {split && slot && <Frame key={`b${now}`} panel={panel} slot={slot} id={`${id}-${now}`} looks={looks} shown part="back" enter />}
      </svg>
      <svg viewBox={viewBox} className="dm-layer" aria-hidden>
        {panel && slot && (
          <g key={now}>
            <Frame panel={panel} slot={slot} id={`${id}-${now}`} looks={looks} shown part={split ? 'rest' : 'all'} enter />
            <PopOut panel={panel} slot={slot} id={`${id}-${now}`} looks={looks} shown moving />
          </g>
        )}
      </svg>
      <svg viewBox={viewBox} className="dm-layer" aria-hidden>
        <g className="dm-still">{each((p, at, i) => i !== now && popOut(p, at, i))}</g>
        {texts}
      </svg>
    </div>
  )
}

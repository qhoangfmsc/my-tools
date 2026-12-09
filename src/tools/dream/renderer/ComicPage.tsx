/**
 * Một trang truyện, vẽ thành ba lớp: (1) các khung, cắt gọn theo viền; (2) nhân vật và hình tràn ra ngoài khung;
 * (3) toàn bộ chữ, luôn nằm trên cùng.
 */
import { useMemo } from 'react'
import { burstOut, captionBlock, placeBubbles, type Box, type Bubble, type TextBlock } from '../shared/bubbles'
import { LAYOUTS, PAGE, type Slot } from '../shared/layouts'
import { DEFAULT_PAPER } from '../shared/paper'
import { cleanSvg } from '../shared/svg'
import { DEFAULT_LOOK, type Look, type Page, type Panel, type Role } from '../shared/types'
import { Character } from './Character'
import { Caption, SoundEffect, SpeechBubble } from './Lettering'

/** Số cố định theo thứ tự, để mưa tuyết không nhảy chỗ mỗi lần vẽ lại. */
const spread = (i: number, size: number) => ((i * 137.5) % 100) / 100 * size
const points = (slot: Slot) => slot.points.map((p) => p.join(',')).join(' ')
/** Chuyển động của cả khung chỉ chạy khi khung đã hiện. */
const camera = (panel: Panel, shown: boolean) => (shown && (panel.effect === 'rung' || panel.effect === 'zoom') ? `dm-${panel.effect}` : undefined)

function Weather({ effect, slot }: { effect: Panel['effect']; slot: Slot }) {
  const { w, h } = slot
  if (effect === 'mua') return <g stroke="#cfe8ff" strokeWidth={2} opacity={0.7}>{Array.from({ length: 40 }, (_, i) => <path key={i} className="dm-rain" style={{ animationDelay: `${-(i % 9) / 10}s` }} d={`M${spread(i, w)} ${spread(i * 7, h)}l-5 20`} />)}</g>
  if (effect === 'tuyet') return <g fill="#fff">{Array.from({ length: 36 }, (_, i) => <circle key={i} className="dm-snow" style={{ animationDelay: `${-(i % 17) / 3}s` }} cx={spread(i, w)} cy={spread(i * 7, h)} r={2 + (i % 3)} />)}</g>
  if (effect === 'toc-do') {
    const reach = Math.hypot(w, h) / 2
    // Vạch tốc độ kiểu truyện tranh: tam giác nhọn đâm từ rìa vào giữa.
    return <g className="dm-nhap" fill="#fff" opacity={0.75}>{Array.from({ length: 56 }, (_, i) => {
      const angle = (i / 56) * Math.PI * 2 + (i % 3) * 0.04
      const from = reach * (0.58 + (i % 7) / 22)
      const at = (a: number, r: number) => `${w / 2 + Math.cos(a) * r},${h / 2 + Math.sin(a) * r}`
      return <polygon key={i} points={`${at(angle, from)} ${at(angle - 0.016, reach)} ${at(angle + 0.016, reach)}`} />
    })}</g>
  }
  if (effect === 'chop') return <rect className="dm-flash" width={w} height={h} fill="#fff" />
  if (effect === 'toi') return <rect width={w} height={h} fill="#0b0f2a" opacity={0.3} />
  if (effect === 'mo') return <rect className="dm-haze" width={w} height={h} fill="#d9c9ff" />
  return null
}

type Looks = Map<string, Look>

const Actors = ({ panel, looks, out }: { panel: Panel; looks: Looks; out: boolean }) => (
  <>{panel.actors.map((actor, i) => !!actor.out === out && <Character key={i} actor={actor} look={looks.get(actor.who) ?? DEFAULT_LOOK} delay={-i * 0.7} />)}</>
)

function Frame({ panel, slot, id, looks, shown }: { panel: Panel; slot: Slot; id: string; looks: Looks; shown: boolean }) {
  const back = useMemo(() => cleanSvg(panel.back, `${id}b-`), [panel.back, id])
  const front = useMemo(() => cleanSvg(panel.front, `${id}f-`), [panel.front, id])
  return (
    <g className={shown ? 'dm-panel' : 'dm-panel dm-hidden'}>
      <clipPath id={id}><polygon points={points(slot)} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <g transform={`translate(${slot.x} ${slot.y})`}>
          <rect width={slot.w} height={slot.h} fill="#e8eef7" />
          <g key={String(shown)} className={camera(panel, shown)}>
            <g dangerouslySetInnerHTML={{ __html: back }} />
            <Actors panel={panel} looks={looks} out={false} />
            <g dangerouslySetInnerHTML={{ __html: front }} />
          </g>
          <Weather effect={panel.effect} slot={slot} />
          {/* Tối dần bốn góc cho có chiều sâu. */}
          <rect width={slot.w} height={slot.h} fill="url(#dm-vignette)" />
        </g>
      </g>
      <polygon points={points(slot)} fill="none" stroke="#17121f" strokeWidth={5} strokeLinejoin="round" />
    </g>
  )
}

function PopOut({ panel, slot, id, looks, shown }: { panel: Panel; slot: Slot; id: string; looks: Looks; shown: boolean }) {
  const art = useMemo(() => cleanSvg(panel.out ?? '', `${id}o-`), [panel.out, id])
  if (!art && !panel.actors.some((a) => a.out)) return null
  return (
    <g className={shown ? 'dm-panel' : 'dm-panel dm-hidden'}>
      <g transform={`translate(${slot.x} ${slot.y})`}>
        <g className="dm-popout">
          <g dangerouslySetInnerHTML={{ __html: art }} />
          <Actors panel={panel} looks={looks} out />
        </g>
      </g>
    </g>
  )
}

interface Words { caption: TextBlock | null; bubbles: Bubble[] }

/** Xếp chữ cho cả trang một lượt, để chữ của khung này không đè chữ khung kia. */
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

/** Một trang truyện. `reveal` là số khung đã hiện; bỏ trống thì hiện hết. `paper` là màu nền trang. */
export function ComicPage({ page: source, id, cast = [], reveal = Infinity, paper = DEFAULT_PAPER, crop, className }: { page: Page; id: string; cast?: Role[]; reveal?: number; paper?: string; crop?: Slot; className?: string }) {
  const looks = useMemo(() => new Map(cast.map((r) => [r.id, r.look])), [cast])
  const slots = LAYOUTS[source.layout]?.slots ?? LAYOUTS.mot!.slots
  const page = useMemo(() => ({ ...source, panels: source.panels.map((panel, i) => ({ ...panel, actors: panel.actors.map((a) => burstOut(a, slots[i] ?? slots[0]!)) })) }), [source, slots])
  const words = useMemo(() => letter(page, slots), [page, slots])
  const each = <T,>(draw: (panel: Panel, slot: Slot, i: number) => T) => slots.map((slot, i) => page.panels[i] && draw(page.panels[i], slot, i))
  return (
    <svg viewBox={crop ? `${crop.x} ${crop.y} ${crop.w} ${crop.h}` : `0 0 ${PAGE.width} ${PAGE.height}`} className={className} role="img" aria-label={page.panels.map((p) => p.caption).join(' ')}>
      <defs>
        <radialGradient id="dm-vignette" cx="50%" cy="45%" r="75%"><stop offset="0.6" stopColor="#140a24" stopOpacity="0" /><stop offset="1" stopColor="#140a24" stopOpacity="0.32" /></radialGradient>
      </defs>
      <rect className="dm-paper" width={PAGE.width} height={PAGE.height} style={{ fill: paper }} />
      {each((panel, slot, i) => <Frame key={i} panel={panel} slot={slot} id={`${id}-${i}`} looks={looks} shown={i < reveal} />)}
      {each((panel, slot, i) => <PopOut key={i} panel={panel} slot={slot} id={`${id}-${i}`} looks={looks} shown={i < reveal} />)}
      {each((panel, slot, i) => (
        <g key={i} className={i < reveal ? 'dm-panel' : 'dm-panel dm-hidden'}>
          {panel.sfx?.map((sfx, k) => <SoundEffect key={k} sfx={sfx} x={slot.x + sfx.x} y={slot.y + sfx.y} />)}
          {words[i]!.caption && <Caption block={words[i]!.caption} />}
          {words[i]!.bubbles.map((bubble, k) => (
            <g key={`${k}-${i < reveal}`} className="dm-pop" style={{ animationDelay: `${0.25 + k * 0.4}s` }}><SpeechBubble bubble={bubble} /></g>
          ))}
        </g>
      ))}
    </svg>
  )
}

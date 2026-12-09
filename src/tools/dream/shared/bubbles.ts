/**
 * Lays out text on a story page. Text sits on the top layer so frames and characters never cover it;
 * here we handle the rest: wrapping lines, not overlapping, avoiding faces, not spilling off the page.
 */
import { PAGE, type Slot } from './layouts'
import type { Actor, Line } from './types'

export interface Box { x: number; y: number; w: number; h: number }
export interface TextBlock extends Box { rows: string[]; size: number }
export interface Bubble extends TextBlock {
  line: Line
  /** Where the bubble tail points (the speaker's mouth), if that person is in the frame. */
  tail: [number, number] | null
}

function wrap(text: string, limit: number): string[] {
  const rows: string[] = []
  for (const word of text.trim().split(/\s+/)) {
    const last = rows.at(-1)
    if (last !== undefined && last.length + word.length < limit) rows[rows.length - 1] = `${last} ${word}`
    else rows.push(word)
  }
  return rows
}

const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))
const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), Math.max(low, high))

/** Bold capital letters of a shout are wider than lowercase. */
const CHAR = { say: 0.56, think: 0.56, 'whisper': 0.54, shout: 0.68 }
/** The margin the bubble outline leaves around the text: horizontal, vertical. */
const PAD = { say: [13, 9], think: [18, 15], 'whisper': [13, 9], shout: [30, 22] } as const

function measure(text: string, kind: NonNullable<Line['kind']>, room: number) {
  const [px, py] = PAD[kind]
  let size = kind === 'shout' ? 16 : kind === 'whisper' ? 12.5 : 14
  for (;;) {
    const limit = Math.max(8, Math.min(24, Math.floor((room - px * 2) / (size * CHAR[kind]))))
    const rows = wrap(kind === 'shout' ? text.toLocaleUpperCase('vi') : text, limit)
    const w = Math.max(...rows.map((r) => r.length)) * size * CHAR[kind] + px * 2
    const h = rows.length * size * 1.3 + py * 2
    if (size <= 11 || (w <= room && h <= 150)) return { rows, size, w, h }
    size -= 1
  }
}

/** Head centre relative to the feet per pose (tilt included), on a character 200 tall. */
const HEAD: Partial<Record<Actor['pose'], [number, number]>> = { lie: [-52, 0], sit: [0, -126], run: [16, -138], fly: [13, -138], fall: [29, -61], kneel: [0, -122], roll: [48, -90], 'sneak': [24, -128], 'sprint': [34, -126], 'sit-floor': [0, -112], 'lie-prone': [52, 0], 'bow': [38, -112], kick: [-18, -136], punch: [10, -138], 'tiptoe': [0, -150], 'meditate': [0, -112], 'collapse': [44, -82], 'dejected': [12, -128] }

/** Character faces in page coordinates, so text avoids them. */
export function faceBox(actor: Actor, slot: Slot): Box {
  const [x, y] = HEAD[actor.pose] ?? [0, -140]
  // Rotating the whole body around the middle of the torso carries the head along.
  const turn = ((actor.spin ?? 0) * Math.PI) / 180
  const dx = x * Math.cos(turn) - (y + 90) * Math.sin(turn)
  const dy = x * Math.sin(turn) + (y + 90) * Math.cos(turn) - 90
  const k = actor.h / 200
  const cx = slot.x + actor.x + dx * k * (actor.flip ? -1 : 1)
  const cy = slot.y + actor.y + dy * k
  return { x: cx - 38 * k, y: cy - 38 * k, w: 76 * k, h: 76 * k }
}

/** A character's head must pass the frame edge by this much to clearly read as popping out. */
const BURST = 34

/**
 * The AI marked it as spilling over the frame but placed the character fully inside: scale up so it clearly passes out: upward,
 * or downward if the frame sits at the top of the page.
 */
export function burstOut(actor: Actor, slot: Slot): Actor {
  if (!actor.out || actor.pose === 'lie' || actor.pose === 'lie-prone') return actor
  const top = actor.y - actor.h
  const crosses = top < -20 || actor.y > slot.h + 20 || actor.x - actor.h * 0.3 < -20 || actor.x + actor.h * 0.3 > slot.w + 20
  if (crosses) return actor
  if (slot.y > BURST + 10) return { ...actor, h: Math.min(actor.h * 1.9, actor.y + BURST) }
  const y = slot.h + BURST
  return { ...actor, y, h: Math.min(actor.h * 1.9, y - Math.max(0, top)) }
}

/** Narration sits at the bottom of the frame; if it covers faces more than at the top of the frame, move it to the top. */
export function captionBlock(text: string, slot: Slot, actors: Actor[] = []): TextBlock | null {
  if (!text.trim()) return null
  const size = slot.safe.w < 220 ? 12 : 13.5
  const rows = wrap(text, Math.max(10, Math.floor((slot.safe.w - 28) / (size * 0.58))))
  const w = Math.min(slot.safe.w - 8, Math.max(...rows.map((r) => r.length)) * size * 0.58 + 20)
  const h = rows.length * size * 1.32 + 10
  const x = slot.x + slot.safe.x + (slot.safe.w - w) / 2
  const bottom = slot.y + slot.safe.y + slot.safe.h - h - 6
  const top = slot.y + slot.safe.y + 6
  const covered = (y: number) => actors.reduce((sum, a) => sum + overlap({ x, y, w, h }, faceBox(a, slot)), 0)
  return { rows, size, w, h, x, y: covered(top) < covered(bottom) ? top : bottom }
}

export function placeBubbles(lines: Line[], actors: Actor[], slot: Slot, taken: Box[]): Bubble[] {
  const area = { x: slot.x + slot.safe.x, y: slot.y + slot.safe.y, w: slot.safe.w, h: slot.safe.h }
  const faces = actors.map((a) => faceBox(a, slot))
  const used = [...taken]
  return lines.map((line) => {
    const { rows, size, w, h } = measure(line.text, line.kind ?? 'say', area.w - 8)
    // If a frame is too short the bubble may extend outside the frame, as long as it stays within the page.
    const fit = (x: number, y: number): Box => ({
      x: clamp(clamp(x, area.x + 4, area.x + area.w - w - 4), 4, PAGE.width - w - 4),
      y: clamp(clamp(y, area.y + 4, area.y + area.h - h - 4), 4, PAGE.height - h - 4),
      w, h
    })
    const wanted = fit(slot.x + line.x - w / 2, slot.y + line.y - h / 2)
    const spots = [wanted]
    for (let row = 0; row <= 8; row++) for (let col = 0; col <= 4; col++) spots.push(fit(area.x + ((area.w - w) * col) / 4, area.y + ((area.h - h) * row) / 8))
    // Overlapping other text is the worst, then overlapping a face; otherwise pick the spot nearest to the wish.
    const cost = (box: Box) =>
      used.reduce((sum, other) => sum + overlap(box, other), 0) * 20 +
      faces.reduce((sum, face) => sum + overlap(box, face), 0) * 4 +
      Math.hypot(box.x - wanted.x, box.y - wanted.y)
    const best = spots.reduce((a, b) => (cost(b) < cost(a) ? b : a))
    used.push(best)
    const speaker = actors.findIndex((a) => a.who === line.who)
    const face = speaker < 0 ? null : faces[speaker]!
    return { ...best, rows, size, line, tail: face && [face.x + face.w / 2, face.y + face.h * 0.8] }
  })
}

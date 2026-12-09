/**
 * Đặt chữ trên trang truyện. Chữ nằm ở lớp trên cùng nên không bị khung hay nhân vật che;
 * ở đây lo phần còn lại: tự xuống dòng, không đè nhau, tránh mặt, không tràn khỏi trang.
 */
import { PAGE, type Slot } from './layouts'
import type { Actor, Line } from './types'

export interface Box { x: number; y: number; w: number; h: number }
export interface TextBlock extends Box { rows: string[]; size: number }
export interface Bubble extends TextBlock {
  line: Line
  /** Chỗ đuôi bong bóng chỉ tới (miệng người nói), nếu người đó có trong khung. */
  tail: [number, number] | null
}

export function wrap(text: string, limit: number): string[] {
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

/** Chữ in hoa đậm của tiếng hét rộng hơn chữ thường. */
const CHAR = { noi: 0.56, nghi: 0.56, 'thi-tham': 0.54, het: 0.68 }
/** Phần viền bong bóng chừa quanh chữ: ngang, dọc. */
const PAD = { noi: [13, 9], nghi: [18, 15], 'thi-tham': [13, 9], het: [30, 22] } as const

function measure(text: string, kind: NonNullable<Line['kind']>, room: number) {
  const [px, py] = PAD[kind]
  let size = kind === 'het' ? 16 : kind === 'thi-tham' ? 12.5 : 14
  for (;;) {
    const limit = Math.max(8, Math.min(24, Math.floor((room - px * 2) / (size * CHAR[kind]))))
    const rows = wrap(kind === 'het' ? text.toLocaleUpperCase('vi') : text, limit)
    const w = Math.max(...rows.map((r) => r.length)) * size * CHAR[kind] + px * 2
    const h = rows.length * size * 1.3 + py * 2
    if (size <= 11 || (w <= room && h <= 150)) return { rows, size, w, h }
    size -= 1
  }
}

/** Tâm đầu so với bàn chân theo từng dáng (đã tính độ nghiêng), trên nhân vật cao 200. */
const HEAD: Partial<Record<Actor['pose'], [number, number]>> = { nam: [-52, 0], ngoi: [0, -126], chay: [16, -138], bay: [13, -138], nga: [29, -61], quy: [0, -122], lan: [48, -90], 'len-lut': [24, -128], 'chay-nhanh': [34, -126], 'ngoi-bet': [0, -112], 'nam-sap': [52, 0], 'cui-chao': [38, -112], da: [-18, -136], dam: [10, -138], 'nhon-chan': [0, -150], 'ngoi-thien': [0, -112], 'guc-nga': [44, -82], 'that-vong': [12, -128] }

/** Mặt nhân vật theo tọa độ trang, để chữ tránh ra. */
export function faceBox(actor: Actor, slot: Slot): Box {
  const [x, y] = HEAD[actor.pose] ?? [0, -140]
  // Xoay cả người quanh giữa thân thì đầu cũng đi theo.
  const turn = ((actor.spin ?? 0) * Math.PI) / 180
  const dx = x * Math.cos(turn) - (y + 90) * Math.sin(turn)
  const dy = x * Math.sin(turn) + (y + 90) * Math.cos(turn) - 90
  const k = actor.h / 200
  const cx = slot.x + actor.x + dx * k * (actor.flip ? -1 : 1)
  const cy = slot.y + actor.y + dy * k
  return { x: cx - 38 * k, y: cy - 38 * k, w: 76 * k, h: 76 * k }
}

/** Đầu nhân vật cần vượt mép khung chừng này mới thấy rõ là bật ra ngoài. */
const BURST = 34

/**
 * AI đánh dấu tràn khung nhưng đặt nhân vật còn nằm gọn thì phóng to cho vượt hẳn ra: lên trên,
 * hoặc xuống dưới nếu khung nằm sát đầu trang.
 */
export function burstOut(actor: Actor, slot: Slot): Actor {
  if (!actor.out || actor.pose === 'nam' || actor.pose === 'nam-sap') return actor
  const top = actor.y - actor.h
  const crosses = top < -20 || actor.y > slot.h + 20 || actor.x - actor.h * 0.3 < -20 || actor.x + actor.h * 0.3 > slot.w + 20
  if (crosses) return actor
  if (slot.y > BURST + 10) return { ...actor, h: Math.min(actor.h * 1.9, actor.y + BURST) }
  const y = slot.h + BURST
  return { ...actor, y, h: Math.min(actor.h * 1.9, y - Math.max(0, top)) }
}

/** Lời dẫn nằm đáy khung; nếu đè lên mặt nhiều hơn so với ở đỉnh khung thì đưa lên đỉnh. */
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
    const { rows, size, w, h } = measure(line.text, line.kind ?? 'noi', area.w - 8)
    // Khung quá thấp thì bong bóng được lấn ra ngoài khung, miễn còn trong trang.
    const fit = (x: number, y: number): Box => ({
      x: clamp(clamp(x, area.x + 4, area.x + area.w - w - 4), 4, PAGE.width - w - 4),
      y: clamp(clamp(y, area.y + 4, area.y + area.h - h - 4), 4, PAGE.height - h - 4),
      w, h
    })
    const wanted = fit(slot.x + line.x - w / 2, slot.y + line.y - h / 2)
    const spots = [wanted]
    for (let row = 0; row <= 8; row++) for (let col = 0; col <= 4; col++) spots.push(fit(area.x + ((area.w - w) * col) / 4, area.y + ((area.h - h) * row) / 8))
    // Đè lên chữ khác tệ nhất, rồi tới đè mặt; còn lại chọn chỗ gần ý muốn.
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

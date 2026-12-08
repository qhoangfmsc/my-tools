/** Chọn nhạc và tiếng động cho từng khung. Hàm thuần để test được. */
import { MOODS, SOUNDS, type Mood, type Page, type Panel, type Sound, type SoundFile } from './types'

export const fileRef = (id: string) => `file:${id}`
export const fileId = (ref: string) => (ref.startsWith('file:') ? ref.slice(5) : null)

export const MOOD_NAMES: Record<Mood, string> = { yen: 'Bình yên', vui: 'Vui', buon: 'Buồn', so: 'Rùng rợn', 'gay-can': 'Gay cấn', 'ky-ao': 'Kỳ ảo' }
export const SOUND_NAMES: Record<Sound, string> = {
  mua: 'Mưa', gio: 'Gió', sam: 'Sấm', nuoc: 'Nước', vut: 'Vút', ram: 'Rầm', tim: 'Tim đập', buoc: 'Bước chân', 'go-cua': 'Gõ cửa',
  ket: 'Cửa kẽo kẹt', chuong: 'Chuông', 'lap-lanh': 'Lấp lánh', meo: 'Mèo', cho: 'Chó', chim: 'Chim', gam: 'Thú gầm'
}

/** Bỏ lựa chọn trỏ tới file đã xóa hoặc tên không còn. */
const known = (ref: string, builtin: readonly string[], files: SoundFile[]) =>
  builtin.includes(ref) || files.some((f) => fileRef(f.id) === ref)

const CHOICES = ['tat', ...MOODS]
/** Khung này có bắt đầu một đoạn nhạc mới không; trỏ tới file đã xóa thì coi như không. */
export const startsMusic = (panel: Panel, files: SoundFile[]): boolean =>
  !!panel.audio?.music && known(panel.audio.music, ['tu-dong', ...CHOICES], files)

/*
 * Nhạc nền là các đoạn nối tiếp nhau trên dãy khung của cả truyện, mỗi khung chỉ thuộc một đoạn nên không bao giờ
 * có hai bản nhạc cùng lúc. `choices[i]` là nhạc đã chọn cho khung i; "tu-dong" là đổi theo cảnh.
 */
export function musicChoices(panels: Panel[], whole: string | undefined, files: SoundFile[]): string[] {
  let chosen = whole && known(whole, CHOICES, files) ? whole : 'tu-dong'
  return panels.map((panel) => (chosen = startsMusic(panel, files) ? panel.audio!.music! : chosen))
}

/** Nhạc thật sự phát ở từng khung. */
export const musicTrack = (choices: string[], moods: Mood[]): string[] => choices.map((c, i) => (c === 'tu-dong' ? moods[i]! : c))

/** Đặt một bản nhạc cho đoạn từ khung `from` đến `to` (tính cả hai đầu), phần nhạc cũ trong đó bị thay. */
export const applyMusic = (choices: string[], from: number, to: number, music: string): string[] =>
  choices.map((c, i) => (i >= from && i <= to ? music : c))

export function segments(choices: string[]): { from: number; to: number; music: string }[] {
  const found: { from: number; to: number; music: string }[] = []
  choices.forEach((music, i) => {
    const last = found.at(-1)
    if (last?.music === music) last.to = i
    else found.push({ from: i, to: i, music })
  })
  return found
}

/** Chỗ cần ghi dấu "đổi nhạc từ đây" để dựng lại đúng các đoạn: [số khung, nhạc]. */
export const markersOf = (choices: string[]): [number, string][] =>
  segments(choices).filter((s) => s.from > 0 || s.music !== 'tu-dong').map((s) => [s.from, s.music])

export function musicName(ref: string, files: SoundFile[]): string {
  if (ref === 'tu-dong') return 'Tự đổi theo cảnh'
  if (ref === 'tat') return 'Không có nhạc'
  return MOOD_NAMES[ref as Mood] ?? files.find((f) => fileRef(f.id) === ref)?.name ?? 'Tự đổi theo cảnh'
}

const COLORS: Record<string, string> = { 'tu-dong': '#cbd5e1', tat: '#64748b', yen: '#6cbf8b', vui: '#f2b92c', buon: '#6a9bdc', so: '#8b6bb8', 'gay-can': '#ea6a45', 'ky-ao': '#df7fba' }
const FILE_COLORS = ['#17a2a2', '#b0713a', '#4f63c8', '#9aa52c', '#c2477a']
/** Màu của một bản nhạc trên thanh thời gian. */
export const musicColor = (ref: string, files: SoundFile[]): string =>
  COLORS[ref] ?? FILE_COLORS[Math.max(0, files.findIndex((f) => fileRef(f.id) === ref)) % FILE_COLORS.length]!

/** Số giây dừng ở một khung khi tự chạy: mặc định đủ đọc hết chữ. */
export const defaultHold = (panel: Panel): number =>
  Math.round(22 + (panel.caption.length + panel.lines.reduce((n, l) => n + l.text.length, 0)) * 0.55) / 10
export const holdOf = (panel: Panel): number => panel.audio?.hold ?? defaultHold(panel)

/** Tiếng của một khung: người dùng đã chỉnh thì theo họ (kể cả bỏ hết), chưa thì tự động. */
export const soundRefs = (panel: Panel, files: SoundFile[]): string[] =>
  (panel.audio?.sounds ?? soundsOf(panel)).filter((ref) => known(ref, SOUNDS, files))

/** Đoán không khí của khung vẽ trước đây (chưa có `mood`); không có dấu hiệu gì thì trả về null. */
export function moodOf(panel: Panel): Mood | null {
  if (panel.mood) return panel.mood
  const faces = new Set(panel.actors.map((a) => a.face))
  if (panel.effect === 'toc-do' || panel.effect === 'rung' || faces.has('gian')) return 'gay-can'
  if (panel.effect === 'toi' || faces.has('so') || faces.has('dau')) return 'so'
  if (faces.has('khoc') || faces.has('buon')) return 'buon'
  if (panel.effect === 'mo' || faces.has('ngac-nhien')) return 'ky-ao'
  return faces.has('vui') ? 'vui' : null
}

/** Nhạc của mọi khung: khung không có dấu hiệu thì giữ nhạc đang phát, đỡ đổi qua đổi lại. */
export function moodTrack(pages: Page[]): Mood[][] {
  let current: Mood = 'yen'
  return pages.map((page) => page.panels.map((panel) => (current = moodOf(panel) ?? current)))
}

/** Chữ tượng thanh tiếng Việt đoán ra tiếng gì. */
const WORDS: [RegExp, Sound][] = [
  [/thình|thịch/, 'tim'], [/rầm|ầm|bùm|đùng|bốp|rắc|choang/, 'ram'], [/ào|ùm|tõm|bõm|róc rách/, 'nuoc'],
  [/vút|vèo|vù|xoẹt|phóng/, 'vut'], [/cộc|cốc/, 'go-cua'], [/két|kẽo|kẹt/, 'ket'], [/bính|boong|keng|reng/, 'chuong'],
  [/meo/, 'meo'], [/gâu|ẳng/, 'cho'], [/chíp|chiếp|líu lo/, 'chim'], [/gầm|grừ|gào/, 'gam'],
  [/lộp|bộp|cộp/, 'buoc'], [/lấp lánh|leng keng|ting/, 'lap-lanh']
]
const BY_EFFECT: Partial<Record<Panel['effect'], Sound>> = { mua: 'mua', tuyet: 'gio', 'toc-do': 'vut', chop: 'sam', rung: 'ram' }

/** Tiếng của khung: Claude chọn, cộng với tiếng suy ra từ hiệu ứng và chữ tượng thanh; nhiều nhất ba tiếng. */
export function soundsOf(panel: Panel): Sound[] {
  const found = new Set<Sound>(panel.sounds ?? [])
  for (const { text } of panel.sfx ?? []) {
    const word = WORDS.find(([pattern]) => pattern.test(text.toLowerCase()))
    if (word) found.add(word[1])
  }
  // Hiệu ứng chỉ bù thêm: đã có tiếng cụ thể thì không chen tiếng chung chung vào.
  const effect = BY_EFFECT[panel.effect]
  if (effect && (effect === 'mua' || !found.size)) found.add(effect)
  return [...found].slice(0, 3)
}

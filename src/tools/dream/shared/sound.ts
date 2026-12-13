/** Chooses music and sound effects for each frame. Pure functions so they can be tested. */
import { MOODS, SOUNDS, type Mood, type Page, type Panel, type Sound, type SoundFile } from './types'

export const fileRef = (id: string) => `file:${id}`
export const fileId = (ref: string) => (ref.startsWith('file:') ? ref.slice(5) : null)

const MOOD_NAMES: Record<Mood, string> = { calm: 'Bình yên', happy: 'Vui', sad: 'Buồn', scared: 'Rùng rợn', 'tense': 'Gay cấn', 'mystic': 'Kỳ ảo' }
export const SOUND_NAMES: Record<Sound, string> = {
  rain: 'Mưa', wind: 'Gió', thunder: 'Sấm', water: 'Nước', whoosh: 'Vút', thud: 'Rầm', heartbeat: 'Tim đập', footsteps: 'Bước chân', 'knock': 'Gõ cửa',
  creak: 'Cửa kẽo kẹt', bell: 'Chuông', 'sparkle': 'Lấp lánh', meow: 'Mèo', dog: 'Chó', bird: 'Chim', growl: 'Thú gầm'
}

/** The uploads that are music. One saved before `kind` was noted counts unless frames only use it as a sound effect. */
export function musicFiles(files: SoundFile[], panels: Panel[]): SoundFile[] {
  const music = new Set(panels.map((p) => p.audio?.music))
  const effects = new Set(panels.flatMap((p) => p.audio?.sounds ?? []))
  return files.filter((f) => (f.kind ? f.kind === 'music' : music.has(fileRef(f.id)) || !effects.has(fileRef(f.id))))
}

/** Drops choices pointing to deleted files or names that no longer exist. */
const known = (ref: string, builtin: readonly string[], files: SoundFile[]) =>
  builtin.includes(ref) || files.some((f) => fileRef(f.id) === ref)

const CHOICES = ['off', ...MOODS]
/** Whether this frame starts a new music segment; pointing to a deleted file counts as no. */
const startsMusic = (panel: Panel, files: SoundFile[]): boolean =>
  !!panel.audio?.music && known(panel.audio.music, ['auto', ...CHOICES], files)

/** The music chosen for each frame; "auto" means change with the scene. */
export function musicChoices(panels: Panel[], whole: string | undefined, files: SoundFile[]): string[] {
  let chosen = whole && known(whole, CHOICES, files) ? whole : 'auto'
  return panels.map((panel) => (chosen = startsMusic(panel, files) ? panel.audio!.music! : chosen))
}

/** The music that actually plays at each frame. */
export const musicTrack = (choices: string[], moods: Mood[]): string[] => choices.map((c, i) => (c === 'auto' ? moods[i]! : c))

export function musicName(ref: string, files: SoundFile[]): string {
  if (ref === 'auto') return 'Tự đổi theo cảnh'
  if (ref === 'off') return 'Không có nhạc'
  return MOOD_NAMES[ref as Mood] ?? files.find((f) => fileRef(f.id) === ref)?.name ?? 'Tự đổi theo cảnh'
}

const COLORS: Record<string, string> = { 'auto': '#cbd5e1', off: '#64748b', calm: '#6cbf8b', happy: '#f2b92c', sad: '#6a9bdc', scared: '#8b6bb8', 'tense': '#ea6a45', 'mystic': '#df7fba' }
const FILE_COLORS = ['#17a2a2', '#b0713a', '#4f63c8', '#9aa52c', '#c2477a']
/** Colour of a track on the timeline bar. */
export const musicColor = (ref: string, files: SoundFile[]): string =>
  COLORS[ref] ?? FILE_COLORS[Math.max(0, files.findIndex((f) => fileRef(f.id) === ref)) % FILE_COLORS.length]!

/** Auto-play speed relative to the original slow reading pace; raising it switches frames faster. */
const READING_SPEED = 1.5

/** Seconds to pause on a frame when auto-playing: by default enough to read all the text. */
const defaultHold = (panel: Panel): number =>
  Math.round((22 + (panel.caption.length + panel.lines.reduce((n, l) => n + l.text.length, 0)) * 0.55) / READING_SPEED) / 10
/** The last frame of each page pauses this many seconds by default to take in the whole page before flipping; the user can still adjust it. */
const PAGE_END_HOLD = 4.5
export const holdOf = (panel: Panel, endsPage = false): number => (panel.audio?.hold ?? (endsPage ? PAGE_END_HOLD : defaultHold(panel)))

/** A frame's sounds: if the user adjusted them follow the user (even removing all), otherwise automatic. */
export const soundRefs = (panel: Panel, files: SoundFile[]): string[] =>
  (panel.audio?.sounds ?? soundsOf(panel)).filter((ref) => known(ref, SOUNDS, files))

/** Guesses the ambience of a frame drawn earlier (without `mood`); returns null if there is no sign. */
function moodOf(panel: Panel): Mood | null {
  if (panel.mood) return panel.mood
  const faces = new Set(panel.actors.map((a) => a.face))
  if (panel.effect === 'speed' || panel.effect === 'shake' || ['angry', 'furious', 'hatred', 'fierce', 'gritted'].some((x) => faces.has(x as never))) return 'tense'
  if (panel.effect === 'dark' || faces.has('scared') || faces.has('pain')) return 'scared'
  if (faces.has('cry') || faces.has('sob') || faces.has('sad') || faces.has('despair')) return 'sad'
  if (panel.effect === 'blur' || faces.has('surprised') || faces.has('dizzy')) return 'mystic'
  return faces.has('happy') || faces.has('laugh') || faces.has('love') || [...faces].some((x) => x.startsWith('meme-')) ? 'happy' : null
}

/** Music for every frame: a frame with no sign keeps the music playing, to avoid switching back and forth. */
export function moodTrack(pages: Page[]): Mood[][] {
  let current: Mood = 'calm'
  return pages.map((page) => page.panels.map((panel) => (current = moodOf(panel) ?? current)))
}

/** Which sound a Vietnamese onomatopoeia guesses. */
const WORDS: [RegExp, Sound][] = [
  [/thình|thịch/, 'heartbeat'], [/rầm|ầm|bùm|đùng|bốp|rắc|choang/, 'thud'], [/ào|ùm|tõm|bõm|róc rách/, 'water'],
  [/vút|vèo|vù|xoẹt|phóng/, 'whoosh'], [/cộc|cốc/, 'knock'], [/két|kẽo|kẹt/, 'creak'], [/bính|boong|keng|reng/, 'bell'],
  [/meo/, 'meow'], [/gâu|ẳng/, 'dog'], [/chíp|chiếp|líu lo/, 'bird'], [/gầm|grừ|gào/, 'growl'],
  [/lộp|bộp|cộp/, 'footsteps'], [/lấp lánh|leng keng|ting/, 'sparkle']
]
const BY_EFFECT: Partial<Record<Panel['effect'], Sound>> = { rain: 'rain', snow: 'wind', 'speed': 'whoosh', flash: 'thunder', shake: 'thud' }

/** A frame's sounds: Claude's choice, plus sounds inferred from the effect and onomatopoeia; at most three sounds. */
export function soundsOf(panel: Panel): Sound[] {
  const found = new Set<Sound>(panel.sounds ?? [])
  for (const { text } of panel.sfx ?? []) {
    const word = WORDS.find(([pattern]) => pattern.test(text.toLowerCase()))
    if (word) found.add(word[1])
  }
  // The effect only tops up: if a specific sound already exists, no generic sound is added.
  const effect = BY_EFFECT[panel.effect]
  if (effect && (effect === 'rain' || !found.size)) found.add(effect)
  return [...found].slice(0, 3)
}

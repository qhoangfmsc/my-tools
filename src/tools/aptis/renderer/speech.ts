/** Reads English, and Vietnamese for Teacher Globe, with the operating system's built-in voices: no network needed. */
import { segments, type Beat } from '../shared/teacher'
const FEMALE = ['Samantha', 'Karen', 'Moira', 'Tessa', 'Serena', 'Kate', 'Martha']
const MALE = ['Daniel', 'Arthur', 'Rishi', 'Aaron', 'Oliver']
const NORMAL = 0.9
export const SLOW = 0.6

speechSynthesis.getVoices()

function pick(names: string[]) {
  const english = speechSynthesis.getVoices().filter((v) => v.lang.startsWith('en') && v.localService)
  for (const name of names) {
    const voice = english.find((v) => v.name.startsWith(name))
    if (voice) return voice
  }
  return null
}

let turn = 0

export function stopSpeaking() {
  turn++
  speechSynthesis.cancel()
  held.length = 0
}

export type Line = [who: 'M' | 'W', text: string]

/** Reads in sequence; `who` switches male/female voice for a dialogue. */
export function speakLines(lines: Line[], rate = NORMAL, onDone?: () => void) {
  stopSpeaking()
  const mine = turn
  const female = pick(FEMALE) ?? pick(MALE)
  const male = pick(MALE) ?? female
  lines.forEach(([who, text], i) => {
    const utterance = new SpeechSynthesisUtterance(text)
    const voice = who === 'M' ? male : female
    if (voice) utterance.voice = voice
    utterance.lang = voice?.lang ?? 'en-GB'
    utterance.rate = rate
    // If the machine has only one voice, lower the pitch so the two people can still be told apart.
    if (who === 'M' && male === female) utterance.pitch = 0.7
    if (i === lines.length - 1) utterance.onend = () => mine === turn && onDone?.()
    speechSynthesis.speak(utterance)
  })
}

export const speak = (text: string, rate = NORMAL, onDone?: () => void) => speakLines([['W', text]], rate, onDone)

/** Two-person dialogue: the first person has a female voice, the other a male voice. */
export const dialogue = (lines: [who: string, text: string][]): Line[] => lines.map(([who, text]) => [who === lines[0]?.[0] ? 'W' : 'M', text])

const vietnamese = () => speechSynthesis.getVoices().find((v) => v.lang.replace('_', '-').startsWith('vi') && v.localService) ?? null
export const hasVietnameseVoice = () => !!vietnamese()

// Keep a reference: Chromium may collect the utterance being read and never report it finished.
let held: SpeechSynthesisUtterance[] = []

/**
 * Reads one line of Globe's speech then calls `onDone` exactly once, even when interrupted midway
 * or the voice never reports done, so a lesson never stalls. Returns a cancel function (which does not call `onDone`).
 */
export function narrate(beat: Beat, onDone: () => void = () => {}): () => void {
  stopSpeaking()
  const english = pick(FEMALE) ?? pick(MALE)
  const teacher = vietnamese()
  const parts: { text: string; voice: SpeechSynthesisVoice | null; lang: string; rate: number }[] = []
  let silent = 0
  for (const [lang, text] of segments(beat.text)) {
    if (lang === 'en') parts.push({ text, voice: english, lang: english?.lang ?? 'en-GB', rate: NORMAL })
    // A machine with no Vietnamese voice still leaves time to read the text.
    else if (teacher) parts.push({ text, voice: teacher, lang: teacher.lang, rate: 1.08 })
    else silent += text.length * 45
  }
  if (beat.listen) parts.push({ text: beat.listen.text, voice: english, lang: english?.lang ?? 'en-GB', rate: beat.listen.slow ? SLOW : NORMAL })
  let over = false
  const finish = () => {
    if (over) return
    over = true
    clearTimeout(fallback)
    onDone()
  }
  const spoken = parts.reduce((n, p) => n + p.text.length, 0)
  const fallback = setTimeout(finish, parts.length ? 4000 + silent + spoken * 160 : Math.max(1200, silent))
  held = parts.map((part, i) => {
    const utterance = new SpeechSynthesisUtterance(part.text)
    if (part.voice) utterance.voice = part.voice
    utterance.lang = part.lang
    utterance.rate = part.rate
    if (i === parts.length - 1) utterance.onend = () => setTimeout(finish, silent)
    utterance.onerror = finish
    speechSynthesis.speak(utterance)
    return utterance
  })
  const mine = turn
  return () => {
    over = true
    clearTimeout(fallback)
    if (mine === turn) stopSpeaking()
  }
}

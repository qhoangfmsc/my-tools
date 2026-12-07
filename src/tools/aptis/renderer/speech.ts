/** Đọc tiếng Anh, và tiếng Việt cho cô Globe, bằng giọng có sẵn của hệ điều hành: không cần mạng. */
import { segments, type Beat } from '../shared/teacher'
const FEMALE = ['Samantha', 'Karen', 'Moira', 'Tessa', 'Serena', 'Kate', 'Martha']
const MALE = ['Daniel', 'Arthur', 'Rishi', 'Aaron', 'Oliver']
export const NORMAL = 0.9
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
}

export type Line = [who: 'M' | 'W', text: string]

/** Đọc lần lượt; `who` đổi giọng nam/nữ cho đoạn hội thoại. */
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
    // Máy chỉ có một giọng thì hạ cao độ để còn phân biệt được hai người.
    if (who === 'M' && male === female) utterance.pitch = 0.7
    if (i === lines.length - 1) utterance.onend = () => mine === turn && onDone?.()
    speechSynthesis.speak(utterance)
  })
}

export const speak = (text: string, rate = NORMAL, onDone?: () => void) => speakLines([['W', text]], rate, onDone)

/** Lời thoại hai người: người đầu tiên giọng nữ, người còn lại giọng nam. */
export const dialogue = (lines: [who: string, text: string][]): Line[] => lines.map(([who, text]) => [who === lines[0]?.[0] ? 'W' : 'M', text])

const vietnamese = () => speechSynthesis.getVoices().find((v) => v.lang.replace('_', '-').startsWith('vi') && v.localService) ?? null
export const hasVietnameseVoice = () => !!vietnamese()

// Giữ tham chiếu: Chromium có thể dọn mất câu đang đọc và không báo đã đọc xong.
let held: SpeechSynthesisUtterance[] = []

/**
 * Đọc một đoạn thoại của Globe rồi gọi `onDone` đúng một lần, kể cả khi bị ngắt giữa chừng
 * hoặc giọng đọc không báo xong, để buổi học không bao giờ đứng. Trả về hàm huỷ (không gọi `onDone`).
 */
export function narrate(beat: Beat, onDone: () => void = () => {}): () => void {
  stopSpeaking()
  const english = pick(FEMALE) ?? pick(MALE)
  const teacher = vietnamese()
  const parts: { text: string; voice: SpeechSynthesisVoice | null; lang: string; rate: number }[] = []
  let silent = 0
  for (const [lang, text] of segments(beat.text)) {
    if (lang === 'en') parts.push({ text, voice: english, lang: english?.lang ?? 'en-GB', rate: NORMAL })
    // Máy không có giọng Việt thì vẫn chừa thời gian đọc chữ.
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

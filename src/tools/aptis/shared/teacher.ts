/**
 * Teacher Globe's lines in the review session, written in the Avatar tool's script style:
 * each segment has a line, an expression and a motion. Text inside [[...]] is read in an English voice.
 */
import type { Effect, Expression } from '../../avatar/shared/types'
import { shuffle, type Question, type Rng } from './quiz'
import { EXTRA_SECONDS, PARTS, THINK_SECONDS, type Part, type ReviewPlan } from './review'

export interface Beat {
  text: string
  face: Expression
  effect?: Effect
  /** English read after the line without showing text (listening questions). */
  listen?: { text: string; slow?: boolean }
}

export type Segment = [lang: 'vi' | 'en', text: string]
export const segments = (text: string): Segment[] =>
  text.split(/\[\[(.*?)\]\]/).map((part, i): Segment => [i % 2 ? 'en' : 'vi', part.trim()]).filter(([, t]) => /[\p{L}\p{N}]/u.test(t))
export const plain = (text: string) => text.replace(/\[\[(.*?)\]\]/g, '“$1”')

const VIETNAMESE = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i
const quote = (text: string) => (VIETNAMESE.test(text) ? `“${text}”` : `[[${text}]]`)
const one = <T>(list: readonly T[], rng: Rng) => list[Math.floor(rng() * list.length)]!

/** "A, B and C"; if too long the tail is merged. */
export function listing(names: string[], limit = 4) {
  const shown = names.length > limit ? [...names.slice(0, limit), `${names.length - limit} phần khác`] : names
  return shown.length > 1 ? `${shown.slice(0, -1).join(', ')} và ${shown.at(-1)}` : (shown[0] ?? '')
}

const TIER_WORDS = ['Nhẹ nhàng thôi, mình làm quen nha.', 'Dễ thở, nhưng đừng chủ quan nha.', 'Bắt đầu phải động não rồi đó.', 'Bạn tiến bộ nên cô ra đề khó hơn.', 'Đề dành cho cao thủ. Cô chờ xem đó!']

export function briefing(plan: ReviewPlan, streak: number): Beat[] {
  const { tier, learned, focus, parts, questions, minutes } = plan
  const chosen = learned.length > focus.length
  return [
    { face: 'happy', effect: 'hop', text: `Chào bạn, cô Globe đây! ${streak > 1 ? `Chuỗi ${streak} ngày rồi, giỏi quá. ` : ''}Giờ cô kiểm tra bài cũ của bạn bằng vài câu hỏi nhanh nha.` },
    { face: 'normal', text: chosen ? `Bạn đã học ${listing(learned)}. Hôm nay cô chọn ${listing(focus)} để kiểm tra.` : `Hôm nay cô kiểm tra hết những gì bạn đã học: ${listing(focus)}.` },
    { face: 'wink', text: `Đề có ${questions.length} câu, gồm ${listing(parts.map(([p, n]) => `${n} câu ${PARTS[p]}`))}. Cô chia thành ${plan.rounds.length} vòng ngắn, mỗi vòng một kiểu, khoảng ${minutes} phút.` },
    { face: 'surprised', effect: 'jump', text: `Độ khó hôm nay là cấp ${tier.level} trên 5, ${tier.name}. ${TIER_WORDS[tier.level - 1]}` },
    { face: 'normal', text: `Mỗi câu bạn có ${THINK_SECONDS} giây suy nghĩ. Hết giờ cô gợi ý, rồi cho thêm ${EXTRA_SECONDS} giây.${parts.some(([p]) => p === 'speak') ? ' Có phần nói, nên chuẩn bị micro nha.' : ''}` },
    { face: 'love', text: 'Đúng thì cô khen tới tấp, sai thì cô cà khịa nhẹ rồi thương tiếp. Hết mỗi vòng mình nghỉ vài giây. Sẵn sàng thì bấm nút!' }
  ]
}

export const COUNTDOWN: Beat[] = [
  { text: 'Ba', face: 'normal' }, { text: 'Hai', face: 'wink' }, { text: 'Một', face: 'surprised' }, { text: 'Bắt đầu!', face: 'happy', effect: 'jump' }
]

const PART_INTRO: Record<Part, Beat> = {
  choice: { face: 'happy', effect: 'hop', text: 'Vòng trắc nghiệm và ghép cặp nè, nhẹ nhàng thôi.' },
  listen: { face: 'surprised', effect: 'jump', text: 'Tới phần nghe nè, vểnh tai lên nha!' },
  write: { face: 'wink', text: 'Giờ tới phần viết và trò chơi chữ: điền chữ còn thiếu, xếp chữ cái. Nhớ để ý chính tả.' },
  speak: { face: 'happy', effect: 'hop', text: 'Phần cô thích nhất: phần nói. Đừng ngại, nói to lên nha.' }
}

/** Seconds of rest between two review rounds. */
export const REST_SECONDS = 12

const RESTS: Beat[] = [
  { face: 'love', effect: 'jump', text: 'Vươn vai một cái nào.' },
  { face: 'wink', effect: 'hop', text: 'Uống ngụm nước đi bạn.' },
  { face: 'happy', effect: 'hop', text: 'Nhìn xa vài giây cho mắt nghỉ nha.' },
  { face: 'sleepy', text: 'Cô cũng thở một cái đây.' }
]

/** Globe's line at the break between two rounds; `next` is the question type of the coming round, empty means a re-ask round. */
export function rest(correct: number, total: number, round: number, next: Part | null): Beat {
  const share = total ? correct / total : 1
  const praise = share >= 0.8 ? 'Vòng này cháy quá trời!' : share >= 0.5 ? 'Vòng này tạm được, cô chấm bảy điểm duyên dáng.' : 'Vòng này te tua ghê, nhưng cô chưa bỏ cuộc đâu.'
  const base = RESTS[round % RESTS.length]!
  return { ...base, text: `${praise} Đúng ${correct} trên ${total}. ${base.text} ${next ? `Sắp tới là vòng ${PARTS[next]}.` : 'Sắp tới cô hỏi lại mấy câu chưa đúng.'}` }
}

const CUES: Record<Part, string[]> = {
  choice: ['Đọc kỹ đề rồi chọn nha.', 'Câu này cô tin bạn làm được.', 'Suy nghĩ chút rồi chọn nè.', 'Coi chừng bẫy nha.'],
  listen: ['Nghe kỹ nha.', 'Cô đọc đây.', 'Tập trung nghe nè.', 'Nghe xong rồi trả lời nha.'],
  write: ['Câu này bạn tự viết.', 'Từ từ gõ, không vội.', 'Nhớ lại bài rồi viết nha.'],
  speak: ['Bấm micro rồi nói cho cô nghe.', 'Tới lượt bạn nói.', 'Hít một hơi rồi nói nha.']
}

/** Lead-in to question `index`; a listening question always reads the prompt after the lead-in. */
export function cue(question: Question, part: Part, index: number, total: number, newPart: boolean, rng: Rng = Math.random): Beat {
  const base: Beat = newPart ? PART_INTRO[part] : { face: 'normal', text: one(CUES[part], rng) }
  const note = total > 5 && index === total - 1 ? 'Câu cuối rồi, cố lên! ' : total > 7 && index === Math.floor(total / 2) ? 'Được nửa đường rồi, giỏi lắm! ' : ''
  return { ...base, text: note + base.text, listen: question.say ? { text: question.say } : undefined }
}

const words = (text: string) => text.replace(/[.?!]+$/, '').split(/\s+/)

function clue(question: Question): string {
  if (question.kind === 'match') return 'Ghép cặp bạn chắc nhất trước, mấy cặp còn lại sẽ dễ hơn.'
  if (question.kind === 'type') {
    const answer = question.accept[0]!
    const parts = words(answer)
    if (/^[\d.,]+$/.test(answer)) return `Đáp án là số có ${answer.replace(/\D/g, '').length} chữ số.`
    if (parts.length > 1) return `Đáp án có ${parts.length} từ, từ đầu là ${quote(parts[0]!)}.`
    return answer.length <= 2 ? `Đáp án rất ngắn, chỉ ${answer.length} chữ cái.` : `Đáp án bắt đầu bằng chữ ${answer[0]!.toUpperCase()}, dài ${answer.length} ký tự.`
  }
  if (question.kind === 'order' || question.kind === 'speak') {
    const all = words(question.kind === 'order' ? question.answer : question.target)
    return `Câu bắt đầu bằng ${quote(all.slice(0, all.length > 3 ? 2 : 1).join(' '))}.`
  }
  return ''
}

/** Thinking time is up: the AI's hint if there is one, otherwise a hint by question type. A multiple-choice question drops one wrong answer. */
export function hint(question: Question, rng: Rng = Math.random): { beat: Beat; removed?: string } {
  const removed = question.kind === 'choice' && question.options.length > 2 ? shuffle(question.options.filter((o) => o !== question.answer), rng)[0] : undefined
  const body = [question.hint || clue(question), removed ? 'Cô bỏ giúp một đáp án sai.' : '', question.say ? 'Nghe chậm lại nè.' : ''].filter(Boolean).join(' ')
  return {
    removed,
    beat: { face: 'wink', effect: 'hop', text: `Hết ${THINK_SECONDS} giây rồi, cô gợi ý nha. ${body} Thêm ${EXTRA_SECONDS} giây.`, listen: question.say ? { text: question.say, slow: true } : undefined }
  }
}

export interface Verdict { ok: boolean; skipped?: boolean; timedOut?: boolean; hinted?: boolean; combo: number; answer: string }

const PRAISE = ['Đỉnh nóc kịch trần luôn!', 'Ghê chưa, ghê chưa!', 'Chuẩn không cần chỉnh!', 'Xịn sò con bò!', 'Giỏi dữ thần ơi!', 'Ngon lành cành đào!', 'Đúng rồi cưng ơi!']
const CHEER = ['Đà này đề thi phải khóc.', 'Cứ vậy mà tới nha.', 'Cô vỗ tay muốn đỏ cả tay.', 'Não hôm nay sạc đầy pin ha.', 'Cô nở mày nở mặt luôn.']
const ROAST = [
  'Trời đất ơi, sai ngon ơ luôn á!', 'Ủa alo, não đi ăn trưa chưa về hả?', 'Cái đồ hậu đậu này, mắt để đâu vậy trời!', 'Sai bét nhè, cô muốn xỉu ngang.',
  'Câu này nó nhìn bạn cười hí hí kìa.', 'Ơ kìa, bạn bấm bằng khuỷu tay đó hả?', 'Từ vựng đang khóc thét trong góc kìa.', 'Hú hồn, cô tưởng bạn giỡn chớ!'
]
const COMFORT = [
  'Mà thôi, cô vẫn thương. Nhớ kỹ rồi phục thù nha!', 'Không sao, sai hôm nay để mai khỏi sai.', 'Đọc to đáp án một lần là dính não liền.',
  'Ai giỏi cũng từng sai y chang vậy, tới luôn!', 'Hít sâu một cái, câu sau gỡ lại nha.', 'Cô tin bạn, lần sau cho nó biết tay.'
]

export function reaction({ ok, skipped, timedOut, hinted, combo, answer }: Verdict, rng: Rng = Math.random): Beat {
  if (skipped) return { face: 'wink', text: 'Né hả, né hả? Tha cho lần này đó, lần sau không trốn được đâu.' }
  if (ok && combo >= 3 && combo % 2 === 1) return { face: 'love', effect: 'jump', text: `${combo} câu đúng liên tiếp! Cháy quá cháy, ai gọi cứu hỏa giùm cô!` }
  if (ok) {
    // Mostly short praise so the lesson does not slow down, only occasionally long praise.
    const praise = hinted ? 'Đúng rồi, nhắc nhẹ cái là bung lụa liền ha!' : one(PRAISE, rng)
    return { face: hinted ? 'wink' : 'happy', effect: 'hop', text: rng() < 0.35 ? `${praise} ${one(CHEER, rng)}` : praise }
  }
  const tail = answer ? ` Đáp án là ${quote(answer)}.` : ''
  const roast = timedOut ? 'Ngủ quên hả trời, hết giờ mất tiêu rồi!' : one(ROAST, rng)
  return { face: 'angry', effect: 'shake', text: `${roast}${tail} ${one(COMFORT, rng)}` }
}

export function closing(correct: number, total: number, weakest: Part | null): Beat {
  const share = total ? correct / total : 0
  const opening = share >= 0.8 ? 'Quá dữ, cô muốn ôm bạn một cái!' : share >= 0.5 ? 'Hơn một nửa rồi, cũng ra gì và này nọ đó.' : 'Hôm nay não hơi lag ha. Không sao, có sai mới nhớ dai, cô ở đây mà.'
  return {
    face: share >= 0.8 ? 'love' : share >= 0.5 ? 'happy' : 'sad',
    effect: share >= 0.8 ? 'jump' : 'hop',
    text: `Xong buổi kiểm bài! Bạn đúng ${correct} trên ${total} câu. ${opening}${weakest ? ` Phần ${PARTS[weakest]} cần luyện thêm nha.` : ''} Mai mình gặp lại!`
  }
}

const BREAKS: Beat[] = [
  { face: 'love', effect: 'jump', text: 'Giỏi quá trời! Vươn vai một cái cho cái lưng khỏi kiện, rồi mình đổi món.' },
  { face: 'wink', effect: 'hop', text: 'Xong một chặng nhẹ re. Chớp mắt đi, đừng nhìn cô trân trân vậy.' },
  { face: 'happy', effect: 'hop', text: 'Đẹp! Đầu óc còn tỉnh không? Chặng sau đổi gió luôn.' }
]

/** Globe's line right after finishing the steps, before the end-of-session exercises. */
export const gate = (): Beat => ({
  face: 'wink', effect: 'hop',
  text: 'Học xong rồi nè! Giờ tới bài tập cuối buổi: nhớ lại những gì vừa học nha. Đúng thì cô khen tới tấp, sai thì cô cà khịa nhẹ rồi thương tiếp. Sẵn sàng chưa?'
})

const SAVED = [
  'Xong rồi! Cô tick “đã học” cho bạn rồi nha, mai cô hỏi lại cho nhớ dai.',
  'Đẹp! Nội dung này vào sổ rồi, không ai giật được đâu. Mai ôn là chắc.',
  'Hết một nội dung! Cô ghi sổ liền tay luôn, khỏi sợ quên.'
]

/** Globe's line right after finishing a piece of content (ticked), before moving to the next piece. */
export const saved = ({ next, at }: { next?: string; at: number }): Beat => ({
  face: at % 2 ? 'wink' : 'love', effect: 'hop',
  text: `${SAVED[at % SAVED.length]} ${next ? 'Bận thì dừng ở đây cũng được, còn lại để lần sau.' : ''}`.trim()
})

/** Globe's line between two stages of a study session. */
export function breather({ ticked, next, at }: { ticked: boolean; next?: string; at: number }): Beat {
  if (!ticked) return { face: 'normal', text: 'Không sao, chương này mình để dành. Qua phần khác cho đỡ ngán nha.' }
  const base = BREAKS[at % BREAKS.length]!
  return next ? base : { face: 'love', effect: 'jump', text: 'Hết các chặng rồi! Giờ trộn mọi thứ lại một lượt ngắn cho nhớ dai nha.' }
}

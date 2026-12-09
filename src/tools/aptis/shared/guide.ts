/**
 * Step-by-step lessons: each lesson is cut into small cards, each with one task and a "your task" line.
 * No graded questions while studying: the exercises are gathered at the end of the session.
 */
import type { Family, Lesson, Row, Timeline, Word } from './content'
import { topicOf } from './content/path'
import { TRIES } from './content/tries'
import { familiesOf, lessonWords, variantsOf, type Member } from './vocab'
import type { VocabWord } from './words'

interface Frame { frame: string; vi: string; options: string[]; meanings?: string[] }

export type Show =
  | { kind: 'intro'; goal: string; steps: string[] }
  | { kind: 'notes'; notes: string[] }
  | { kind: 'timeline'; items: Timeline[] }
  | { kind: 'rows'; rows: Row[]; compact: boolean }
  | { kind: 'sentences'; list: [string, string][] }
  | { kind: 'mistakes'; list: [string, string][] }
  | { kind: 'words'; list: Word[] }
  | { kind: 'tree'; list: Family[] }
  | { kind: 'members'; list: Member[][] }
  | { kind: 'frame'; frame: Frame }
  | { kind: 'dialogue'; lines: [string, string][] }
  | { kind: 'passage'; text: string }
  | { kind: 'vocab'; list: VocabWord[] }
  | { kind: 'try'; prompt: string; listen?: string; sample: string; say: string }
  | { kind: 'say'; list: [string, string?][] }
  | { kind: 'recap'; list: [string, string?][] }

export interface Spec { title: string; todo: string; show: Show }

const chunk = <T>(list: T[], size: number): T[][] => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size))

/** Splits a group into several cards; the title gets a number when there is more than one card. */
function cards<T>(list: T[], size: number, title: string, todo: string, show: (part: T[]) => Show, max = 99): Spec[] {
  const parts = chunk(list, size).slice(0, max)
  return parts.map((part, i) => ({ title: parts.length > 1 ? `${title} (${i + 1}/${parts.length})` : title, todo, show: show(part) }))
}

const bolds = (notes: string[]) => [...new Set(notes.flatMap((n) => [...n.matchAll(/\*\*(.+?)\*\*/g)].map((m) => m[1]!)))]

export function guidePlan(lesson: Lesson): Spec[] {
  const { frames, unit } = lesson
  const out: Spec[] = []
  const topic = topicOf(lesson.id)
  out.push({
    title: 'Hôm nay học gì?',
    todo: 'Đọc mục tiêu. Bài được chia thành từng bước nhỏ, đi hết các bước rồi làm bài tập ở phần cuối.',
    show: { kind: 'intro', goal: lesson.goal ?? topic?.goal ?? lesson.title, steps: [] }
  })
  if (lesson.notes?.length) {
    out.push(...cards(lesson.notes, 2, 'Cần biết', 'Đọc từng ý thật chậm. Chưa rõ thì đọc lại, chưa cần nhớ hết ngay.', (notes) => ({ kind: 'notes', notes })))
  }
  if (lesson.timeline) out.push({ title: 'Xem trục thời gian', todo: 'Nhìn trục: bên trái là quá khứ, giữa là bây giờ, bên phải là tương lai.', show: { kind: 'timeline', items: lesson.timeline } })

  if (lesson.rows) {
    const compact = lesson.rowQuiz !== 'pairs' && lesson.rows.every((r) => r.say.length < 30)
    const size = Math.max(compact ? 9 : 5, Math.ceil(lesson.rows.length / 6))
    out.push(...cards(lesson.rows, size, 'Xem và nghe', compact ? 'Bấm vào từng ô để nghe, rồi đọc to theo. Đọc hai lần là đủ.' : 'Bấm vào từng dòng để nghe, rồi đọc to theo từng dòng.', (rows) => ({ kind: 'rows', rows, compact })))
  }
  if (lesson.words) out.push(...cards(lesson.words, 5, 'Từ mới', 'Nhìn hình, bấm nghe, đọc to từng từ. Cố nhớ nghĩa trước khi nhìn chữ tiếng Việt.', (list) => ({ kind: 'words', list }), 2))
  if (lesson.families) out.push(...cards(lesson.families, 2, 'Họ từ', 'Mỗi từ gốc có vài “con”. Bấm nghe cả họ và đọc to theo.', (list) => ({ kind: 'tree', list })))
  const members = familiesOf(lesson)
  if (members.length) out.push(...cards(members, 3, 'Họ từ', 'Một từ gốc biết thêm nhiều từ. Nghe và đọc to cả họ từ.', (list) => ({ kind: 'members', list }), 1))

  if (unit) {
    out.push({ title: 'Nghe hội thoại', todo: 'Bấm “Nghe hội thoại” một lần, rồi đọc lời thoại bên dưới để hiểu.', show: { kind: 'dialogue', lines: unit.dialogue } })
    out.push(...cards(unit.phrases, 4, 'Câu cần thuộc', 'Đây là những câu nên thuộc. Nghe, đọc to theo và nhớ lúc nào dùng.', (list) => ({ kind: 'sentences', list }), 2))
    out.push(...cards(unit.model, 4, 'Bài nói mẫu', 'Nghe cách người ta nói, rồi đọc theo từng câu.', (list) => ({ kind: 'sentences', list }), 1))
    out.push(...unit.patterns.slice(0, 2).map((p): Spec => ({ title: 'Đổi từ trong câu', todo: 'Chọn một từ để thay vào chỗ trống, nghe câu mới và đọc to theo.', show: { kind: 'frame', frame: p } })))
    out.push(...cards(lessonWords(lesson).slice(0, 3), 3, 'Từ đáng nhớ', 'Nghe, đọc to theo, xem nghĩa và ví dụ.', (list) => ({ kind: 'vocab', list })))
  }

  const examples = lesson.examples ?? []
  if (examples.length) out.push(...cards(examples, 3, 'Ví dụ', 'Bấm loa nghe từng câu, đọc to theo, nhìn nghĩa tiếng Việt để hiểu.', (list) => ({ kind: 'sentences', list }), 2))
  if (lesson.mistakes) out.push(...cards(lesson.mistakes, 3, 'Tránh lỗi này', 'Câu gạch đỏ là sai, câu màu xanh là đúng. Đọc to câu đúng.', (list) => ({ kind: 'mistakes', list }), 2))

  const sentences: [string, string][] = []
  if (frames) {
    out.push(...frames.slice(0, 2).map((f): Spec => ({
      title: 'Mẫu câu', todo: 'Chọn một từ ở dưới để thay vào chỗ trống, nghe câu mới và đọc to theo. Đổi từ là đổi nghĩa.',
      show: { kind: 'frame', frame: { frame: f.en, vi: f.vi, options: f.slots.map((s) => s[0]), meanings: f.slots.map((s) => s[1]) } }
    })))
    sentences.push(...frames.map((f) => { const v = variantsOf(f)[0]!; return [v.en, v.vi] as [string, string] }))
  }
  if (lesson.reading) out.push({ title: 'Đoạn ngắn', todo: 'Bấm nghe đoạn văn ngắn, rồi tự đọc to một lần.', show: { kind: 'passage', text: lesson.reading.text } })

  const talk = lesson.talk ?? unit?.talk ?? []
  const own = TRIES[lesson.id] ?? []
  const tries: Spec[] = [
    ...own.map(([prompt, sample, say]): Show => ({ kind: 'try', prompt, sample, say: say ?? sample })),
    ...(own.length ? [] : talk.slice(0, 1).map(([q, sample]): Show => ({ kind: 'try', prompt: q, listen: q, sample, say: sample })))
  ].map((show, i, all) => ({
    title: all.length > 1 ? `Thử ngay (${i + 1}/${all.length})` : 'Thử ngay',
    todo: show.kind === 'try' && show.listen ? 'Nghe câu hỏi, tự trả lời thành tiếng bằng ý của bạn, rồi bấm “Xem câu mẫu” để so.' : 'Tự nói to câu trả lời của bạn trước, rồi mới bấm “Xem câu mẫu” để so.',
    show
  }))
  const readAloud = (examples.length ? examples.slice(0, 2) : unit ? unit.phrases.slice(0, 2) : sentences.slice(0, 2))
  if (readAloud.length && !own.length) out.push({ title: 'Nói theo', todo: 'Bấm “Nói theo” rồi đọc to câu trên màn hình. Từ nào hiện màu đỏ là chưa rõ, nói lại.', show: { kind: 'say', list: readAloud } })
  out.push(...tries)

  const recap: [string, string?][] = lesson.rows ? lesson.rows.slice(0, 6).map((r) => [r.label, r.note || undefined] as [string, string?])
    : lesson.words ? lesson.words.slice(0, 6).map((w) => [w.en, w.vi] as [string, string?])
      : (examples.length ? examples : unit ? unit.phrases : sentences).slice(0, 5)
  const keys = recap.length ? recap : bolds(lesson.notes ?? []).slice(0, 6).map((b): [string, string?] => [b])
  if (keys.length) out.push({ title: 'Ghi nhớ lại', todo: 'Đọc lại một lượt những ý chính. Lát nữa mình làm bài tập ở phần cuối, nên cố nhớ nhé.', show: { kind: 'recap', list: keys } })
  // Names of the steps (cards of the same type merged) so the learner sees the lesson's path in advance.
  const first = out[0]!.show
  if (first.kind === 'intro') first.steps = [...new Set(out.slice(1).map((s) => s.title.replace(/ \(\d+\/\d+\)$/, '')))]
  return out
}

/** Minutes to go through all the study steps of a lesson (about half a minute per card). */
export const guideMinutes = (lesson: Lesson) => Math.max(2, Math.round(guidePlan(lesson).length * 0.45))

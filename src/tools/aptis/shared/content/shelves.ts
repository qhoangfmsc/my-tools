/** How the library is arranged for self-choosers: six shelves, each lesson on exactly one shelf. */
import { CORE, COURSE, lessonById, UNITS } from './index'
import { STAGES, type Lesson } from './types'

interface Group { title: string; lessons: Lesson[] }
export interface Shelf { id: string; emoji: string; title: string; hint: string; groups: Group[] }

/** The most basic part, in the recommended study order. */
const BASIC: [title: string, ids: [id: string, emoji: string][]][] = [
  ['Chữ và phát âm', [['alphabet', '🔤'], ['c-spell-name', '📝'], ['c-spell-words', '🔡'], ['ipa', '🗣️'], ['sounds', '👂']]],
  ['Số và thời gian', [['numbers', '🔢'], ['c-age', '🎂'], ['ordinals', '🥇'], ['calendar', '📅'], ['c-date-today', '📆'], ['c-date-any', '🎉'], ['time', '🕖'], ['c-time-routine', '⏰'], ['num-life', '📞'], ['num-parts', '➗']]],
  ['Từ đầu tiên', [['pronouns', '👤'], ['v-family', '👨‍👩‍👧'], ['v-things', '🎒'], ['colors', '🎨'], ['preps', '📦'], ['countries', '🌏'], ['weather', '⛅'], ['verbs', '🏃'], ['opposites', '↔️']]],
  ['Câu đầu tiên', [['t-greet', '👋'], ['t-class', '🙋'], ['c-address', '📮'], ['c-contact', '📇']]],
  ['Part 1 cơ bản', [['c-p1-listen', '🎧'], ['c-p1-read', '💌']]]
]
const EMOJI = new Map(BASIC.flatMap(([, ids]) => ids))
const BASIC_GROUPS: Group[] = BASIC.map(([title, ids]) => ({ title, lessons: ids.map(([id]) => lessonById.get(id)!) }))

const rest = CORE.filter((l) => !EMOJI.has(l.id))
const of = (...cats: string[]) => rest.filter((l) => cats.includes(l.cat))

export const SHELVES: Shelf[] = [
  { id: 'basic', emoji: '🔤', title: 'Cơ bản nhất', hint: 'Chữ cái, đọc số, giờ, ngày, màu…', groups: BASIC_GROUPS },
  {
    id: 'talk', emoji: '💬', title: 'Giao tiếp', hint: 'Giới thiệu bản thân, nơi ở, chỗ làm…',
    groups: [
      { title: 'Tình huống thực tế', lessons: UNITS },
      { title: 'Mô tả và kể', lessons: of('talk').filter((l) => l.frames) },
      { title: 'Mẫu câu theo chủ đề', lessons: of('talk').filter((l) => !l.frames) }
    ]
  },
  {
    id: 'grammar', emoji: '🧩', title: 'Ngữ pháp', hint: 'Các thì và cấu trúc câu, từ A1 đến B2',
    groups: STAGES.map((s) => ({ title: s.label, lessons: of('grammar').filter((l) => l.stage === s.id) })).filter((g) => g.lessons.length)
  },
  {
    id: 'words', emoji: '📚', title: 'Từ vựng', hint: '3000 từ, chủ đề, họ từ',
    groups: [{ title: 'Theo chủ đề', lessons: of('vocab') }, { title: 'Họ từ', lessons: of('family') }]
  },
  {
    id: 'voa', emoji: '🎬', title: 'Giáo trình VOA', hint: '52 bài có video và lời thoại',
    groups: [{ title: 'Bài 1–26', lessons: COURSE.slice(0, 26) }, { title: 'Bài 27–52', lessons: COURSE.slice(26) }]
  },
  {
    id: 'aptis', emoji: '🎯', title: 'Viết & mẹo thi', hint: 'Cách làm từng phần Aptis',
    groups: [{ title: 'Viết và lập luận', lessons: of('writing') }, { title: 'Mẹo làm bài thi', lessons: of('exam') }]
  }
]

export const lessonEmoji = (lesson: Lesson) =>
  EMOJI.get(lesson.id) ?? lesson.unit?.emoji ?? lesson.families?.[0]?.emoji ?? lesson.words?.[0]?.emoji ??
  ({ grammar: '🧩', talk: '💬', writing: '✍️', exam: '🎯', family: '🌳', course: '🎬' } as Record<string, string>)[lesson.cat] ?? '📘'

/** Study path: level → topic → chapter, from basic upward. Each chapter is one lesson, with its own learned flag. */
import { lessonById } from './index'
import type { Lesson, Stage } from './types'

export interface PathTopic { id: string; level: Stage; emoji: string; title: string; goal: string; chapters: Lesson[] }

type Spec = [id: string, emoji: string, title: string, goal: string, chapters: string]

const LEVELS: [Stage, Spec[]][] = [
  ['start', [
    ['letters', '🔤', 'Chữ cái & đánh vần', 'Đọc, nghe và đánh vần được tên, từ thông dụng.', 'alphabet c-spell-name sounds c-spell-words'],
    ['numbers', '🔢', 'Số đếm & tuổi', 'Đếm số, nói tuổi, số lượng và thứ tự.', 'numbers c-age ordinals'],
    ['dates', '📅', 'Thứ, ngày, tháng', 'Viết được ngày hôm nay và một ngày bất kỳ.', 'calendar c-date-today c-date-any'],
    ['greet', '👋', 'Chào hỏi & làm quen', 'Chào, cảm ơn, xin giúp khi chưa hiểu.', 't-greet u-hello t-class'],
    ['first', '🧱', 'Từ thông dụng đầu tiên', 'Vốn từ gốc: người, đồ vật, màu, động từ, tính từ.', 'pronouns v-family v-things colors verbs opposites'],
    ['time', '🕖', 'Giờ, năm & số trong đời sống', 'Đọc giờ, giá, năm, số điện thoại, số lẻ.', 'time c-time-routine num-life num-parts'],
    ['address', '📮', 'Địa chỉ & liên lạc', 'Đọc địa chỉ, cho số điện thoại, nói quốc tịch.', 'c-address c-contact countries ipa'],
    ['me', '🙋', 'Bản thân & gia đình', 'Tự giới thiệu trọn vẹn và kể về gia đình.', 'be u-intro u-family c-intro-full']
  ]],
  ['a1', [
    ['sentences', '🧩', 'Tập ghép câu', 'Tự ghép câu đúng trật tự và nối ý.', 'c-build-1 c-build-2 c-build-3 present-simple questions'],
    ['day', '⏰', 'Một ngày & sở thích', 'Kể việc hằng ngày, việc đang làm, điều mình thích.', 'v-daily u-day u-hobby can present-continuous'],
    ['home', '🏠', 'Nhà cửa & nơi ở', 'Tả nhà, đồ đạc, vị trí.', 'v-house preps thereis articles u-home'],
    ['school', '🏫', 'Trường học & lớp học', 'Giới thiệu trường, một tiết học, bạn bè.', 'c-school c-class c-classmates'],
    ['road', '🗺️', 'Hỏi đường & chỉ đường', 'Hỏi, chỉ và dẫn người khác đi.', 'v-places u-area t-direction c-guide u-commute'],
    ['food', '🍜', 'Ăn uống & mua sắm', 'Gọi món, hỏi giá, mua hàng.', 'v-food t-restaurant u-food countable t-shop u-shop']
  ]],
  ['a2', [
    ['people', '🧑', 'Mô tả người', 'Tả ngoại hình, tính cách, quần áo.', 'c-appearance c-personality c-clothes f-1'],
    ['scene', '🏞️', 'Mô tả cảnh vật & tranh', 'Tả thời tiết, cảnh vật và một bức tranh.', 'weather c-scenery c-picture comparative'],
    ['part1', '🎧', 'Nghe – Đọc – Nói part 1', 'Làm được phần đầu của bài thi.', 'c-p1-listen c-p1-read c-p1-speak w-forms'],
    ['past', '📸', 'Kể chuyện đã qua', 'Dùng thì quá khứ để kể chuyện.', 'past-simple irregular u-past past-continuous'],
    ['plans', '🚀', 'Kế hoạch & lời mời', 'Nói dự định, mời và hẹn.', 'future u-plan t-suggest u-invite'],
    ['health', '🩺', 'Du lịch & sức khỏe', 'Đi lại, đi khám, đưa lời khuyên.', 'v-travel v-health u-health modals'],
    ['work', '💼', 'Công việc & điện thoại', 'Nói về chỗ làm, gọi điện, viết email.', 'u-work u-office t-phone'],
    ['guess', '🌱', 'Đoán từ & mở rộng', 'Đoán nghĩa nhờ tiền tố, hậu tố; nói trải nghiệm.', 'affixes v-hobby verb-patterns perfect-intro']
  ]],
  ['b1', [
    ['structure', '🧠', 'Cấu trúc câu B1', 'Câu phức, hoàn thành, điều kiện, bị động.', 'sentences perfect past-perfect conditional-12 passive relative reported deduction'],
    ['themes', '📚', 'Từ vựng theo chủ đề B1', 'Cảm xúc, công việc, học tập, công nghệ.', 'phrasal v-feelings v-work v-study v-tech'],
    ['families', '🌳', 'Họ từ B1', 'Một gốc biết nhiều từ.', 'f-2 f-3 f-4'],
    ['opinion', '💬', 'Ý kiến & lập luận', 'Nêu ý kiến, so sánh tranh, nối ý.', 't-opinion t-describe linking'],
    ['aptis', '🎯', 'Chiến thuật thi Aptis', 'Biết đề và cách làm từng phần.', 's-overview s-core s-reading s-listening s-speaking w-chat w-email']
  ]],
  ['b2', [
    ['advanced', '🏔️', 'Ngữ pháp B2', 'Cấu trúc nâng cao và tổng ôn.', 'conditional-3 advanced-passive future-advanced emphasis tense-review'],
    ['academic', '🎓', 'Từ học thuật', 'Từ vựng và họ từ cho bài viết, bài nói dài.', 'v-environment v-academic f-5 f-6'],
    ['writing', '✍️', 'Viết & nói nâng cao', 'Diễn đạt lại và lập luận.', 'w-paraphrase w-argue']
  ]]
]

export const TOPICS: PathTopic[] = LEVELS.flatMap(([level, specs]) => specs.map(([id, emoji, title, goal, chapters]) =>
  ({ id, level, emoji, title, goal, chapters: chapters.split(' ').map((c) => lessonById.get(c)!) })))

/** Every chapter in the recommended study order. */
export const PATH: Lesson[] = TOPICS.flatMap((t) => t.chapters)

const TOPIC_OF = new Map(TOPICS.flatMap((t) => t.chapters.map((c) => [c.id, t] as const)))
export const topicOf = (lessonId: string) => TOPIC_OF.get(lessonId)

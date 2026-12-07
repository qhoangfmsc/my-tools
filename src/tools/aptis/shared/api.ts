import type { ListeningSet, ReadingSet, SpeakingSet, WritingSet } from './content'
import type { Action, Progress } from './progress'

export interface GradeInput {
  mode: 'writing' | 'speaking'
  task: string
  target: string
  /** Bài viết, hoặc lời máy chép lại từ bài nói. */
  text: string
  /** Thời gian nói, để nhận xét độ trôi chảy. */
  seconds?: number
}

export interface Grade {
  level: string
  summary: string
  /** Điểm luyện tập 0–5 theo từng tiêu chí. */
  scores: { name: string; score: number }[]
  fixes: { from: string; to: string; why: string }[]
  improved: string
}

/** Kiến thức đã học gửi cho AI soạn đề ôn; `card` để câu sai quay lại lịch ôn. */
export interface Material { card: string; en: string; vi: string }

export interface ReviewInput {
  material: Material[]
  /** Số câu cần soạn. */
  count: number
  /** Mô tả độ khó theo tiến độ. */
  level: string
}

export interface PracticeInput extends ReviewInput {
  /** Chương vừa học xong. */
  chapter: string
  title: string
  /** Những điều đã học trước đó, AI được phép trộn vào câu mới. */
  known: string[]
}

export type ReviewItem = { card: string; why: string; hint?: string } & (
  | { type: 'choice'; prompt: string; options: [right: string, wrong1: string, wrong2: string] }
  | { type: 'listen'; say: string; prompt: string; options: [right: string, wrong1: string, wrong2: string] }
  | { type: 'type'; prompt: string; accept: string[] }
  | { type: 'order'; prompt: string; sentence: string }
  | { type: 'speak'; prompt: string; target: string }
)

export interface Turn { who: 'globe' | 'me'; text: string }

export interface ChatInput {
  conversation: string
  topic: string
  /** Câu mẫu của chủ đề, để Globe hỏi đúng tầm. */
  hints: string[]
  turns: Turn[]
}

export interface ChatReply {
  reply: string
  vi: string
  correction: { better: string; why: string } | null
  mood: 'normal' | 'happy' | 'surprised' | 'wink' | 'love'
}

export type Skill4 = 'reading' | 'listening' | 'writing' | 'speaking'
export interface PaperSets { reading: ReadingSet[]; listening: ListeningSet[]; writing: WritingSet[]; speaking: SpeakingSet[] }

export interface AptisApi {
  progress: {
    get(): Promise<Progress>
    act(action: Action): Promise<Progress>
  }
  ai: {
    grade(input: GradeInput): Promise<Grade>
    /** Đề ôn hôm nay; đã soạn rồi thì trả bản đã lưu. */
    review(input: ReviewInput): Promise<ReviewItem[]>
    /** Câu mới tương tự chương vừa học. */
    practice(input: PracticeInput): Promise<ReviewItem[]>
    chat(input: ChatInput): Promise<ChatReply>
    /** Soạn thêm một đề luyện. */
    paper(skill: Skill4): Promise<PaperSets>
    papers(): Promise<PaperSets>
  }
  speech: {
    /** Xin quyền micro của macOS. */
    allow(): Promise<boolean>
    /** PCM 16 kHz một kênh → lời tiếng Anh, chạy Whisper trên máy. */
    transcribe(samples: Float32Array): Promise<string>
  }
}

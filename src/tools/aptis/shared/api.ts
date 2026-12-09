import type { ListeningSet, ReadingSet, SpeakingSet, WritingSet } from './content'
import type { Action, Progress } from './progress'

interface GradeInput {
  mode: 'writing' | 'speaking'
  task: string
  target: string
  /** An essay, or the machine's transcript of a spoken answer. */
  text: string
  /** Speaking time, used to judge fluency. */
  seconds?: number
}

export interface Grade {
  level: string
  summary: string
  /** Practice score 0–5 per criterion. */
  scores: { name: string; score: number }[]
  fixes: { from: string; to: string; why: string }[]
  improved: string
}

/** What has been learned, sent to the AI to write a review set; `card` lets wrong answers return to the review schedule. */
export interface Material { card: string; en: string; vi: string }

export interface ReviewInput {
  material: Material[]
  /** Number of questions to write. */
  count: number
  /** Difficulty description based on progress. */
  level: string
}

interface PracticeInput extends ReviewInput {
  /** The chapter just finished. */
  chapter: string
  title: string
  /** Things learned earlier that the AI may mix into the new questions. */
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

interface ChatInput {
  conversation: string
  topic: string
  /** The topic's model sentences, so Globe asks at the right level. */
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
    /** Today's review set; if already generated, returns the saved one. */
    review(input: ReviewInput): Promise<ReviewItem[]>
    /** New questions similar to the chapter just studied. */
    practice(input: PracticeInput): Promise<ReviewItem[]>
    chat(input: ChatInput): Promise<ChatReply>
    /** Generates one more practice set. */
    paper(skill: Skill4): Promise<PaperSets>
    papers(): Promise<PaperSets>
  }
  speech: {
    /** 16 kHz single-channel PCM → English text, running Whisper on the machine. */
    transcribe(samples: Float32Array): Promise<string>
  }
}

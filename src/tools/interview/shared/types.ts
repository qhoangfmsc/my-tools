export type Language = 'vi' | 'en'

export const LEVELS = [
  { id: 'junior', label: 'Junior' },
  { id: 'middle', label: 'Middle' },
  { id: 'senior', label: 'Senior' }
] as const
export type Level = (typeof LEVELS)[number]['id']

export const GROUPS = [
  { id: 'tech', label: 'Tech stack' },
  { id: 'basic', label: 'Nền tảng' },
  { id: 'project', label: 'Dự án & kinh nghiệm' },
  { id: 'soft', label: 'Hành vi & HR' }
] as const
export type Group = (typeof GROUPS)[number]['id']

export const KINDS = { theory: 'Lý thuyết', situation: 'Tình huống' } as const
export type Kind = keyof typeof KINDS | ''

export interface Cv {
  id: string
  name: string
  /** Chosen to be included in the next analysis. */
  selected: boolean
}

export interface Analysis {
  /** Things to watch out for and the focus, drawn from the JD, CV and previous notes. */
  focus: { title: string; detail: string }[]
  jdSummary: string[]
  hr: { score: number; verdict: string; comment: string; redFlags: string[] }
  cvs: { name: string; score: number; strengths: string[]; weaknesses: string[]; fixes: string[] }[]
  bestCv: string
  requirements: { title: string; score: number; matched: string[]; gaps: string[]; advice: string[] }[]
  talk: { situation: string; say: string }[]
  topics: { name: string; group: Group }[]
}

export interface Job {
  id: string
  title: string
  jdText: string
  sourceUrl: string
  cvNames: string[]
  analysis: Analysis
  createdAt: string
}

export interface Topic {
  id: string
  name: string
  group: Group
}

export interface Question {
  id: string
  topicId: string
  level: Level
  kind: Kind
  question: string
  answer: string
  /** A tactful, truthful way of answering this question. */
  say: string
  starred: boolean
  manual: boolean
  fromNote: boolean
}

export interface Note {
  id: string
  content: string
  createdAt: string
}

export interface InterviewSettings {
  model: string
  /** Language of the question and answer; the analysis is always in Vietnamese. */
  language: Language
}

export const DEFAULT_SETTINGS: InterviewSettings = { model: 'sonnet', language: 'vi' }

export const LIMITS = { text: 60000, cvText: 20000, question: 2000, cvs: 12 } as const
export const BATCH = 8

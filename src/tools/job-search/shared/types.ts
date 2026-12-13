import type { LocationId, SiteId, SourceId, Stage } from './posts'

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

/** One analysis of a JD against the CVs. */
export interface Report {
  id: string
  /** The job post it belongs to, empty when the JD was pasted by hand. */
  postId: string
  title: string
  jdText: string
  sourceUrl: string
  cvNames: string[]
  analysis: Analysis
  createdAt: string
}

export interface Post {
  id: string
  source: string
  url: string
  title: string
  company: string
  location: string
  salary: string
  jd: string
  postedAt: string
  keyword: string
  stage: Stage
  seen: boolean
  starred: boolean
  appliedAt: string
  foundAt: string
}

export interface SearchSettings {
  /** Positions wanted, searched for and matched against titles. */
  keywords: string[]
  /** Skills the user works with, searched for and matched against titles and descriptions. */
  skills: string[]
  /** Empty means anywhere. */
  places: LocationId[]
  /** Lowest monthly salary wanted in million VND, 0 when it does not matter. */
  minSalary: number
  /** Jobs whose title holds one of these words are left out. */
  excluded: string[]
  sources: SourceId[]
  /** Search once a day while the app is running and notify about new posts. */
  daily: boolean
  /** ISO time of the last search that reached at least one site. */
  lastRunAt: string
}

export const DEFAULT_SEARCH: SearchSettings = { keywords: [], skills: [], places: [], minSalary: 0, excluded: [], sources: ['vietnamworks', 'topdev', 'remotive'], daily: true, lastRunAt: '' }

export interface SearchResult {
  added: number
  /** Labels of the sites that could not be read this time. */
  failed: string[]
}

/** The Gmail account job alerts are read from. */
export interface MailState {
  /** Empty when not connected. */
  address: string
  /** A Google client is saved, so signing in again needs no typing. */
  hasClient: boolean
  checkedAt: string
  /** The sign-in no longer works: sign in again. */
  rejected: boolean
  /** Alert emails read and jobs found in them at the last check, by site. */
  sites: Partial<Record<SiteId, { emails: number; jobs: number }>>
}

export const NO_MAIL: MailState = { address: '', hasClient: false, checkedAt: '', rejected: false, sites: {} }

/** What the browsing window reports back to the screen. */
export interface BrowseEvent {
  site: SiteId
  /** Posts added and posts that gained details since the window opened. */
  added: number
  updated: number
  loginNeeded: boolean
  /** The page did not load at all. */
  failed: boolean
  closed: boolean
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
  /** The job post the note is about, empty for a general note. */
  postId: string
  createdAt: string
}

export interface JobSettings {
  model: string
  /** Language of the question and answer; the analysis is always in Vietnamese. */
  language: Language
}

export const DEFAULT_SETTINGS: JobSettings = { model: 'sonnet', language: 'vi' }

export const LIMITS = { text: 60000, cvText: 20000, question: 2000, cvs: 12, keywords: 8, skills: 15, excluded: 15, keyword: 60, queries: 12 } as const
export const BATCH = 8

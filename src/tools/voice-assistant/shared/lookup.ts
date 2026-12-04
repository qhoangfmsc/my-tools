export const LOOKUP_MAX = { term: 200, sentence: 1000 } as const

export interface LookupResult {
  /** Mã ngôn ngữ của chữ được tra ("en", "ja"…), dùng để chọn giọng đọc. */
  language: string
  phonetic: string
  meaning: string
  inContext: string
  example: string
  exampleVi: string
}

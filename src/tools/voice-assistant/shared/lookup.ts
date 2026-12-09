export const LOOKUP_MAX = { term: 200, sentence: 1000 } as const

export interface LookupResult {
  /** Language code of the looked-up text ("en", "ja"…), used to choose a reading voice. */
  language: string
  phonetic: string
  meaning: string
  inContext: string
  example: string
  exampleVi: string
}

/** Validates the highlighted text before rhyme lookup. */
import { z } from 'zod'
import { syllablesOf } from '../shared/rhyme'
import { LIMITS } from '../shared/types'

/** Highlighted text: 1 to a few syllables, nothing else (no sentences, no song lyrics). */
export const suggestInput = z.string().trim().min(1, 'Hãy tô đen một từ').max(40)
  .refine((s) => syllablesOf(s).length <= LIMITS.rhymeSyllables, `Chỉ gợi ý vần cho tối đa ${LIMITS.rhymeSyllables} âm tiết`)

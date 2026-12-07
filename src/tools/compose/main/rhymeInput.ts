/** Kiểm tra chữ tô đen trước khi tra vần. */
import { z } from 'zod'
import { syllablesOf } from '../shared/rhyme'
import { LIMITS } from '../shared/types'

/** Chữ tô đen: từ 1 đến vài âm tiết, không có gì khác (không câu, không lời bài). */
export const suggestInput = z.string().trim().min(1, 'Hãy tô đen một từ').max(40)
  .refine((s) => syllablesOf(s).length <= LIMITS.rhymeSyllables, `Chỉ gợi ý vần cho tối đa ${LIMITS.rhymeSyllables} âm tiết`)

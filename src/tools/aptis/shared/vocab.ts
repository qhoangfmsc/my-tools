/** Vocabulary within a chapter: the word substitutions of the sentence frames, word families, and common words appearing in the lesson. */
import type { Frame, Lesson } from './content/types'
import { LEARNABLE, shortMeaning, wordByName, WORDS, type VocabWord } from './words'

export interface Variant { frame: string; en: string; vi: string; slot: string; slotVi: string; obvious: boolean }

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
const bare = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd')

export const variantsOf = (frame: Frame): Variant[] => frame.slots.map(([slot, slotVi]) => {
  const en = capital(frame.en.replace('___', slot))
  const vi = capital(frame.vi.replace('___', slotVi))
  return { frame: frame.en, en, vi, slot: frame.en.startsWith('___') ? capital(slot) : slot, slotVi, obvious: bare(vi).includes(bare(slot)) }
})

export interface Member { word: string; pos: string; vi: string }

const BY_FORM = new Map<string, VocabWord>()
for (const word of WORDS) for (const form of [word.w, ...word.f]) if (!BY_FORM.has(form)) BY_FORM.set(form, word)

/** A root's word family in the store, keeping only members with different meanings. */
export function familyByRoot(root: string): Member[] | null {
  const raw = wordByName.get(root)?.m
  if (!raw) return null
  const seen = new Set<string>()
  const members = raw.flatMap(([word, pos, vi]) => (!vi || seen.has(vi) ? [] : (seen.add(vi), [{ word, pos, vi }])))
  return members.length >= 3 && members[0]!.word === root ? members.slice(0, 5) : null
}

const tokens = (text: string) => text.toLowerCase().match(/[a-z]+(?:'[a-z]+)?/g) ?? []
const FAMILY_LIMIT = 5

const familyCache = new Map<string, Member[][]>()

/** Word families of the chapter's main words (new words, words substituted into frames). */
export function familiesOf(lesson: Lesson): Member[][] {
  if (lesson.families || ['exam', 'grammar', 'course', 'unit'].includes(lesson.cat)) return []
  let found = familyCache.get(lesson.id)
  if (!found) {
    const text = [...(lesson.words?.map((w) => w.en) ?? []), ...(lesson.frames?.flatMap((f) => f.slots.map((s) => s[0])) ?? [])]
    const roots = new Set<string>()
    for (const token of text.flatMap(tokens)) {
      const word = BY_FORM.get(token)
      if (word && !word.s && familyByRoot(word.w)) roots.add(word.w)
    }
    found = [...roots].slice(0, FAMILY_LIMIT).map((r) => familyByRoot(r)!)
    familyCache.set(lesson.id, found)
  }
  return found
}

const RANK = new Map(LEARNABLE.map((w, i) => [w.w, i]))
const LESSON_WORDS = 10

/** A lesson with only dialogue and example sentences (situations, VOA, grammar): draw out the worthwhile words in it to practise. */
export function lessonWords(lesson: Lesson): VocabWord[] {
  if (lesson.words || lesson.rows || lesson.families || ['exam', 'writing'].includes(lesson.cat)) return []
  const text = [
    ...(lesson.unit ? [...lesson.unit.phrases, ...lesson.unit.model].map((p) => p[0]) : []),
    ...(lesson.voa?.lines.filter(([who]) => who).map((l) => l[1]) ?? []),
    ...(lesson.examples?.map((e) => e[0]) ?? [])
  ]
  const count = new Map<VocabWord, number>()
  for (const token of text.flatMap(tokens)) {
    const word = BY_FORM.get(token)
    const rank = word ? RANK.get(word.w) : undefined
    // Drops words too elementary (be, have, go…) already met everywhere.
    if (word && rank !== undefined && rank >= 60 && rank < 2200 && word.w.length > 2 && shortMeaning(word)) count.set(word, (count.get(word) ?? 0) + 1)
  }
  return [...count].sort((a, b) => b[1] - a[1] || RANK.get(a[0].w)! - RANK.get(b[0].w)!).slice(0, LESSON_WORDS).map(([w]) => w)
}

/** Splits the rhyme of a Vietnamese syllable by rule, no dictionary needed: rhyme = what remains after the initial consonant. */

const TONE_MARKS = /[̣̀́̃̉]/g
const ONSETS = ['ngh', 'ng', 'nh', 'ch', 'gh', 'gi', 'kh', 'ph', 'qu', 'th', 'tr', 'b', 'c', 'd', 'đ', 'g', 'h', 'k', 'l', 'm', 'n', 'p', 'q', 'r', 's', 't', 'v', 'x']
/** A valid rhyme: the vowels then (optionally) one final consonant. */
const VAN = /^[aăâeêioôơuưy]+(?:ch|ng|nh|[cmnpt])?$/

/** Strips the tone mark (acute, grave, hook, tilde, dot) but keeps the letter marks (â, ê, ô, ơ, ư, ă). */
const toneless = (text: string) => text.normalize('NFD').replace(TONE_MARKS, '').normalize('NFC')

export interface Rhyme {
  /** Rhyme that keeps the original word's tone mark ("mây" → "ây", "kín" → "ín"). */
  van: string
  /** Rhyme with the tone mark stripped, used for matching ("ây", "in"). */
  key: string
}

/** The rhyme of a syllable; null if it is not a Vietnamese syllable. */
export function rhymeOf(syllable: string): Rhyme | null {
  const word = syllable.normalize('NFC').toLowerCase()
  const plain = toneless(word)
  let onset = ONSETS.find((o) => plain.startsWith(o)) ?? ''
  // "gì", "gìn": the letter "i" is the rhyme, "g" is the initial consonant. "giá", "giếng": "gi" is the initial consonant.
  if (onset === 'gi' && !/^gi[aăâeêioôơuưy]/.test(plain)) onset = 'g'
  let rest = plain.slice(onset.length)
  let shown = word.slice(onset.length)
  // Spellings that drop vowels: "giếng" is read like "tiếng" (iêng); "qua" like "hoa" (oa), "quê" like "uê", "quý" like "huy" (uy).
  if (onset === 'gi' && /^[eê]/.test(rest)) {
    rest = `i${rest}`
    shown = `i${shown}`
  } else if (onset === 'qu') {
    const glide = /^[aăe]/.test(rest) ? 'o' : 'u'
    rest = `${glide}${rest}`
    shown = `${glide}${shown}`
  }
  return rest && VAN.test(rest) ? { van: shown, key: rest } : null
}

/** Splits text into syllables. */
export const syllablesOf = (text: string) => text.trim().split(/\s+/).filter(Boolean)

/** The rhyme of the whole phrase; null if any syllable cannot be recognised. */
export function rhymesOf(text: string): Rhyme[] | null {
  const list = syllablesOf(text).map(rhymeOf)
  return list.length && list.every(Boolean) ? (list as Rhyme[]) : null
}

/** `candidate` has the same syllable count and each syllable rhymes (ignoring tone) with the syllable in the same position of `target`. */
export function rhymesWith(candidate: string, target: Rhyme[]): boolean {
  const own = rhymesOf(candidate)
  return !!own && own.length === target.length && own.every((r, i) => r.key === target[i]!.key)
}

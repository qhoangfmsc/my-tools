/** Tách vần của âm tiết tiếng Việt bằng luật, không cần từ điển: vần = phần còn lại sau phụ âm đầu. */

const TONE_MARKS = /[̣̀́̃̉]/g
const ONSETS = ['ngh', 'ng', 'nh', 'ch', 'gh', 'gi', 'kh', 'ph', 'qu', 'th', 'tr', 'b', 'c', 'd', 'đ', 'g', 'h', 'k', 'l', 'm', 'n', 'p', 'q', 'r', 's', 't', 'v', 'x']
/** Vần hợp lệ: các nguyên âm rồi (có thể) một phụ âm cuối. */
const VAN = /^[aăâeêioôơuưy]+(?:ch|ng|nh|[cmnpt])?$/

/** Bỏ dấu thanh (sắc, huyền, hỏi, ngã, nặng) nhưng giữ dấu của chữ (â, ê, ô, ơ, ư, ă). */
export const toneless = (text: string) => text.normalize('NFD').replace(TONE_MARKS, '').normalize('NFC')

export interface Rhyme {
  /** Vần giữ nguyên dấu thanh của chữ gốc ("mây" → "ây", "kín" → "ín"). */
  van: string
  /** Vần bỏ dấu thanh, dùng để so khớp ("ây", "in"). */
  key: string
}

/** Vần của một âm tiết; không phải âm tiết tiếng Việt thì null. */
export function rhymeOf(syllable: string): Rhyme | null {
  const word = syllable.normalize('NFC').toLowerCase()
  const plain = toneless(word)
  let onset = ONSETS.find((o) => plain.startsWith(o)) ?? ''
  // "gì", "gìn": chữ "i" là vần, "g" mới là phụ âm đầu. "giá", "giếng": "gi" là phụ âm đầu.
  if (onset === 'gi' && !/^gi[aăâeêioôơuưy]/.test(plain)) onset = 'g'
  let rest = plain.slice(onset.length)
  let shown = word.slice(onset.length)
  // Chữ viết bỏ bớt nguyên âm: "giếng" đọc như "tiếng" (iêng); "qua" đọc như "hoa" (oa), "quê" như "uê", "quý" như "huy" (uy).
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

/** Tách chữ thành các âm tiết. */
export const syllablesOf = (text: string) => text.trim().split(/\s+/).filter(Boolean)

/** Vần của cả cụm; thiếu nhận diện được một âm tiết thì null. */
export function rhymesOf(text: string): Rhyme[] | null {
  const list = syllablesOf(text).map(rhymeOf)
  return list.length && list.every(Boolean) ? (list as Rhyme[]) : null
}

/** `candidate` cùng số tiếng và mỗi tiếng cùng vần (không kể dấu thanh) với tiếng cùng vị trí của `target`. */
export function rhymesWith(candidate: string, target: Rhyme[]): boolean {
  const own = rhymesOf(candidate)
  return !!own && own.length === target.length && own.every((r, i) => r.key === target[i]!.key)
}

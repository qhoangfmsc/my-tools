/** Compares what Whisper transcribed with the model sentence: which words the machine heard, which it did not. */
const NUMBERS: Record<string, string> = {
  '0': 'zero', '1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five', '6': 'six', '7': 'seven', '8': 'eight', '9': 'nine', '10': 'ten',
  '11': 'eleven', '12': 'twelve', '15': 'fifteen', '20': 'twenty', '25': 'twenty five', '30': 'thirty', '35': 'thirty five', '50': 'fifty', '52': 'fifty two'
}
const SHORT: [RegExp, string][] = [
  [/\bi'm\b/g, 'i am'], [/\b(it|that|what|there|he|she|how|where)'s\b/g, '$1 is'], [/\b(\w+)'re\b/g, '$1 are'], [/\b(\w+)'ve\b/g, '$1 have'],
  [/\b(\w+)'ll\b/g, '$1 will'], [/\bcan't\b/g, 'can not'], [/\bcannot\b/g, 'can not'], [/\bwon't\b/g, 'will not'], [/\b(\w+)n't\b/g, '$1 not'], [/\bi'd\b/g, 'i would'], [/\blet's\b/g, 'let us']
]

function tokens(text: string): string[] {
  let out = text.toLowerCase().replace(/[’‘]/g, "'")
  for (const [from, to] of SHORT) out = out.replace(from, to)
  return out.replace(/\b\d+\b/g, (n) => NUMBERS[n] ?? n).replace(/[^a-z0-9' ]+/g, ' ').split(' ').filter(Boolean)
}

/** Longest common subsequence by word: tolerates extra or missing words in the middle. */
export function compare(target: string, heard: string) {
  const shown = target.split(/\s+/).filter(Boolean)
  const want = shown.flatMap((word, at) => tokens(word).map((token) => ({ token, at })))
  const got = tokens(heard)
  const table = Array.from({ length: want.length + 1 }, () => new Array<number>(got.length + 1).fill(0))
  for (let i = want.length - 1; i >= 0; i--) {
    for (let j = got.length - 1; j >= 0; j--) {
      table[i]![j] = want[i]!.token === got[j] ? table[i + 1]![j + 1]! + 1 : Math.max(table[i + 1]![j]!, table[i]![j + 1]!)
    }
  }
  const hit = new Set<number>()
  for (let i = 0, j = 0; i < want.length && j < got.length;) {
    if (want[i]!.token === got[j]) { hit.add(i); i++; j++ }
    else if (table[i + 1]![j]! >= table[i]![j + 1]!) i++
    else j++
  }
  const words = shown.map((text, at) => ({ text, ok: want.every((w, i) => w.at !== at || hit.has(i)) }))
  return { words, score: want.length ? hit.size / want.length : 0 }
}

/** Passes when the machine heard most of the sentence. */
export const SPOKEN_PASS = 0.7

/** Tra vần trong từ điển có sẵn (chạy tức thì, không tốn lượt gọi AI). Hàm thuần: nhận chữ từ điển vào để test được. */
import { rhymesOf } from '../shared/rhyme'

export type RhymeIndex = Map<string, string[]>

/** Mỗi dòng một từ hoặc cụm, đã xếp từ thông dụng đến ít dùng. Gom theo "vần từng tiếng", ví dụ "ây|u". */
export function buildIndex(text: string): RhymeIndex {
  const index: RhymeIndex = new Map()
  for (const word of text.split('\n')) {
    const rhymes = word ? rhymesOf(word) : null
    if (!rhymes) continue
    const key = rhymes.map((r) => r.key).join('|')
    const list = index.get(key)
    if (list) list.push(word)
    else index.set(key, [word])
  }
  return index
}

/** Cụm cùng vần với chữ tô đen; ưu tiên cụm cùng dấu thanh ở mọi tiếng, rồi theo độ thông dụng. */
export function lookupRhymes(index: RhymeIndex, selection: string, limit = 24): string[] {
  const own = rhymesOf(selection)
  if (!own) return []
  const self = selection.trim().replace(/\s+/g, ' ').toLowerCase()
  const found = (index.get(own.map((r) => r.key).join('|')) ?? []).filter((w) => w !== self)
  const sameTone = (w: string) => rhymesOf(w)!.every((r, i) => r.van === own[i]!.van)
  return [...found.filter(sameTone), ...found.filter((w) => !sameTone(w))].slice(0, limit)
}

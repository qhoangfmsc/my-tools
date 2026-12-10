import type { Change } from './types'

/** A stored change keeps at most this much text per side, so a huge file write does not bloat the chat history. */
const TEXT_LIMIT = 20_000
const EDITS_LIMIT = 30
/** Above this many line pairs the diff is not worked out: everything old is shown removed, everything new added. */
const PAIRS_LIMIT = 250_000

const cap = (text: string) => (text.length > TEXT_LIMIT ? `${text.slice(0, TEXT_LIMIT)}\n…` : text)

/** Unchanged lines shown above and below an edit, as in the terminal. */
const CONTEXT = 3

/**
 * One replacement placed in the file: where `old` starts, widened to whole lines plus a few unchanged lines on each side, so
 * the diff reads like the terminal's. Without the file (or `old` not found) the bare texts are kept.
 */
function placed(file: string | null, before: string, after: string): Change['edits'][number] {
  const at = file && before ? file.indexOf(before) : -1
  if (at < 0 || !file) return { old: cap(before), new: cap(after) }
  // Back to the start of the edit's first line, then CONTEXT lines more.
  let start = file.lastIndexOf('\n', at - 1) + 1
  for (let n = 0; n < CONTEXT && start > 0; n++) start = file.lastIndexOf('\n', start - 2) + 1
  const lineEnd = (from: number) => {
    const next = file.indexOf('\n', from)
    return next < 0 ? file.length : next
  }
  // On to the end of the edit's last line, then CONTEXT lines more.
  let end = at + before.length
  end = lineEnd(before.endsWith('\n') ? end - 1 : end)
  for (let n = 0; n < CONTEXT && end < file.length; n++) end = lineEnd(end + 1)
  const head = file.slice(start, at)
  const tail = file.slice(at + before.length, end)
  const line = file.slice(0, start).split('\n').length
  return { old: cap(head + before + tail), new: cap(head + after + tail), line }
}

const str = (value: unknown) => (typeof value === 'string' ? value : '')

/**
 * What a file tool (Edit, MultiEdit, Write) is about to write, from its input and the file as it is now (null when it does not
 * exist or could not be read); undefined for other tools.
 */
export function changeOf(tool: string, input: Record<string, unknown>, file: string | null = null): Change | undefined {
  const path = str(input.file_path)
  if (!path) return undefined
  if (tool === 'Write') return { path, edits: [{ old: cap(file ?? ''), new: cap(str(input.content)), line: 1 }] }
  if (tool === 'Edit') return { path, edits: [placed(file, str(input.old_string), str(input.new_string))] }
  if (tool === 'MultiEdit' && Array.isArray(input.edits)) {
    const edits = (input.edits as Record<string, unknown>[]).slice(0, EDITS_LIMIT)
    return { path, edits: edits.map((e) => placed(file, str(e?.old_string), str(e?.new_string))) }
  }
  return undefined
}

export type DiffLine = { kind: 'same' | 'removed' | 'added'; text: string }

const linesOf = (text: string) => (text ? text.replace(/\n$/, '').split('\n') : [])

/** Line by line difference between two texts (longest common subsequence), in order. */
export function lineDiff(before: string, after: string): DiffLine[] {
  const oldLines = linesOf(before)
  const newLines = linesOf(after)
  // Lines equal at both ends are kept aside, so only the changed middle needs the costly comparison.
  let top = 0
  while (top < oldLines.length && top < newLines.length && oldLines[top] === newLines[top]) top++
  let bottom = 0
  while (bottom < oldLines.length - top && bottom < newLines.length - top && oldLines.at(-1 - bottom) === newLines.at(-1 - bottom)) bottom++
  const same = (text: string) => ({ kind: 'same' as const, text })
  const a = oldLines.slice(top, oldLines.length - bottom)
  const b = newLines.slice(top, newLines.length - bottom)
  return [...oldLines.slice(0, top).map(same), ...middle(a, b), ...oldLines.slice(oldLines.length - bottom).map(same)]
}

function middle(a: string[], b: string[]): DiffLine[] {
  if (a.length * b.length > PAIRS_LIMIT) {
    return [...a.map((text) => ({ kind: 'removed' as const, text })), ...b.map((text) => ({ kind: 'added' as const, text }))]
  }
  // common[i][j]: longest common run of a[i..] and b[j..].
  const common = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      common[i]![j] = a[i] === b[j] ? common[i + 1]![j + 1]! + 1 : Math.max(common[i + 1]![j]!, common[i]![j + 1]!)
    }
  }
  const out: DiffLine[] = []
  let i = 0
  let j = 0
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      out.push({ kind: 'same', text: a[i]! })
      i++
      j++
    } else if (i < a.length && (j >= b.length || common[i + 1]![j]! >= common[i]![j + 1]!)) {
      // Removed lines come before the added ones that replace them.
      out.push({ kind: 'removed', text: a[i++]! })
    } else {
      out.push({ kind: 'added', text: b[j++]! })
    }
  }
  return out
}

/** Counts of added and removed lines, for the tool row's "+3 −1". */
export function diffStats(change: Change): { added: number; removed: number } {
  let added = 0
  let removed = 0
  for (const edit of change.edits) {
    for (const line of lineDiff(edit.old, edit.new)) {
      if (line.kind === 'added') added++
      if (line.kind === 'removed') removed++
    }
  }
  return { added, removed }
}

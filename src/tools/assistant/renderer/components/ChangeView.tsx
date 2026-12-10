import { lineDiff, type DiffLine } from '../../shared/diff'
import type { Change } from '../../shared/types'

const LINE = {
  same: ['', ' ', 'text-neutral-500'],
  removed: ['bg-rose-50', '−', 'text-rose-700'],
  added: ['bg-leaf-soft', '+', 'text-leaf']
} as const

/** Each diff line with its number in the file: old numbers for kept and removed lines, new numbers for added ones. */
function numbered(lines: DiffLine[], start: number | undefined) {
  let before = start ?? 0
  let after = start ?? 0
  return lines.map((line) => {
    const n = line.kind === 'added' ? after++ : before++
    if (line.kind === 'same') after++
    return { ...line, n: start === undefined ? null : n }
  })
}

/** What a file tool writes, as in the terminal: line numbers, removed lines in red, added lines in green, the rest plain. */
export function ChangeView({ change }: { change: Change }) {
  return (
    <div className="scroll max-h-72 overflow-auto font-mono text-[11.5px] leading-[1.45] select-text">
      {change.edits.map((edit, i) => (
        <div key={i} className={i ? 'border-t border-dashed border-black/10' : ''}>
          {numbered(lineDiff(edit.old, edit.new), edit.line).map((line, j) => {
            const [bg, sign, tint] = LINE[line.kind]
            return (
              <div key={j} className={`flex ${bg}`}>
                {line.n !== null && <span className="w-9 shrink-0 pr-1 text-right text-neutral-400 select-none">{line.n}</span>}
                <span className={`w-4 shrink-0 text-center select-none ${tint}`}>{sign}</span>
                <span className={`min-w-0 flex-1 pr-2 whitespace-pre-wrap break-all ${line.kind === 'same' ? 'text-neutral-600' : tint}`}>{line.text || ' '}</span>
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}

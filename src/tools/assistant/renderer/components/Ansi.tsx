import { ansiRuns, hasAnsi } from '../../shared/ansi'

/** The 16 terminal colours, readable on the light output box. */
const PALETTE = [
  '#3f3f46', '#dc2626', '#2f8a4c', '#a16207', '#2563eb', '#a21caf', '#0e7490', '#71717a',
  '#52525b', '#ef4444', '#3fa35f', '#ca8a04', '#3b82f6', '#c026d3', '#0891b2', '#a1a1aa'
]

/** Command output with its terminal colours, bold and dim kept. */
export function AnsiText({ text }: { text: string }) {
  if (!hasAnsi(text)) return <>{text}</>
  return (
    <>
      {ansiRuns(text).map((run, i) => (
        <span key={i} style={{ color: run.color === undefined ? undefined : PALETTE[run.color] }}
          className={`${run.bold ? 'font-semibold' : ''} ${run.dim ? 'opacity-60' : ''}`}>{run.text}</span>
      ))}
    </>
  )
}

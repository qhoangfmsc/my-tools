/** A run of command output in one style. `color` is a palette index 0–15 (8–15 are the bright ones). */
export interface AnsiRun {
  text: string
  color?: number
  bold?: boolean
  dim?: boolean
}

const ESCAPE = /\x1b\[([\d;]*)([A-Za-z])|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)|\x1b[()][A-Za-z0-9]|\x1b[=>]/g

/** Splits terminal output into styled runs (SGR colours, bold, dim); other escape codes (cursor moves, titles) are dropped. */
export function ansiRuns(input: string): AnsiRun[] {
  const runs: AnsiRun[] = []
  let style: Omit<AnsiRun, 'text'> = {}
  let last = 0
  const push = (text: string) => {
    if (!text) return
    const prev = runs.at(-1)
    if (prev && prev.color === style.color && prev.bold === style.bold && prev.dim === style.dim) prev.text += text
    else runs.push({ text, ...style })
  }
  for (const match of input.matchAll(ESCAPE)) {
    push(input.slice(last, match.index))
    last = match.index + match[0].length
    if (match[2] !== 'm') continue
    const codes = (match[1] || '0').split(';').map(Number)
    for (let i = 0; i < codes.length; i++) {
      const code = codes[i]!
      if (code === 0) style = {}
      else if (code === 1) style = { ...style, bold: true }
      else if (code === 2) style = { ...style, dim: true }
      else if (code === 22) style = { ...style, bold: undefined, dim: undefined }
      else if (code === 39) style = { ...style, color: undefined }
      else if (code >= 30 && code <= 37) style = { ...style, color: code - 30 }
      else if (code >= 90 && code <= 97) style = { ...style, color: code - 90 + 8 }
      // 256-colour and true-colour codes carry extra numbers; their colour is not kept.
      else if (code === 38 || code === 48) i += codes[i + 1] === 5 ? 2 : 4
    }
  }
  push(input.slice(last))
  return runs
}

/** Whether text holds terminal colour codes. */
export const hasAnsi = (text: string) => /\x1b\[/.test(text)

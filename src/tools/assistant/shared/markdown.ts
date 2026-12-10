/**
 * A small Markdown reader for Claude's replies: enough for chat (paragraphs, headings, lists, quotes, code, simple tables,
 * bold, italic, inline code, links). Pure, so the UI only maps nodes to elements and nothing is ever set as raw HTML.
 */

export type Inline =
  | { type: 'text'; text: string }
  | { type: 'strong'; children: Inline[] }
  | { type: 'em'; children: Inline[] }
  | { type: 'code'; text: string }
  | { type: 'link'; href: string; children: Inline[] }

export type Node =
  | { type: 'paragraph'; children: Inline[] }
  | { type: 'heading'; level: number; children: Inline[] }
  | { type: 'list'; ordered: boolean; start: number; items: Inline[][] }
  | { type: 'quote'; children: Inline[] }
  | { type: 'code'; lang: string; text: string }
  | { type: 'table'; head: Inline[][]; rows: Inline[][][] }
  | { type: 'rule' }

const INLINE = /(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)|\*\*([\s\S]+?)\*\*|__([\s\S]+?)__|\*([^*\s][^*]*?)\*|(?<![\w])_([^_\s][^_]*?)_(?![\w])|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])/

function inline(text: string): Inline[] {
  const out: Inline[] = []
  let rest = text
  while (rest) {
    const match = INLINE.exec(rest)
    if (!match) {
      out.push({ type: 'text', text: rest })
      break
    }
    if (match.index > 0) out.push({ type: 'text', text: rest.slice(0, match.index) })
    const [whole, , code, strong, strong2, em, em2, label, href, url] = match
    if (code !== undefined) out.push({ type: 'code', text: code.trim() ? code.replace(/^ (.*) $/, '$1') : code })
    else if (strong !== undefined || strong2 !== undefined) out.push({ type: 'strong', children: inline(strong ?? strong2!) })
    else if (em !== undefined || em2 !== undefined) out.push({ type: 'em', children: inline(em ?? em2!) })
    else if (label !== undefined) out.push({ type: 'link', href: href!, children: inline(label) })
    else if (url !== undefined) out.push({ type: 'link', href: url, children: [{ type: 'text', text: url }] })
    rest = rest.slice(match.index + whole.length)
  }
  return out
}

const LIST = /^\s{0,3}(?:([-*+])|(\d{1,9})[.)])\s+(.*)$/
const cells = (line: string) => line.trim().replace(/^\||\|$/g, '').split('|').map((c) => inline(c.trim()))

export function parse(markdown: string): Node[] {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n')
  const nodes: Node[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]!
    const fence = /^\s*(`{3,}|~{3,})\s*([\w+-]*)/.exec(line)
    if (fence) {
      const body: string[] = []
      i++
      while (i < lines.length && !lines[i]!.trim().startsWith(fence[1]!)) body.push(lines[i++]!)
      i++
      nodes.push({ type: 'code', lang: fence[2] ?? '', text: body.join('\n') })
      continue
    }
    if (!line.trim()) {
      i++
      continue
    }
    const heading = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line)
    if (heading) {
      nodes.push({ type: 'heading', level: heading[1]!.length, children: inline(heading[2]!) })
      i++
      continue
    }
    if (/^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(line)) {
      nodes.push({ type: 'rule' })
      i++
      continue
    }
    if (/^\s*\|/.test(line) && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1] ?? '')) {
      const head = cells(line)
      const rows: Inline[][][] = []
      i += 2
      while (i < lines.length && /^\s*\|/.test(lines[i]!)) rows.push(cells(lines[i++]!))
      nodes.push({ type: 'table', head, rows })
      continue
    }
    if (/^\s{0,3}>/.test(line)) {
      const body: string[] = []
      while (i < lines.length && /^\s{0,3}>/.test(lines[i]!)) body.push(lines[i++]!.replace(/^\s{0,3}>\s?/, ''))
      nodes.push({ type: 'quote', children: inline(body.join('\n')) })
      continue
    }
    const item = LIST.exec(line)
    if (item) {
      const ordered = !!item[2]
      const items: string[] = []
      while (i < lines.length) {
        const next = LIST.exec(lines[i]!)
        if (next && !!next[2] === ordered) items.push(next[3]!)
        // A wrapped or indented line continues the item above.
        else if (lines[i]!.trim() && /^\s+/.test(lines[i]!) && items.length) items[items.length - 1] += `\n${lines[i]!.trim()}`
        else break
        i++
      }
      nodes.push({ type: 'list', ordered, start: ordered ? Number(item[2]) : 1, items: items.map(inline) })
      continue
    }
    const body: string[] = []
    while (i < lines.length && lines[i]!.trim() && !/^\s*(`{3,}|~{3,}|#{1,6}\s|>)/.test(lines[i]!) && !LIST.exec(lines[i]!)) body.push(lines[i++]!)
    if (!body.length) body.push(lines[i++]!)
    nodes.push({ type: 'paragraph', children: inline(body.join('\n')) })
  }
  return nodes
}

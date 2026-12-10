import { Check, Copy } from 'lucide-react'
import { memo, useState, type ReactNode } from 'react'
import { parse, type Inline, type Node } from '../../shared/markdown'

function Inlines({ items }: { items: Inline[] }): ReactNode {
  return items.map((item, i) => {
    if (item.type === 'text') return item.text
    if (item.type === 'code') return <code key={i} className="rounded-md bg-black/[0.06] px-1 py-px font-mono text-[0.9em]">{item.text}</code>
    if (item.type === 'strong') return <strong key={i} className="font-semibold"><Inlines items={item.children} /></strong>
    if (item.type === 'em') return <em key={i}><Inlines items={item.children} /></em>
    // Links open in the default browser (the window's open handler only lets web addresses through).
    return <a key={i} href={item.href} target="_blank" rel="noreferrer" className="text-brand underline underline-offset-2"><Inlines items={item.children} /></a>
  })
}

function CodeBlock({ lang, text }: { lang: string; text: string }) {
  const [copied, setCopied] = useState(false)
  const copy = () => void navigator.clipboard.writeText(text).then(() => (setCopied(true), setTimeout(() => setCopied(false), 1500)))
  return (
    <div className="overflow-hidden rounded-xl bg-[#1f2430] text-[12px] text-[#e6e9ef]">
      <div className="flex items-center justify-between px-3 pt-1.5 text-[10px] text-white/50">
        <span>{lang || 'code'}</span>
        <button type="button" onClick={copy} className="flex cursor-pointer items-center gap-1 rounded px-1 hover:text-white">
          {copied ? <Check size={12} /> : <Copy size={12} />}{copied ? 'Đã chép' : 'Chép'}
        </button>
      </div>
      <pre className="scroll overflow-x-auto px-3 pt-1 pb-2.5 font-mono leading-relaxed select-text"><code>{text}</code></pre>
    </div>
  )
}

function Block({ node }: { node: Node }) {
  switch (node.type) {
    case 'paragraph': return <p className="whitespace-pre-wrap"><Inlines items={node.children} /></p>
    case 'heading': return <p className={`font-semibold ${node.level <= 2 ? 'text-[15px]' : ''}`}><Inlines items={node.children} /></p>
    case 'quote': return <blockquote className="border-l-2 border-brand/30 pl-3 whitespace-pre-wrap text-neutral-600"><Inlines items={node.children} /></blockquote>
    case 'code': return <CodeBlock lang={node.lang} text={node.text} />
    case 'rule': return <hr className="border-black/10" />
    case 'list': {
      const items = node.items.map((item, i) => <li key={i} className="whitespace-pre-wrap pl-0.5"><Inlines items={item} /></li>)
      return node.ordered
        ? <ol start={node.start} className="list-decimal space-y-1 pl-5 marker:text-neutral-400">{items}</ol>
        : <ul className="list-disc space-y-1 pl-5 marker:text-neutral-400">{items}</ul>
    }
    case 'table': return (
      <div className="scroll overflow-x-auto">
        <table className="w-full border-collapse text-[12px]">
          <thead><tr>{node.head.map((cell, i) => <th key={i} className="border-b border-black/10 px-2 py-1 text-left font-semibold"><Inlines items={cell} /></th>)}</tr></thead>
          <tbody>{node.rows.map((row, r) => <tr key={r}>{row.map((cell, i) => <td key={i} className="border-b border-black/5 px-2 py-1 align-top"><Inlines items={cell} /></td>)}</tr>)}</tbody>
        </table>
      </div>
    )
  }
}

/** Claude's reply text, formatted. */
export const Markdown = memo(function Markdown({ text }: { text: string }) {
  return <div className="space-y-2 leading-relaxed break-words select-text">{parse(text).map((node, i) => <Block key={i} node={node} />)}</div>
})

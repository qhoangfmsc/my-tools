import { MessageCircleQuestion, ShieldQuestion } from 'lucide-react'
import { useState } from 'react'
import { suggestPattern, toolLabel } from '../../shared/rules'
import type { Permission, Question } from '../../shared/types'
import { useAssistant } from '../store'

/** Claude asks the user to choose: one card with each question's options (one or several), plus a box to type another answer. */
function QuestionsCard({ permission, questions }: { permission: Permission; questions: Question[] }) {
  const answer = useAssistant((s) => s.answer)
  const [picked, setPicked] = useState<Record<string, string[]>>({})
  const [other, setOther] = useState<Record<string, string>>({})
  const choicesOf = (q: Question) => [...(picked[q.question] ?? []), ...(other[q.question]?.trim() ? [other[q.question]!.trim()] : [])]
  const ready = questions.every((q) => choicesOf(q).length > 0)
  const toggle = (q: Question, label: string) => setPicked((p) => {
    const now = p[q.question] ?? []
    const next = q.multiSelect ? (now.includes(label) ? now.filter((l) => l !== label) : [...now, label]) : [label]
    return { ...p, [q.question]: next }
  })
  const send = () => void answer(permission.id, 'allow', { answers: Object.fromEntries(questions.map((q) => [q.question, choicesOf(q).join(', ')])) })
  return (
    <div role="dialog" aria-label="Claude hỏi bạn" className="pop space-y-3 rounded-2xl border border-brand/25 bg-blush/60 p-3 text-[13px]">
      <p className="flex items-center gap-1.5 font-semibold text-brand"><MessageCircleQuestion size={15} />Claude hỏi bạn</p>
      {questions.map((q) => (
        <fieldset key={q.question} className="space-y-1.5">
          <legend className="mb-1 font-medium">{q.question}{q.multiSelect && <span className="font-normal text-neutral-500"> (chọn được nhiều)</span>}</legend>
          {q.options.map((o) => {
            const on = picked[q.question]?.includes(o.label) ?? false
            return (
              <button key={o.label} type="button" aria-pressed={on} onClick={() => toggle(q, o.label)}
                className={`block w-full cursor-pointer rounded-xl border px-2.5 py-1.5 text-left transition-colors ${on ? 'border-brand bg-white' : 'border-black/[0.07] bg-white/60 hover:bg-white'}`}>
                <span className="block font-medium">{o.label}</span>
                {o.description && <span className="block text-[11.5px] text-neutral-500">{o.description}</span>}
              </button>
            )
          })}
          <input value={other[q.question] ?? ''} placeholder="Khác: tự gõ câu trả lời"
            onChange={(e) => {
              const text = e.target.value
              setOther((o) => ({ ...o, [q.question]: text }))
              if (!q.multiSelect && text.trim()) setPicked((p) => ({ ...p, [q.question]: [] }))
            }}
            className="w-full rounded-xl border border-black/[0.07] bg-white/60 px-2.5 py-1.5 outline-none focus:border-brand focus:bg-white" />
        </fieldset>
      ))}
      <div className="flex flex-wrap gap-1.5">
        <button type="button" disabled={!ready} className="chip chip-on !text-[12px] disabled:opacity-50" onClick={send}>Trả lời</button>
        <button type="button" className="chip !text-[12px] hover:text-rose-600" onClick={() => void answer(permission.id, 'deny')}>Bỏ qua</button>
      </div>
    </div>
  )
}

/**
 * Claude asks before using a tool: allow once, allow for the rest of this chat, or refuse. A command is allowed for the rest of
 * the chat by a pattern the user can edit (`npm run *`), never the whole shell.
 */
export function PermissionCard({ permission }: { permission: Permission }) {
  const answer = useAssistant((s) => s.answer)
  const command = permission.tool === 'Bash' ? permission.input : ''
  const [pattern, setPattern] = useState(() => (command ? suggestPattern(command) : ''))
  if (permission.questions?.length) return <QuestionsCard permission={permission} questions={permission.questions} />
  return (
    <div role="alertdialog" aria-label="Claude xin phép" className="pop space-y-2 rounded-2xl border border-brand/25 bg-blush/60 p-3 text-[13px]">
      <p className="flex items-center gap-1.5 font-semibold text-brand"><ShieldQuestion size={15} />Claude muốn: {toolLabel(permission.tool)}</p>
      {permission.input && <p className="max-h-24 overflow-y-auto rounded-lg bg-white/70 px-2 py-1 font-mono text-[12px] break-all text-neutral-600 select-text">{permission.input}</p>}
      <div className="flex flex-wrap items-center gap-1.5">
        <button type="button" className="chip chip-on !text-[12px]" onClick={() => void answer(permission.id, 'allow')}>Cho phép</button>
        {command ? (
          <span className="flex items-center gap-1 rounded-full border border-black/10 bg-white/70 py-0.5 pr-0.5 pl-2.5 text-[12px]">
            Luôn cho
            <input value={pattern} onChange={(e) => setPattern(e.target.value)} aria-label="Mẫu lệnh luôn cho phép" size={Math.max(6, pattern.length)}
              className="rounded bg-mist px-1 font-mono text-[11.5px] outline-none focus:ring-1 focus:ring-brand" />
            <button type="button" disabled={!pattern.trim()} className="chip !py-0.5 !text-[12px] disabled:opacity-50"
              onClick={() => void answer(permission.id, 'always', { pattern })}>OK</button>
          </span>
        ) : (
          <button type="button" className="chip !text-[12px]" onClick={() => void answer(permission.id, 'always')}>Luôn cho phép trong cuộc này</button>
        )}
        <button type="button" className="chip !text-[12px] hover:text-rose-600" onClick={() => void answer(permission.id, 'deny')}>Từ chối</button>
      </div>
      {command && <p className="text-[11px] text-neutral-500">Dấu * là phần nào cũng được. Lệnh nối bằng &&, ; hay | thì vẫn hỏi.</p>}
    </div>
  )
}

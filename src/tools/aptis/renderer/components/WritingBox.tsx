import { LoaderCircle, Sparkles } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { reportError } from '../../../../core/renderer/store'
import type { Grade } from '../../shared/api'
import { api } from '../api'
import { useAptis } from '../store'
import { GradeView } from './GradeView'
import { countWords, Reveal, Say } from './ui'

export function WritingBox({ id, question, model, range, rows = 3, label }: { id: string; question: string; model?: string; range: [number, number]; rows?: number; label: string }) {
  const { progress, act } = useAptis()
  const [text, setText] = useState(progress.drafts[id] ?? '')
  const [grade, setGrade] = useState<Grade | null>(null)
  const [busy, setBusy] = useState(false)
  const latest = useRef(text)
  latest.current = text
  const save = () => {
    if (latest.current !== (useAptis.getState().progress.drafts[id] ?? '')) void act({ type: 'draft', id, text: latest.current })
  }
  // Saves itself when typing stops, and when leaving the screen.
  useEffect(() => {
    const timer = setTimeout(save, 800)
    return () => clearTimeout(timer)
  }, [text])
  useEffect(() => save, [])
  const n = countWords(text)
  const ok = n >= range[0] && n <= range[1]
  const check = async () => {
    setBusy(true)
    try {
      const next = await api.ai.grade({ mode: 'writing', task: question, target: `${range[0]}-${range[1]} words`, text })
      setGrade(next)
      await act({ type: 'finish', kind: 'practice', label, correct: 0, total: 0, level: next.level })
    } catch (error) {
      reportError(error)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="space-y-2 rounded-[20px] bg-petal p-3">
      <p className="leading-relaxed font-medium whitespace-pre-line">{question}</p>
      <textarea aria-label={question} className="field w-full resize-y text-[14px]" rows={rows} maxLength={4000} spellCheck={false} placeholder="Viết bằng tiếng Anh…" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="flex flex-wrap items-center gap-2">
        <span className={`mr-auto text-[11px] ${n && !ok ? 'text-amber-600' : ok ? 'text-emerald-700' : 'text-neutral-500'}`}>{n} từ · mục tiêu {range[0]}–{range[1]}</span>
        {model && <Reveal label="Xem bài mẫu"><div className="order-last basis-full rounded-2xl bg-emerald-50 p-2.5"><p className="whitespace-pre-line select-text">{model}</p><Say text={model} label="Nghe bài mẫu" /></div></Reveal>}
        <button type="button" className="btn" disabled={busy || !text.trim()} onClick={check} title="Gửi bài viết này tới Claude qua Claude Code CLI">
          {busy ? <LoaderCircle size={13} className="animate-spin" /> : <Sparkles size={13} />}Chấm bài viết
        </button>
      </div>
      {grade && <GradeView grade={grade} />}
    </div>
  )
}

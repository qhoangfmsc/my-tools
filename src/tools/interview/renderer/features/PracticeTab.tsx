import { ChevronDown, LoaderCircle, MessageCircle, Plus, Sparkles, Star } from 'lucide-react'
import { useState } from 'react'
import { useCore } from '../../../../core/renderer/store'
import { BATCH, GROUPS, KINDS, LEVELS, LIMITS, type Group, type Question, type Topic } from '../../shared/types'
import { Delete } from '../../../../core/renderer/components/ui/Delete'
import { Action } from '../../../../core/renderer/components/ui/Action'
import { STARRED, useInterview } from '../store'

function Card({ question: q, label, forced }: { question: Question; label: string; forced: boolean }) {
  const { star, deleteQuestion } = useInterview()
  const [open, setOpen] = useState(false)
  const shown = open || forced
  const tags = [label, q.kind && KINDS[q.kind], q.manual && 'tự thêm', q.fromNote && 'từ ghi chép'].filter(Boolean)
  return (
    <li className="rounded-[20px] border border-black/5 bg-petal p-3">
      <div className="flex items-start gap-1">
        <button type="button" aria-expanded={shown} className="min-w-0 flex-1 cursor-pointer text-left" onClick={() => setOpen(!open)}>
          {tags.length > 0 && <span className="block text-[11px] text-neutral-500">{tags.join(' · ')}</span>}
          <span className="flex items-start gap-1 text-[14px] leading-snug font-medium">{q.question}<ChevronDown size={15} className={`mt-0.5 shrink-0 text-neutral-400 ${shown ? 'rotate-180' : ''}`} /></span>
        </button>
        <button type="button" aria-label={q.starred ? 'Bỏ star' : 'Star câu này'} aria-pressed={q.starred} className="cursor-pointer p-1.5" onClick={() => star(q.id, !q.starred)}>
          <Star size={17} className={q.starred ? 'fill-amber-400 text-amber-400' : 'text-neutral-300'} />
        </button>
        <Delete onConfirm={() => deleteQuestion(q.id)} />
      </div>
      {shown && (
        <div className="mt-2.5 space-y-2 leading-relaxed">
          <p className="rounded-2xl bg-white p-3 break-words whitespace-pre-wrap select-text">{q.answer}</p>
          {q.say && (
            <p className="flex gap-2 rounded-2xl border border-leaf/15 bg-leaf-soft/60 p-3">
              <MessageCircle size={15} className="mt-1 shrink-0 text-leaf" />
              <span className="whitespace-pre-wrap select-text"><b className="text-leaf">Cách nói: </b>{q.say}</span>
            </p>
          )}
        </div>
      )}
    </li>
  )
}

function NewTopic() {
  const addTopic = useInterview((s) => s.addTopic)
  const [name, setName] = useState('')
  const [group, setGroup] = useState<Group>('tech')
  const add = async () => {
    if (name.trim() && (await addTopic(name.trim(), group))) setName('')
  }
  return (
    <div className="space-y-1.5 border-t border-black/5 pt-3">
      <input aria-label="Chủ đề mới" maxLength={80} className="field w-full text-[12px]" placeholder="Chủ đề mới: Docker, Redis…" value={name}
        onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && void add()} />
      {name.trim() && (
        <div className="flex gap-1.5">
          <select aria-label="Nhóm của chủ đề mới" className="field min-w-0 flex-1 text-[12px]" value={group} onChange={(e) => setGroup(e.target.value as Group)}>
            {GROUPS.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
          </select>
          <Action icon={Plus} onClick={add}>Tạo</Action>
        </div>
      )}
    </div>
  )
}

function OwnQuestion({ topic }: { topic: Topic }) {
  const s = useInterview()
  const [open, setOpen] = useState(false)
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const busy = s.pending[`add:${topic.id}`]
  const add = async () => {
    if (await s.addQuestion({ topicId: topic.id, level: s.level, question: question.trim(), answer: answer.trim() })) {
      setQuestion('')
      setAnswer('')
      setOpen(false)
    }
  }
  if (!open) return <Action soft icon={Plus} onClick={() => setOpen(true)}>Tự thêm câu hỏi</Action>
  return (
    <div className="panel w-full">
      <input autoFocus aria-label="Câu hỏi tự thêm" maxLength={LIMITS.question} className="field w-full" placeholder="Câu hỏi" value={question} onChange={(e) => setQuestion(e.target.value)} />
      <textarea aria-label="Đáp án tự viết" rows={3} maxLength={LIMITS.cvText} className="field w-full resize-y" placeholder="Đáp án (bỏ trống thì AI viết giúp)" value={answer} onChange={(e) => setAnswer(e.target.value)} />
      <div className="flex gap-1.5">
        <Action icon={Plus} busy={busy} disabled={!question.trim()} onClick={add}>{busy ? 'Đang viết đáp án…' : 'Thêm'}</Action>
        <button type="button" className="chip" onClick={() => setOpen(false)}>Đóng</button>
      </div>
    </div>
  )
}

export function PracticeTab() {
  const s = useInterview()
  const wide = useCore((c) => c.settings.windowMode === 'window')
  const [search, setSearch] = useState('')
  const [all, setAll] = useState(false)
  const topic = s.topics.find((t) => t.id === s.topicId)
  const needle = search.trim().toLocaleLowerCase('vi')
  // While searching, search the whole store.
  const shown = s.questions.filter((q) => needle
    ? `${q.question}\n${q.answer}`.toLocaleLowerCase('vi').includes(needle)
    : topic ? q.topicId === topic.id && q.level === s.level : q.starred)
  const label = (q: Question) => (topic && !needle ? '' : `${s.topics.find((t) => t.id === q.topicId)?.name} · ${LEVELS.find((l) => l.id === q.level)?.label}`)
  const writing = (topicId: string, level?: string) => LEVELS.some((l) => (!level || l.id === level) && s.pending[`gen:${topicId}:${l.id}`])
  const busy = !!topic && writing(topic.id, s.level)
  const count = (topicId: string) => s.questions.filter((q) => q.topicId === topicId).length
  const starred = s.questions.filter((q) => q.starred).length
  const empty = !!topic && !count(topic.id) && !writing(topic.id)

  return (
    <div className="flex min-h-0 flex-1 gap-2">
      {wide && (
        <aside className="sheet scroll min-h-0 w-60 flex-none! space-y-3 text-[13px]">
          <button type="button" className={`w-full cursor-pointer rounded-xl px-2.5 py-2 text-left font-medium ${s.topicId === STARRED ? 'bg-blush text-brand' : 'bg-petal'}`} onClick={() => (setSearch(''), s.set({ topicId: STARRED }))}>⭐ Đã star {starred || ''}</button>
          {GROUPS.map((g) => {
            const items = s.topics.filter((t) => t.group === g.id)
            return items.length > 0 && (
              <div key={g.id}>
                <h2 className="px-1 pb-1">{g.label}</h2>
                {items.map((t) => (
                  <button key={t.id} type="button" aria-pressed={t.id === s.topicId} onClick={() => (setSearch(''), s.set({ topicId: t.id }))}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left ${t.id === s.topicId ? 'bg-blush font-semibold text-brand' : 'hover:bg-petal'}`}>
                    <span className="truncate">{t.name}</span>
                    {writing(t.id) ? <LoaderCircle size={13} className="shrink-0 animate-spin text-brand" /> : <span className="text-[11px] text-neutral-400">{count(t.id) || ''}</span>}
                  </button>
                ))}
              </div>
            )
          })}
          <NewTopic />
        </aside>
      )}
      <section className="sheet scroll min-h-0 min-w-0 space-y-3 text-[13px]">
        {!wide && (
          <select aria-label="Chủ đề" className="field w-full" value={s.topicId} onChange={(e) => s.set({ topicId: e.target.value })}>
            <option value={STARRED}>⭐ Đã star {starred || ''}</option>
            {GROUPS.map((g) => <optgroup key={g.id} label={g.label}>{s.topics.filter((t) => t.group === g.id).map((t) => <option key={t.id} value={t.id}>{t.name} ({count(t.id)})</option>)}</optgroup>)}
          </select>
        )}
        <input aria-label="Tìm câu hỏi" className="field w-full" placeholder="Tìm câu hỏi…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="flex items-center gap-2">
          <h1 className="mr-auto min-w-0 truncate">{needle ? 'Kết quả tìm' : (topic?.name ?? 'Đã star')}</h1>
          {topic && !needle && <Delete key={topic.id} onConfirm={() => s.deleteTopic(topic.id)} />}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {topic && !needle && (
            <div className="flex gap-1 rounded-full bg-mist p-1">
              {LEVELS.map((l) => (
                <button key={l.id} type="button" aria-pressed={s.level === l.id} onClick={() => s.set({ level: l.id })}
                  className={`flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-[12px] font-medium ${s.level === l.id ? 'bg-brand text-white' : 'text-neutral-500'}`}>
                  {l.label}
                  {writing(topic.id, l.id) ? <LoaderCircle size={12} className="animate-spin" /> : <span className="opacity-70">{s.questions.filter((q) => q.topicId === topic.id && q.level === l.id).length || ''}</span>}
                </button>
              ))}
            </div>
          )}
          {shown.length > 0 && <button type="button" className="chip ml-auto" aria-pressed={all} onClick={() => setAll(!all)}>{all ? 'Ẩn đáp án' : 'Hiện hết đáp án'}</button>}
        </div>
        <ul className="space-y-2">{shown.map((q) => <Card key={q.id} question={q} label={label(q)} forced={all} />)}</ul>
        {!shown.length && (
          <p className="px-4 py-6 text-center text-neutral-500">
            {needle ? 'Không tìm thấy.' : busy ? 'Đang soạn câu hỏi, khoảng 1 phút…' : topic ? 'Chưa có câu nào ở level này.'
              : s.topics.length ? 'Chưa star câu nào.' : 'Phân tích một JD để có danh sách chủ đề, hoặc tự tạo chủ đề.'}
          </p>
        )}
        {topic && !needle && (
          <div className="flex flex-wrap items-start gap-2">
            {empty
              ? <Action icon={Sparkles} onClick={() => s.generateAll(topic.id)}>Soạn câu hỏi cả 3 level</Action>
              : <Action icon={Sparkles} busy={busy} onClick={() => s.generate(topic.id, s.level)}>{busy ? 'Đang soạn…' : `AI soạn thêm ${BATCH} câu`}</Action>}
            <OwnQuestion key={topic.id} topic={topic} />
          </div>
        )}
        {!wide && <NewTopic />}
      </section>
    </div>
  )
}

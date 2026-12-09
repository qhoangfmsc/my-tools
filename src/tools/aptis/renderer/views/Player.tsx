/** Self-study a whole chapter: the parts follow one another, finishing a part marks it, all parts done makes the chapter "Learned". */
import { ArrowRight, Check } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { lessonById } from '../../shared/content'
import { topicOf } from '../../shared/content/path'
import { chapterCards, chapterMinutes } from '../../shared/drill'
import { chapterScore, statusOf, streak } from '../../shared/progress'
import { cardsOf } from '../../shared/quiz'
import { GlobeFace } from '../components/GlobeFace'
import type { Outcome } from '../components/Quiz'
import { Back, PAGE } from '../components/ui'
import { stopSpeaking } from '../speech'
import { useAptis } from '../store'
import { stepsOf, type Step } from './lesson/steps'

// Leaving the lesson midway (e.g. to chat) and returning lands on the same part.
const places = new Map<string, string>()

export function Player({ id }: { id: string }) {
  const { open, act, composePractice, progress } = useAptis()
  const lesson = lessonById.get(id)!
  const topic = topicOf(id)
  const steps = useMemo<Step[]>(() => stepsOf(id), [id])
  const done = progress.parts[id] ?? []
  const [at, setAt] = useState(() => {
    const saved = steps.findIndex((s) => s.title === places.get(id))
    if (saved >= 0) return saved
    if (statusOf(useAptis.getState().progress, id) !== 'doing') return 0
    const unfinished = steps.findIndex((s) => !s.optional && !done.includes(s.title))
    return unfinished < 0 ? steps.length : unfinished
  })
  const go = (next: number) => {
    stopSpeaking()
    places.set(id, steps[next]?.title ?? '')
    setAt(next)
  }
  const step = steps[at]
  const record = (results?: Outcome[]) => {
    if (!step) return
    const counted = results?.filter((r) => r.cards.length) ?? []
    void act({ type: 'part', id, part: step.title, ...(counted.length ? { correct: counted.filter((r) => r.ok).length, total: counted.length } : {}) })
  }
  const complete = () => {
    record()
    go(at + 1)
  }
  // Ask AI to write similar questions as soon as entering the chapter, so they are ready by that part.
  useEffect(() => {
    composePractice(lesson).catch(() => {})
  }, [id])

  return (
    <>
      <div className="mx-auto w-full max-w-[820px] space-y-1.5 pb-2">
        <Back onClick={() => open(null)}>{topic ? `${topic.title} · ` : ''}{lesson.title}</Back>
        <div className="flex gap-1">
          {steps.map((s, i) => (
            <button key={s.title} type="button" title={s.title} aria-label={`${s.title}${done.includes(s.title) ? ', đã xong' : ''}`} aria-current={i === at ? 'step' : undefined} onClick={() => go(i)} className="min-w-0 flex-1 cursor-pointer py-1">
              <span className={`block h-1.5 rounded-full ${i === at ? 'bg-brand' : done.includes(s.title) ? 'bg-emerald-500' : 'bg-blush'}`} />
            </button>
          ))}
        </div>
        <p className="flex justify-between text-[11px] text-neutral-500">
          <span>{step ? <>Phần {at + 1}/{steps.length} · <b className="text-ink">{step.title}</b>{done.includes(step.title) && ' ✓'}</> : 'Tổng kết'}</span>
          <span>cả chương ~{chapterMinutes(lesson)} phút</span>
        </p>
      </div>
      {!step ? <Finish id={id} steps={steps} jump={go} />
        : step.own ? <div key={at} className="flex min-h-0 flex-1 flex-col">{step.own({ next: () => go(at + 1), record })}</div>
          : <div key={at} className={PAGE}>{step.body!()}</div>}
      {step && !step.guided && (
        <div className="flex justify-center gap-2 pt-2">
          {at > 0 && <button type="button" className="btn btn-soft !px-4 !py-2.5" onClick={() => go(at - 1)}>Lùi</button>}
          {step.own
            ? <button type="button" className="btn btn-soft !px-8 !py-2.5" onClick={() => go(at + 1)}>{done.includes(step.title) ? 'Phần tiếp' : 'Bỏ qua phần này'}<ArrowRight size={14} /></button>
            : <button type="button" className="btn !px-8 !py-2.5" onClick={complete}>Xong phần này<ArrowRight size={14} /></button>}
        </div>
      )}
    </>
  )
}

function Finish({ id, steps, jump }: { id: string; steps: Step[]; jump: (at: number) => void }) {
  const { progress, today, act, open } = useAptis()
  const [saving, setSaving] = useState(false)
  const lesson = lessonById.get(id)!
  const learned = id in progress.learned
  const missing = steps.filter((s) => !s.optional && !(progress.parts[id] ?? []).includes(s.title))
  const score = chapterScore(progress, id)
  const minutes = progress.days[today]?.minutes ?? 0
  const mark = async (done: boolean) => {
    setSaving(true)
    await act({ type: 'lesson', id, done, cards: done ? chapterCards(lesson) : cardsOf(lesson), minutes: chapterMinutes(lesson) })
    setSaving(false)
  }
  // Completing all parts marks it automatically; considered only once so the learner can still unmark it.
  const checked = useRef(false)
  useEffect(() => {
    // Wait for the last part to finish saving.
    if (checked.current || missing.length) return
    checked.current = true
    if (!learned) void mark(true)
  }, [missing.length])

  return (
    <div className={`${PAGE} text-center`}>
      <GlobeFace mood={learned ? 'love' : 'happy'} className="mx-auto w-[180px]" />
      <p className="text-[18px] font-semibold">{learned ? 'Chương này: Đã học ✓' : missing.length ? 'Còn vài phần chưa làm' : 'Đang lưu…'}</p>
      {score !== null && <p>Bài tập đúng <b>{Math.round(score * 100)}%</b>{score < 0.6 && ' — nên làm lại phần luyện trước khi đi tiếp.'}</p>}
      {learned
        ? <p className="text-neutral-500">Từ và câu của chương đã vào sổ ôn. Chuỗi {streak(progress.days, today).current} ngày · hôm nay khoảng {minutes} phút.</p>
        : missing.length > 0 && <div className="flex flex-wrap justify-center gap-1.5">{missing.map((s) => <button key={s.title} type="button" className="chip" onClick={() => jump(steps.indexOf(s))}>{s.title}</button>)}</div>}
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" className="btn btn-soft" onClick={() => jump(0)}>Học lại từ đầu</button>
        <button type="button" aria-pressed={learned} disabled={saving} className="btn btn-soft" onClick={() => mark(!learned)}>{learned ? 'Bỏ đánh dấu đã học' : <><Check size={14} />Tôi đã biết, đánh dấu đã học</>}</button>
        <button type="button" className="btn btn-soft" onClick={() => open(null)}>Đóng</button>
      </div>
    </div>
  )
}

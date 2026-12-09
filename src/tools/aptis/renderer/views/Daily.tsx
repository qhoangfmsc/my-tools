/**
 * Learn new material: study small pieces step by step (with 10 new words mixed in). Finishing a piece ticks "learned"
 * and puts it into the review book at once; stopping midway is allowed any time, and a half-done piece remembers its step so you can continue.
 * The exercises at the end of the session only ask what has been learned: one round per stage, finally mixed together.
 */
import { ArrowRight, Check, Circle, LoaderCircle, Pause, Plus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { lessonById, type Lesson } from '../../shared/content'
import { topicOf } from '../../shared/content/path'
import { chapterCards, mixDrill, segmentMinutes, sessionMinutes } from '../../shared/drill'
import { NEW_WORDS, wordsExhausted } from '../../shared/words'
import { plan, sessionFinished, streak, wordsDone } from '../../shared/progress'
import { aiQuestion, type Question } from '../../shared/quiz'
import { breather, gate, saved } from '../../shared/teacher'
import { GlobeFace } from '../components/GlobeFace'
import type { Outcome } from '../components/Quiz'
import { Back, Bar, PAGE } from '../components/ui'
import { narrate, stopSpeaking } from '../speech'
import { useAptis } from '../store'
import { Guided } from './lesson/Guided'
import { Drill, QUICK, quickStep, type Run } from './lesson/steps'
import { WordsLearn, WordsQuiz } from './Words'

/** One stage of the session: a chapter, or `null` is the new-words stage. */
type Leg = string | null

type Item =
  | { kind: 'learn'; key: string; leg: number }
  | { kind: 'saved'; key: string; leg: number }
  | { kind: 'gate'; key: string }
  | { kind: 'drill'; key: string; leg: number }
  | { kind: 'break'; key: string; leg: number }
  | { kind: 'mix'; key: string }

// Leaving the session midway and coming back lands on the same spot.
const places = new Map<string, string>()

function build(chapters: string[], withWords: boolean): { legs: Leg[]; items: Item[] } {
  // The new-words stage is slipped in after the first chapter for variety.
  const legs: Leg[] = withWords ? [chapters[0]!, null, ...chapters.slice(1)] : chapters
  const name = (id: Leg) => id ?? 'từ'
  const items: Item[] = [
    // After each piece there is a confirmation screen that it was ticked, also a convenient place to stop.
    ...legs.flatMap((id, leg): Item[] => [{ kind: 'learn', key: `${name(id)}:học`, leg }, ...(leg + 1 < legs.length ? [{ kind: 'saved' as const, key: `${name(id)}:đã học`, leg }] : [])]),
    { kind: 'gate', key: 'gate' },
    ...legs.flatMap((id, leg): Item[] => [{ kind: 'drill', key: `${name(id)}:bài tập`, leg }, ...(id ? [{ kind: 'break' as const, key: `${id}:nghỉ`, leg }] : [])]),
    { kind: 'mix', key: 'mix' }
  ]
  return { legs, items }
}

const legName = (id: Leg) => (id === null ? `📖 ${NEW_WORDS} ${wordsExhausted(useAptis.getState().progress.cards) ? 'từ bất kỳ' : 'từ mới'}` : `${topicOf(id)?.emoji ?? ''} ${lessonById.get(id)!.title}`)
const legDone = (id: Leg) => {
  const { progress, today } = useAptis.getState()
  return id === null ? wordsDone(progress, today) : id in progress.learned
}
const learnedLessons = (lessons: Lesson[]) => lessons.filter((l) => legDone(l.id))

export function Daily() {
  const { progress, today, open, act, composeMix } = useAptis()
  // The list of stages stays the same throughout the session, even after ticking.
  const [session] = useState(() => useAptis.getState().progress.session!)
  const lessons = useMemo(() => session.chapters.map((id) => lessonById.get(id)!), [session])
  const { legs, items } = useMemo(() => build(session.chapters, session.round === 1), [session])
  const id = `${session.date}:${session.round}`
  const gateAt = items.findIndex((i) => i.kind === 'gate')
  const [at, setAt] = useState(() => {
    const { progress: now, today: day } = useAptis.getState()
    const saved = places.get(id)
    // If part is unfinished, reopen exactly that part instead of the summary.
    if (saved === 'end' && sessionFinished(now, day)) return items.length
    const found = items.findIndex((i) => i.key === saved)
    if (found >= 0) return found
    // There is still unlearned content: go study the first piece (a half-done piece reopens at the saved step).
    const todo = legs.findIndex((leg) => !legDone(leg))
    if (todo >= 0) return items.findIndex((i) => i.kind === 'learn' && i.leg === todo)
    // Everything learned: do the exercises of any chapter without them yet, or else summarise.
    const undrilled = legs.findIndex((leg) => leg !== null && !now.parts[leg]?.includes(QUICK))
    return undrilled < 0 ? items.length : items.findIndex((i) => i.kind === 'drill' && i.leg === undrilled)
  })
  const [pausing, setPausing] = useState(false)
  const go = (next: number) => {
    stopSpeaking()
    places.set(id, items[next]?.key ?? 'end')
    setPausing(false)
    setAt(next)
  }
  /** Exercises only ask learned content: skip stages not yet learned (stopped early) and the mixed set when no chapter exists yet. */
  const skippable = (item: Item | undefined) => !!item && (((item.kind === 'drill' || item.kind === 'break') && !legDone(legs[item.leg]!)) || (item.kind === 'mix' && !learnedLessons(lessons).length))
  const after = (from: number) => {
    let i = from
    while (skippable(items[i])) i++
    return i
  }
  // Generate the mixed questions right at the start of the session so they are ready by the end.
  useEffect(() => {
    composeMix(lessons).catch(() => {})
  }, [id])

  const item = items[at]
  const current = item && 'leg' in item ? item.leg : null
  const chapterId = current === null ? null : legs[current]!
  const lesson = chapterId ? lessonById.get(chapterId)! : null
  const topicTitle = lesson ? topicOf(lesson.id)?.title ?? '' : `${NEW_WORDS} từ`
  const label = !item ? 'Tổng kết' : item.kind === 'gate' ? 'Chuẩn bị làm bài tập' : item.kind === 'mix' ? 'Bài tập cuối: trộn lại cho nhớ' : item.kind === 'saved' ? 'Đã tick “đã học”'
    : `${item.kind === 'learn' ? 'Học' : 'Bài tập'} · ${topicTitle}`

  /** After the chapter's short exercise, save the score (the chapter was ticked when study finished). */
  const record = async (chapter: Lesson, results: Outcome[]) => {
    const counted = results.filter((r) => r.cards.length)
    await act({ type: 'part', id: chapter.id, part: QUICK, ...(counted.length ? { correct: counted.filter((r) => r.ok).length, total: counted.length } : {}) })
  }
  /** After finishing a piece: tick "learned" and put it into the review book at once, without waiting for the end of the session. */
  const learned = async (chapter: Lesson) => {
    await act({ type: 'lesson', id: chapter.id, done: true, cards: chapterCards(chapter), minutes: segmentMinutes(chapter) })
    go(at + 1)
  }
  const next = () => go(after(at + 1))
  const plain: Run = { next, record: () => {} }
  // The stage pill leads to the study part or the exercise part, depending on the current phase.
  const jump = (leg: number) => go(items.findIndex((x) => (at >= gateAt && gateAt >= 0 && legDone(legs[leg]!) ? x.kind === 'drill' : x.kind === 'learn') && 'leg' in x && x.leg === leg))
  const quick = lesson ? quickStep(lesson) : null

  return (
    <>
      <div className="mx-auto w-full max-w-[820px] space-y-1.5 pb-2">
        <div className="flex items-center justify-between gap-2">
          <Back onClick={() => open(null)}>{session.round > 1 ? 'Học thêm bài mới' : 'Học bài mới'}</Back>
          {item && !pausing && <button type="button" className="btn btn-soft !gap-1 !px-3 !py-1.5 !text-[12px]" onClick={() => (stopSpeaking(), setPausing(true))}><Pause size={13} />Dừng học</button>}
        </div>
        <div className="flex gap-1.5">
          {legs.map((leg, i) => {
            const done = leg === null ? wordsDone(progress, today) : leg in progress.learned
            return (
              <button key={leg ?? 'từ'} type="button" title={legName(leg)} aria-current={current === i ? 'step' : undefined} onClick={() => jump(i)}
                className={`flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium ${current === i ? 'bg-brand text-white' : done ? 'bg-emerald-100 text-emerald-800' : 'bg-blush'}`}>
                {done && <Check size={11} className="shrink-0" />}<span className="truncate">{legName(leg)}</span>
              </button>
            )
          })}
        </div>
        <Bar value={at} max={items.length} label="Buổi học" />
        <p className="flex justify-between gap-2 text-[11px] text-neutral-500">
          <span className="truncate">{label}</span>
          <span className="shrink-0">cả buổi ~{sessionMinutes(lessons, legs.includes(null))} phút</span>
        </p>
      </div>

      {pausing ? <Pausing legs={legs} drilling={gateAt >= 0 && at >= gateAt} onBack={() => setPausing(false)} onExercises={() => go(after(gateAt + 1))} onStop={() => open(null)} />
        : !item ? <Finish lessons={lessons} again={() => go(items.length - 1)} resume={() => go(items.findIndex((i) => i.kind === 'learn' && !legDone(legs[i.leg]!)))} />
        : item.kind === 'learn' ? <Fill key={item.key}>{lesson ? <Guided lesson={lesson} memo={`${id}:${lesson.id}`} start={progress.steps?.[lesson.id]} onStep={(step) => void act({ type: 'step', id: lesson.id, at: step })} doneLabel="Xong nội dung này ✓" onDone={() => void learned(lesson)} /> : <WordsLearn session={id} onDone={next} />}</Fill>
          : item.kind === 'saved' ? <Saved key={item.key} legs={legs} at={item.leg} onNext={next} onStop={() => setPausing(true)} />
          : item.kind === 'gate' ? <Gate key={item.key} onNext={next} onRest={() => (go(at + 1), open(null))} />
            : item.kind === 'mix' ? <Fill key={item.key}><Mix lessons={learnedLessons(lessons)} run={plain} /></Fill>
              : item.kind === 'drill' ? (
                <>
                  <Fill key={item.key}>
                    {lesson ? (quick?.own?.({ next, record: (results) => void record(lesson, results) }) ?? <div className={`${PAGE} text-center`}><p>Chương này chưa có bài tập.</p><button type="button" className="btn" onClick={next}>Đi tiếp</button></div>) : <WordsQuiz session={id} onDone={next} />}
                  </Fill>
                  <div className="flex justify-center pt-2"><button type="button" className="btn btn-soft !px-8 !py-2.5" onClick={next}>Bỏ qua phần này<ArrowRight size={14} /></button></div>
                </>
              ) : <Break key={item.key} lesson={lesson!} at={item.leg} after={legs.slice(item.leg + 1).some((l) => legDone(l)) ? legName(legs.slice(item.leg + 1).find((l) => legDone(l))!) : undefined} onNext={next} onRest={() => (go(at + 1), open(null))} />}
    </>
  )
}

const Fill = ({ children }: { children: React.ReactNode }) => <div className="flex min-h-0 flex-1 flex-col">{children}</div>

/** Just finished a piece: it is ticked, Globe praises; continuing or stopping here are both fine. */
function Saved({ legs, at, onNext, onStop }: { legs: Leg[]; at: number; onNext: () => void; onStop: () => void }) {
  const progress = useAptis((s) => s.progress)
  const today = useAptis((s) => s.today)
  const after = legs[at + 1]
  const [beat] = useState(() => saved({ next: after === undefined ? undefined : legName(after), at }))
  useEffect(() => narrate(beat), [])
  const done = legs.filter((leg) => (leg === null ? wordsDone(progress, today) : leg in progress.learned)).length
  return (
    <div className={`${PAGE} text-center`}>
      <GlobeFace mood={beat.face} effect={beat.effect} className="mx-auto w-[170px]" />
      <p role="status" className="rounded-2xl bg-blush px-4 py-3 leading-relaxed">{beat.text}</p>
      <p className="flex items-center justify-center gap-2 text-[15px] font-semibold"><span className="grid size-5 place-items-center rounded-full bg-emerald-500 text-white"><Check size={13} /></span>Đã học: {legName(legs[at]!)}</p>
      <p className="text-[12px] text-neutral-500">Đã vào sổ ôn, mai Globe sẽ hỏi lại · {done}/{legs.length} nội dung của buổi</p>
      <button type="button" className="btn w-full !py-3" onClick={onNext}>Học tiếp: {after === undefined ? '' : legName(after)}<ArrowRight size={15} /></button>
      <button type="button" className="btn btn-soft" onClick={onStop}>Dừng ở đây, phần còn lại để lần sau</button>
    </div>
  )
}

/** Stopped early: shows which pieces are ticked and which are saved for later, then choose to continue, do exercises for the learned part, or rest. */
function Pausing({ legs, drilling, onBack, onExercises, onStop }: { legs: Leg[]; drilling: boolean; onBack: () => void; onExercises: () => void; onStop: () => void }) {
  const progress = useAptis((s) => s.progress)
  const today = useAptis((s) => s.today)
  const rows = legs.map((leg) => ({ leg, done: leg === null ? wordsDone(progress, today) : leg in progress.learned, step: leg ? progress.steps?.[leg] : progress.steps?.[`words:${today}`] }))
  const learnedCount = rows.filter((r) => r.done).length
  const left = rows.length - learnedCount
  return (
    <div className={`${PAGE} text-center`}>
      <GlobeFace mood="normal" className="mx-auto w-[130px]" />
      <p className="text-[18px] font-semibold">{left ? 'Dừng học ở đây nhé?' : 'Học xong hết rồi'}</p>
      <p className="text-neutral-500">{left ? `Đã học ${learnedCount}/${rows.length} nội dung. Nội dung đã học đã được tick và nằm trong sổ ôn; phần chưa học sẽ được học đầu tiên ở lần sau.` : 'Mọi nội dung của buổi đều đã tick.'}</p>
      <ul className="space-y-1.5 text-left">
        {rows.map(({ leg, done, step }) => (
          <li key={leg ?? 'từ'} className="flex items-center gap-2.5 rounded-2xl bg-petal p-2.5">
            {done ? <span className="grid size-5 shrink-0 place-items-center rounded-full bg-emerald-500 text-white"><Check size={13} /></span> : <Circle size={20} className="shrink-0 text-neutral-300" />}
            <span className="min-w-0 flex-1 font-medium">{legName(leg)}</span>
            <span className="shrink-0 text-[11px] text-neutral-500">{done ? 'đã học' : step ? `đang dở, tiếp ở bước ${step + 1}` : 'để lần sau'}</span>
          </li>
        ))}
      </ul>
      <button type="button" className="btn w-full !py-3" onClick={onBack}>{left ? 'Học tiếp' : 'Quay lại'}<ArrowRight size={15} /></button>
      {learnedCount > 0 && !drilling && <button type="button" className="btn btn-soft w-full" onClick={onExercises}>Làm bài tập phần đã học rồi nghỉ</button>}
      <button type="button" className="btn btn-soft w-full" onClick={onStop}>Dừng học, mai học tiếp</button>
    </div>
  )
}

/** Finished the steps: Globe announces the end-of-session exercises are coming. */
function Gate({ onNext, onRest }: { onNext: () => void; onRest: () => void }) {
  const [beat] = useState(gate)
  useEffect(() => narrate(beat), [])
  return (
    <div className={`${PAGE} text-center`}>
      <GlobeFace mood={beat.face} effect={beat.effect} className="mx-auto w-[170px]" />
      <p role="status" className="rounded-2xl bg-blush px-4 py-3 leading-relaxed">{beat.text}</p>
      <button type="button" className="btn w-full !py-3" onClick={onNext}>Làm bài tập<ArrowRight size={15} /></button>
      <button type="button" className="btn btn-soft" onClick={onRest}>Nghỉ chút, lát làm tiếp</button>
    </div>
  )
}

/** Break between two stages: praise, show how full the lesson is, invite to switch to the next topic. */
function Break({ lesson, at, after, onNext, onRest }: { lesson: Lesson; at: number; after?: string; onNext: () => void; onRest: () => void }) {
  const progress = useAptis((s) => s.progress)
  const topic = topicOf(lesson.id)
  const ticked = lesson.id in progress.learned
  const count = topic?.chapters.filter((c) => c.id in progress.learned).length ?? 0
  const whole = !!topic && count === topic.chapters.length
  const [beat] = useState(() => breather({ ticked: lesson.id in useAptis.getState().progress.learned, next: after, at }))
  useEffect(() => narrate(beat), [])
  return (
    <div className={`${PAGE} text-center`}>
      <GlobeFace mood={beat.face} effect={beat.effect} className="mx-auto w-[170px]" />
      <p role="status" className="rounded-2xl bg-blush px-4 py-3 leading-relaxed">{beat.text}</p>
      <p className="text-[15px] font-semibold">{ticked ? `✓ Xong chương “${lesson.title}”` : `Chương “${lesson.title}” để lần sau`}</p>
      {topic && (
        <div className="space-y-1 text-left">
          <p className="flex justify-between text-[12px]"><span>{topic.emoji} Bài “{topic.title}”</span><b>{count}/{topic.chapters.length} chương</b></p>
          <Bar value={count} max={topic.chapters.length} label={topic.title} />
          {whole && <p className="text-center font-semibold text-emerald-700">🎉 Xong cả bài “{topic.title}”!</p>}
        </div>
      )}
      <button type="button" className="btn w-full !py-3" onClick={onNext}>{after ? `Làm tiếp: ${after}` : 'Bài tập cuối: trộn lại cho nhớ'}<ArrowRight size={15} /></button>
      <button type="button" className="btn btn-soft" onClick={onRest}>Nghỉ chút, lát học tiếp</button>
    </div>
  )
}

/** Mixed question: prefers the AI question just generated; if not ready, do not make the user wait. */
function Mix({ lessons, run }: { lessons: Lesson[]; run: Run }) {
  const composeMix = useAptis((s) => s.composeMix)
  const [questions, setQuestions] = useState<Question[]>()
  useEffect(() => {
    let alive = true
    const use = (fresh: Question[]) => alive && setQuestions((q) => q ?? mixDrill(lessons, fresh))
    const wait = setTimeout(() => use([]), 20_000)
    composeMix(lessons).then((items) => use(items.map((i) => aiQuestion(i))), () => use([]))
    return () => {
      alive = false
      clearTimeout(wait)
    }
  }, [])
  if (questions) return <Drill label="Trộn lại cho nhớ" questions={questions} run={run} />
  return (
    <div className={`${PAGE} text-center`}>
      <p className="flex items-center justify-center gap-2 py-4"><LoaderCircle size={15} className="animate-spin" />Globe đang trộn đề, đợi vài giây thôi.</p>
      <button type="button" className="btn btn-soft" onClick={() => setQuestions(mixDrill(lessons, []))}>Làm luôn bằng câu có sẵn</button>
    </div>
  )
}

function Finish({ lessons, again, resume }: { lessons: Lesson[]; again: () => void; resume: () => void }) {
  const { progress, today, open, act } = useAptis()
  const { ticked, finished, upcoming, withWords, wordsDone: worded } = plan(progress, today)
  const more = async () => {
    await act({ type: 'session' })
    open({ name: 'daily' })
  }
  return (
    <div className={`${PAGE} text-center`}>
      <GlobeFace mood={finished ? 'love' : 'happy'} className="mx-auto w-[160px]" />
      <p className="text-[18px] font-semibold">{finished ? 'Hôm nay học vậy là đủ rồi 🎉' : `Đã học ${ticked}/${lessons.length} chương`}</p>
      <p className="text-neutral-500">Chuỗi {streak(progress.days, today).current} ngày.{finished ? ' Mai mình học tiếp nha.' : ' Phần chưa học sẽ được học đầu tiên lần sau.'}</p>
      {withWords && <p className="rounded-2xl bg-petal p-2.5">{worded ? '✓' : '○'} 📖 {NEW_WORDS} từ{worded ? ' đã vào sổ ôn' : ' chưa học'}</p>}
      <ul className="space-y-1.5 text-left">
        {lessons.map((l) => {
          const done = l.id in progress.learned
          const topic = topicOf(l.id)
          return (
            <li key={l.id}>
              <button type="button" onClick={() => open(done ? { name: 'chapter', id: l.id } : { name: 'daily' })} disabled={!done} className="flex w-full cursor-pointer items-center gap-2.5 rounded-2xl bg-petal p-2.5 text-left disabled:cursor-default">
                {done ? <span className="grid size-5 shrink-0 place-items-center rounded-full bg-emerald-500 text-white"><Check size={13} /></span> : <Circle size={20} className="shrink-0 text-neutral-300" />}
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{topic?.emoji} {l.title}</span>
                  {topic && <span className="block text-[11px] text-neutral-500">Bài “{topic.title}” · {topic.chapters.filter((c) => c.id in progress.learned).length}/{topic.chapters.length} chương</span>}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      {!finished && <button type="button" className="btn w-full !py-3" onClick={resume}>Học tiếp phần còn lại<ArrowRight size={15} /></button>}
      {finished && upcoming.length > 0 && <button type="button" className="btn w-full !py-3" onClick={more}><Plus size={15} />Bài mới hôm nay · ~{sessionMinutes(upcoming, false)} phút</button>}
      <div className="flex justify-center gap-2">
        <button type="button" className="btn btn-soft" onClick={again}>Trộn lại lần nữa</button>
        <button type="button" className="btn btn-soft" onClick={() => open(null)}>Đóng</button>
      </div>
    </div>
  )
}

/**
 * Học bài mới: học từng bước các chương nhỏ (xen 10 từ mới), rồi mới làm bài tập ở cuối buổi:
 * mỗi chặng một lượt, xong chương nào thì tick chương đó, cuối cùng trộn lại.
 */
import { ArrowRight, Check, Circle, LoaderCircle, Plus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { lessonById, type Lesson } from '../../shared/content'
import { topicOf } from '../../shared/content/path'
import { chapterCards, mixDrill, segmentMinutes, sessionMinutes } from '../../shared/drill'
import { NEW_WORDS } from '../../shared/words'
import { plan, sessionFinished, streak, wordsDone } from '../../shared/progress'
import { aiQuestion, type Question } from '../../shared/quiz'
import { breather, gate } from '../../shared/teacher'
import { CloveFace } from '../components/CloveFace'
import type { Outcome } from '../components/Quiz'
import { Back, Bar, PAGE } from '../components/ui'
import { narrate, stopSpeaking } from '../speech'
import { useAptis } from '../store'
import { Guided } from './lesson/Guided'
import { Drill, QUICK, quickStep, type Run } from './lesson/steps'
import { WordsLearn, WordsQuiz } from './Words'

/** Một chặng của buổi: một chương, hoặc `null` là chặng từ mới. */
type Leg = string | null

type Item =
  | { kind: 'learn'; key: string; leg: number }
  | { kind: 'gate'; key: string }
  | { kind: 'drill'; key: string; leg: number }
  | { kind: 'break'; key: string; leg: number }
  | { kind: 'mix'; key: string }

// Rời buổi học giữa chừng rồi quay lại thì đúng chỗ cũ.
const places = new Map<string, string>()

function build(chapters: string[], withWords: boolean): { legs: Leg[]; items: Item[] } {
  // Chặng từ mới chen sau chương đầu cho đổi món.
  const legs: Leg[] = withWords ? [chapters[0]!, null, ...chapters.slice(1)] : chapters
  const name = (id: Leg) => id ?? 'từ'
  const items: Item[] = [
    ...legs.map((id, leg): Item => ({ kind: 'learn', key: `${name(id)}:học`, leg })),
    { kind: 'gate', key: 'gate' },
    ...legs.flatMap((id, leg): Item[] => [{ kind: 'drill', key: `${name(id)}:bài tập`, leg }, ...(id ? [{ kind: 'break' as const, key: `${id}:nghỉ`, leg }] : [])]),
    { kind: 'mix', key: 'mix' }
  ]
  return { legs, items }
}

const legName = (id: Leg) => (id === null ? `📖 ${NEW_WORDS} từ mới` : `${topicOf(id)?.emoji ?? ''} ${lessonById.get(id)!.title}`)
const legDone = (id: Leg) => {
  const { progress, today } = useAptis.getState()
  return id === null ? wordsDone(progress, today) : id in progress.learned
}

export function Daily() {
  const { progress, today, open, act, composeMix } = useAptis()
  // Danh sách chặng giữ nguyên suốt buổi, kể cả khi đã tick.
  const [session] = useState(() => useAptis.getState().progress.session!)
  const lessons = useMemo(() => session.chapters.map((id) => lessonById.get(id)!), [session])
  const { legs, items } = useMemo(() => build(session.chapters, session.round === 1), [session])
  const id = `${session.date}:${session.round}`
  const gateAt = items.findIndex((i) => i.kind === 'gate')
  const [at, setAt] = useState(() => {
    const saved = places.get(id)
    // Còn phần chưa xong thì mở lại đúng phần đó thay vì bảng tổng kết.
    if (saved === 'end' && sessionFinished(useAptis.getState().progress, useAptis.getState().today)) return items.length
    const found = items.findIndex((i) => i.key === saved)
    if (found >= 0) return found
    // Chương đã tick nghĩa là đang ở phần bài tập: mở bài tập của chương chưa xong đầu tiên.
    if (!legs.some((leg) => leg !== null && legDone(leg))) return 0
    const open = legs.findIndex((leg) => leg !== null && !legDone(leg))
    return open < 0 ? items.length : items.findIndex((i) => i.kind === 'drill' && i.leg === open)
  })
  const go = (next: number) => {
    stopSpeaking()
    places.set(id, items[next]?.key ?? 'end')
    setAt(next)
  }
  // Soạn câu trộn ngay từ đầu buổi, tới cuối là có sẵn.
  useEffect(() => {
    composeMix(lessons).catch(() => {})
  }, [id])

  const item = items[at]
  const current = item && 'leg' in item ? item.leg : null
  const chapterId = current === null ? null : legs[current]!
  const lesson = chapterId ? lessonById.get(chapterId)! : null
  const topicTitle = lesson ? topicOf(lesson.id)?.title ?? '' : `${NEW_WORDS} từ mới`
  const label = !item ? 'Tổng kết' : item.kind === 'gate' ? 'Chuẩn bị làm bài tập' : item.kind === 'mix' ? 'Bài tập cuối: trộn lại cho nhớ'
    : `${item.kind === 'learn' ? 'Học' : 'Bài tập'} · ${topicTitle}`

  /** Xong bài tập gọn của chương thì lưu và tick chương. */
  const record = async (chapter: Lesson, results: Outcome[]) => {
    const counted = results.filter((r) => r.cards.length)
    await act({ type: 'part', id: chapter.id, part: QUICK, ...(counted.length ? { correct: counted.filter((r) => r.ok).length, total: counted.length } : {}) })
    await act({ type: 'lesson', id: chapter.id, done: true, cards: chapterCards(chapter), minutes: segmentMinutes(chapter) })
  }
  const next = () => go(at + 1)
  const plain: Run = { next, record: () => {} }
  // Pill của chặng dẫn tới phần học hoặc phần bài tập, tuỳ đang ở giai đoạn nào.
  const jump = (leg: number) => go(items.findIndex((x) => (at >= gateAt && gateAt >= 0 ? x.kind === 'drill' : x.kind === 'learn') && 'leg' in x && x.leg === leg))
  const quick = lesson ? quickStep(lesson) : null

  return (
    <>
      <div className="mx-auto w-full max-w-[820px] space-y-1.5 pb-2">
        <Back onClick={() => open(null)}>{session.round > 1 ? 'Học thêm bài mới' : 'Học bài mới'}</Back>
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

      {!item ? <Finish lessons={lessons} again={() => go(items.length - 1)} />
        : item.kind === 'learn' ? <Fill key={item.key}>{lesson ? <Guided lesson={lesson} memo={`${id}:${lesson.id}`} onDone={next} /> : <WordsLearn session={id} onDone={next} />}</Fill>
          : item.kind === 'gate' ? <Gate key={item.key} onNext={next} onRest={() => (go(at + 1), open(null))} />
            : item.kind === 'mix' ? <Fill key={item.key}><Mix lessons={lessons} run={plain} /></Fill>
              : item.kind === 'drill' ? (
                <>
                  <Fill key={item.key}>
                    {lesson ? (quick?.own?.({ next, record: (results) => void record(lesson, results) }) ?? <div className={`${PAGE} text-center`}><p>Chương này chưa có bài tập.</p><button type="button" className="btn" onClick={next}>Đi tiếp</button></div>) : <WordsQuiz session={id} onDone={next} />}
                  </Fill>
                  <div className="flex justify-center pt-2"><button type="button" className="btn btn-soft !px-8 !py-2.5" onClick={next}>Bỏ qua phần này<ArrowRight size={14} /></button></div>
                </>
              ) : <Break key={item.key} lesson={lesson!} at={item.leg} after={item.leg + 1 < legs.length ? legName(legs[item.leg + 1]!) : undefined} onNext={next} onRest={() => (go(at + 1), open(null))} />}
    </>
  )
}

const Fill = ({ children }: { children: React.ReactNode }) => <div className="flex min-h-0 flex-1 flex-col">{children}</div>

/** Học xong các bước: Clove báo sắp tới bài tập cuối buổi. */
function Gate({ onNext, onRest }: { onNext: () => void; onRest: () => void }) {
  const [beat] = useState(gate)
  useEffect(() => narrate(beat), [])
  return (
    <div className={`${PAGE} text-center`}>
      <CloveFace mood={beat.face} effect={beat.effect} className="mx-auto w-[170px]" />
      <p role="status" className="rounded-2xl bg-blush px-4 py-3 leading-relaxed">{beat.text}</p>
      <button type="button" className="btn w-full !py-3" onClick={onNext}>Làm bài tập<ArrowRight size={15} /></button>
      <button type="button" className="btn btn-soft" onClick={onRest}>Nghỉ chút, lát làm tiếp</button>
    </div>
  )
}

/** Giờ nghỉ giữa hai chặng: khen, cho thấy bài đã đầy tới đâu, mời đổi sang chủ đề kế. */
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
      <CloveFace mood={beat.face} effect={beat.effect} className="mx-auto w-[170px]" />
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

/** Câu trộn: ưu tiên câu AI vừa soạn; chưa kịp thì không bắt chờ. */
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
      <p className="flex items-center justify-center gap-2 py-4"><LoaderCircle size={15} className="animate-spin" />Clove đang trộn đề, đợi vài giây thôi.</p>
      <button type="button" className="btn btn-soft" onClick={() => setQuestions(mixDrill(lessons, []))}>Làm luôn bằng câu có sẵn</button>
    </div>
  )
}

function Finish({ lessons, again }: { lessons: Lesson[]; again: () => void }) {
  const { progress, today, open, act } = useAptis()
  const { ticked, finished, upcoming, withWords, wordsDone: worded } = plan(progress, today)
  const more = async () => {
    await act({ type: 'session' })
    open({ name: 'daily' })
  }
  return (
    <div className={`${PAGE} text-center`}>
      <CloveFace mood={finished ? 'love' : 'happy'} className="mx-auto w-[160px]" />
      <p className="text-[18px] font-semibold">{finished ? 'Hôm nay học vậy là đủ rồi 🎉' : `Đã xong ${ticked}/${lessons.length} chương`}</p>
      <p className="text-neutral-500">Chuỗi {streak(progress.days, today).current} ngày.{finished ? ' Mai mình học tiếp nha.' : ' Phần chưa xong vẫn đợi bạn.'}</p>
      {withWords && <p className="rounded-2xl bg-petal p-2.5">{worded ? '✓' : '○'} 📖 {NEW_WORDS} từ mới{worded ? ' đã vào sổ ôn' : ' chưa học'}</p>}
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
      {finished && upcoming.length > 0 && <button type="button" className="btn w-full !py-3" onClick={more}><Plus size={15} />Bài mới hôm nay · ~{sessionMinutes(upcoming, false)} phút</button>}
      <div className="flex justify-center gap-2">
        <button type="button" className="btn btn-soft" onClick={again}>Trộn lại lần nữa</button>
        <button type="button" className="btn btn-soft" onClick={() => open(null)}>Đóng</button>
      </div>
    </div>
  )
}

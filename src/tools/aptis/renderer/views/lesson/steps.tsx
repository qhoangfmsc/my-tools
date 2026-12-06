/** Các phần của một chương: học → nói theo → luyện từ → luyện câu → bài tập → câu mới → nói, viết. */
import { ChevronLeft, ChevronRight, ExternalLink, LoaderCircle, MessageCircle } from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { errorText } from '../../../../../core/renderer/store'
import type { ReviewItem } from '../../../shared/api'
import { lessonById, LESSONS, type Lesson, type Practical, type Voa } from '../../../shared/content'
import { chapterCards, lessonDrill, quickDrill, repeat } from '../../../shared/drill'
import { aiQuestion, shuffle, type Question } from '../../../shared/quiz'
import { familiesOf, lessonWords, variantsOf } from '../../../shared/vocab'
import { Practice, type Outcome } from '../../components/Quiz'
import { PAGE, Say } from '../../components/ui'
import { SayBack, SpokenAnswer } from '../../components/Voice'
import { WritingBox } from '../../components/WritingBox'
import { dialogue } from '../../speech'
import { useAptis } from '../../store'
import { WordCard } from '../WordCard'
import { Guided } from './Guided'
import { Families, Pairs, PlayAll, Script } from './parts'
import { Reading } from './Reading'

/** `record` lưu phần ngay khi làm xong; `next` đi sang phần kế. */
export interface Run { next: () => void; record: (results: Outcome[]) => void }

export interface Step {
  title: string
  /** Phần bài tập tự cuộn và tự có nút đi tiếp. */
  own?: (run: Run) => ReactNode
  body?: () => ReactNode
  /** Không tính khi xét chương đã học. */
  optional?: boolean
  /** Phần học có thẻ và nút đi tiếp riêng. */
  guided?: boolean
}

/** Mỗi lần một câu, tự bấm sang câu kế. */
function Carousel({ items }: { items: { key: string; node: ReactNode }[] }) {
  const [at, setAt] = useState(0)
  return (
    <div className="space-y-2">
      <div key={items[at]!.key}>{items[at]!.node}</div>
      <div className="flex items-center justify-between">
        <button type="button" className="btn btn-soft" disabled={!at} onClick={() => setAt(at - 1)}><ChevronLeft size={14} />Câu trước</button>
        <span className="text-[12px] text-neutral-500">{at + 1}/{items.length}</span>
        <button type="button" className="btn btn-soft" disabled={at === items.length - 1} onClick={() => setAt(at + 1)}>Câu sau<ChevronRight size={14} /></button>
      </div>
    </div>
  )
}

const shadow = (list: [string, string?][]) => <Carousel items={list.map(([en, vi]) => ({ key: en, node: <SayBack text={en} vi={vi} /> }))} />

function TalkButton({ title, hints }: { title: string; hints: string[] }) {
  const open = useAptis((s) => s.open)
  return <button type="button" className="btn btn-soft w-full !py-2.5" onClick={() => open({ name: 'talk', topic: { title, hints } })}><MessageCircle size={14} />Trò chuyện tự do với Clove về chủ đề này</button>
}

/** Một lượt luyện liền mạch: đúng tự sang câu, sai thì hỏi lại. */
export function Drill({ label, questions, run }: { label: string; questions: Question[]; run: Run }) {
  const open = useAptis((s) => s.open)
  return <Practice flow session={{ kind: 'practice', label, questions }} onExit={() => open(null)} onDone={run.next} onFinished={run.record} />
}

/** Câu AI soạn tương tự chương vừa học; không có AI thì luyện thêm một lượt bằng đề trên máy. */
function Fresh({ lesson, run }: { lesson: Lesson; run: Run }) {
  const composePractice = useAptis((s) => s.composePractice)
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<{ items?: ReviewItem[]; error?: string; local?: boolean }>({})
  useEffect(() => {
    let alive = true
    setState({})
    composePractice(lesson).then(
      (items) => alive && setState((s) => (s.local ? s : { items })),
      (error) => alive && setState((s) => (s.local ? s : { error: errorText(error) }))
    )
    return () => {
      alive = false
    }
  }, [attempt])
  const questions = useMemo(() => {
    if (state.local || (state.items && !state.items.length)) return repeat(shuffle(chapterCards(lesson)).slice(0, 10), 1)
    return state.items?.map((item) => aiQuestion(item))
  }, [state])
  if (questions) return <Drill label={`${lesson.title} · ${state.local ? 'luyện thêm' : 'câu mới'}`} questions={questions} run={run} />
  return (
    <div className={`${PAGE} text-center`}>
      {state.error
        ? <p className="rounded-2xl bg-amber-50 p-3 text-amber-800">Chưa soạn được câu mới: {state.error}</p>
        : <p className="flex items-center justify-center gap-2 py-4"><LoaderCircle size={15} className="animate-spin" />Clove đang soạn câu mới giống bài vừa học, thường mất khoảng 1 phút.</p>}
      <div className="flex justify-center gap-2">
        {state.error && <button type="button" className="btn" onClick={() => setAttempt(attempt + 1)}>Thử lại</button>}
        <button type="button" className="btn btn-soft" onClick={() => setState({ local: true })}>Không đợi, luyện thêm bằng đề có sẵn</button>
      </div>
    </div>
  )
}

/** Ba lượt luyện rồi tới câu mới; phần nào không có thẻ thì bỏ. */
function practiceSteps(lesson: Lesson): Step[] {
  const drill = lessonDrill(lesson)
  const parts: [string, Question[]][] = [['Luyện từ', drill.words], ['Luyện câu', drill.sentences], ['Bài tập', drill.mixed]]
  const steps: Step[] = parts.filter(([, q]) => q.length).map(([title, questions]) => ({ title, own: (run) => <Drill label={`${lesson.title} · ${title}`} questions={questions} run={run} /> }))
  if (chapterCards(lesson).length) steps.push({ title: 'Câu mới', optional: true, own: (run) => <Fresh lesson={lesson} run={run} /> })
  return steps
}

/** Từ đáng học rút ra từ hội thoại và câu mẫu của bài. */
function wordSteps(lesson: Lesson): Step[] {
  const list = lessonWords(lesson)
  return list.length ? [{ title: 'Từ vựng', body: () => <><p className="text-neutral-500">Những từ đáng nhớ trong bài. Nghe, đọc to cả họ từ, lát nữa luyện lại nhiều lần.</p>{list.map((w) => <WordCard key={w.w} word={w} />)}</> }] : []
}

const guided = (lesson: Lesson): Step => ({
  title: LEARNED, guided: true,
  own: (run) => <Guided lesson={lesson} memo={lesson.id} doneLabel="Xong phần học, sang bài tập" onDone={() => (run.record([]), run.next())} />
})

function chapterSteps(lesson: Lesson): Step[] {
  return [
    guided(lesson),
    ...practiceSteps(lesson),
    {
      title: 'Nói', body: () => (
        <>
          <p className="text-neutral-500">Bấm loa nghe câu hỏi, trả lời bằng ý của bạn, càng đủ câu càng tốt.</p>
          <Carousel items={lesson.talk!.map(([q, sample]) => ({ key: q, node: <SpokenAnswer question={q} sample={sample} seconds={40} label={`Nói · ${lesson.title}`} /> }))} />
          <TalkButton title={lesson.title} hints={(lesson.examples ?? []).map((e) => e[0])} />
        </>
      )
    },
    { title: 'Viết', body: () => <WritingBox id={`${lesson.id}:write`} label={`Viết · ${lesson.title}`} question={lesson.writing!.task} model={lesson.writing!.model} range={[lesson.writing!.min, lesson.writing!.max]} rows={6} /> }
  ]
}

function unitSteps(lesson: Lesson, unit: Practical): Step[] {
  const talkHints = [...unit.talk.map((t) => t[0]), ...unit.phrases.slice(0, 8).map((p) => p[0])]
  const related = unit.voa.flatMap((n) => LESSONS.find((l) => l.voa?.n === n) ?? [])
  return [
    guided(lesson),
    ...practiceSteps(lesson),
    { title: 'Viết', body: () => <WritingBox id={`${lesson.id}:write`} label={`Viết · ${lesson.title}`} question={unit.writing.task} model={unit.writing.model} range={[unit.writing.min, unit.writing.max]} rows={6} /> },
    {
      title: 'Nói', body: () => (
        <>
          <p className="text-neutral-500">Bấm loa nghe câu hỏi, trả lời bằng ý của bạn. Nói 2–3 câu càng tốt.</p>
          <Carousel items={unit.talk.map(([q, sample]) => ({ key: q, node: <SpokenAnswer question={q} sample={sample} seconds={40} label={`Nói · ${lesson.title}`} /> }))} />
          <TalkButton title={lesson.title} hints={talkHints} />
          {related.length > 0 && <Related lessons={related} />}
        </>
      )
    }
  ]
}

function Related({ lessons }: { lessons: Lesson[] }) {
  const open = useAptis((s) => s.open)
  return (
    <>
      <h2>Cùng chủ đề trong giáo trình VOA</h2>
      {lessons.map((l) => <button key={l.id} type="button" className="chip mr-1.5" onClick={() => open({ name: 'lesson', id: l.id })}>{l.title}</button>)}
    </>
  )
}

function Video({ src, title }: { src: string; title: string }) {
  if (!src) return null
  return <figure className="space-y-1"><figcaption className="text-[12px] font-medium">{title}</figcaption><video controls preload="none" src={src} className="mx-auto aspect-video w-full max-w-[560px] rounded-2xl bg-black" /></figure>
}

function VoaNotes({ voa }: { voa: Voa }) {
  return (
    <>
      {voa.notes.length > 0 && <><h2>Từ mới trong bài</h2><ul className="panel">{voa.notes.map(([w, m]) => <li key={w} className="flex items-start gap-1"><Say text={w} /><span className="pt-1 select-text"><b>{w}</b> — {m}</span></li>)}</ul></>}
      <p className="text-[11px] text-neutral-500">Nguồn: VOA Learning English, Let’s Learn English – Level 1, bài {voa.n}. <a className="inline-flex items-center gap-0.5 text-brand underline" href={voa.url} target="_blank" rel="noreferrer">Trang bài học (có tài liệu và quiz gốc)<ExternalLink size={10} /></a></p>
    </>
  )
}

function voaSteps(lesson: Lesson, voa: Voa): Step[] {
  const spoken = voa.lines.filter(([who]) => who)
  const sayable = spoken.filter(([, t]) => { const n = t.split(' ').length; return n >= 4 && n <= 14 }).slice(0, 10)
  const topic = voa.title.replace(/[!?.]+$/, '')
  return [
    {
      title: 'Nghe', body: () => (
        <>
          <p className="text-neutral-500">Xem video hoặc nghe 2 lần, đoán ý chính trước khi đọc lời thoại. Cần có mạng.</p>
          <Video src={voa.video} title="Hội thoại (video của VOA)" />
          <audio controls preload="none" src={voa.audio} className="h-9 w-full" />
          <p className="text-[12px] text-neutral-500">Không có mạng? Nghe bằng giọng máy:</p>
          <PlayAll lines={dialogue(spoken)} label="Đọc lời thoại" />
        </>
      )
    },
    {
      title: 'Lời thoại', body: () => (
        <>
          <Script lines={voa.lines} />
          <VoaNotes voa={voa} />
        </>
      )
    },
    ...wordSteps(lesson),
    ...(sayable.length ? [{ title: 'Nói theo', body: () => <>{shadow(sayable.map(([, t]) => [t]))}<Video src={voa.pronunciation} title="Luyện phát âm (VOA)" /></> }] : []),
    ...practiceSteps(lesson),
    {
      title: 'Viết', body: () => <WritingBox id={`${lesson.id}:write`} label={`Viết · ${lesson.title}`} range={[30, 80]} rows={5}
        question={`Viết 4–6 câu tiếng Anh về chủ đề của bài “${topic}” theo chính trải nghiệm của bạn, dùng ít nhất hai mẫu câu trong lời thoại.`} />
    },
    {
      title: 'Nói', body: () => (
        <>
          <Video src={voa.speaking} title="Luyện nói theo giáo viên (VOA)" />
          <SpokenAnswer question={`Talk about this lesson: what happens in "${topic}"?`} seconds={60} label={`Nói · ${lesson.title}`} />
          <TalkButton title={topic} hints={spoken.slice(0, 10).map(([, t]) => t.slice(0, 280))} />
        </>
      )
    }
  ]
}

function coreSteps(lesson: Lesson): Step[] {
  const sample = [...(lesson.examples ?? []).map((e) => e[0]), ...(lesson.words ?? []).map((w) => w.ex), ...(lesson.families ?? []).map((f) => f.gap.sentence.replace('___', f.gap.answer))].slice(0, 8)
  return [
    guided(lesson),
    ...practiceSteps(lesson),
    ...(['grammar', 'vocab', 'family', 'talk'].includes(lesson.cat) ? [{
      title: 'Viết', body: () => <WritingBox id={`${lesson.id}:write`} label={`Viết · ${lesson.title}`} range={[15, 60]} rows={4}
        question={`Tự viết 3–5 câu về chính bạn, dùng kiến thức của bài “${lesson.title}”.`} model={sample.slice(0, 4).join(' ') || undefined} />
    }] : [])
  ]
}

export const QUICK = 'Luyện nhanh'
export const LEARNED = 'Học từng bước'
/** Bài tập gọn ở cuối buổi của một chương: làm xong là chương được tick. */
export const quickStep = (lesson: Lesson): Step | null => {
  const questions = quickDrill(lesson)
  return questions.length ? { title: QUICK, own: (run: Run) => <Drill label={`${lesson.title} · ${QUICK}`} questions={questions} run={run} /> } : null
}

export function stepsOf(id: string): Step[] {
  const lesson = lessonById.get(id)!
  return lesson.frames ? chapterSteps(lesson) : lesson.unit ? unitSteps(lesson, lesson.unit) : lesson.voa ? voaSteps(lesson, lesson.voa) : coreSteps(lesson)
}

const Writing = ({ task, model }: { task: string; model: string }) => (
  <>
    <h2>Đề viết và bài mẫu</h2>
    <div className="panel space-y-1.5 select-text"><p className="font-medium">{task}</p><p className="text-neutral-600">{model}</p></div>
  </>
)

/** Toàn bộ nội dung một bài để xem lại, không có bài tập. */
export function Overview({ lesson }: { lesson: Lesson }) {
  const { frames, unit, voa } = lesson
  const families = frames ? familiesOf(lesson) : []
  const extra = lessonWords(lesson).map((w) => [w.w, w.v ?? w.d ?? ''] as [string, string])
  return (
    <>
      {!unit && !voa && <Reading lesson={lesson} />}
      {families.length > 0 && <Families families={families} />}
      {frames && (
        <>
          <h2>Mẫu câu</h2>
          {frames.map((f) => <Pairs key={f.en} list={variantsOf(f).map((v) => [v.en, v.vi] as [string, string])} />)}
        </>
      )}
      {lesson.reading && <><h2>Bài đọc</h2><div className="flex items-start gap-1 rounded-[20px] bg-petal p-3"><Say text={lesson.reading.text} slow /><p className="pt-1 leading-relaxed select-text">{lesson.reading.text}</p></div></>}
      {lesson.talk && <><h2>Câu hỏi nói và trả lời mẫu</h2><Pairs list={lesson.talk} /></>}
      {lesson.writing && <Writing task={lesson.writing.task} model={lesson.writing.model} />}
      {unit && (
        <>
          <h2>Câu cần thuộc</h2>
          <Pairs list={unit.phrases} />
          <h2>Bài nói mẫu</h2>
          <Pairs list={unit.model} />
          <h2>Hội thoại</h2>
          <Script lines={unit.dialogue} />
          <h2>Câu hỏi nói và trả lời mẫu</h2>
          <Pairs list={unit.talk} />
          <Writing task={unit.writing.task} model={unit.writing.model} />
        </>
      )}
      {voa && <><h2>Lời thoại</h2><Script lines={voa.lines} /><VoaNotes voa={voa} /></>}
      {extra.length > 0 && <><h2>Từ đáng nhớ trong bài</h2><Pairs list={extra} /></>}
    </>
  )
}

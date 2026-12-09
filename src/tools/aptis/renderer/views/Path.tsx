/** The Path is the study book: what was learned by day, and all lessons and chapters with their content. Daily study is on the Learn screen. */
import { Check, ChevronDown, ChevronRight, Circle, CircleDot } from 'lucide-react'
import { useState } from 'react'
import { lessonById, STAGES, type Lesson } from '../../shared/content'
import { PATH, TOPICS, topicOf, type PathTopic } from '../../shared/content/path'
import { lessonEmoji } from '../../shared/content/shelves'
import { chapterScore, plan, statusOf, type Progress, type Status } from '../../shared/progress'
import { Bar, PAGE } from '../components/ui'
import { useAptis } from '../store'
import { Badge, shortDate } from './status'
import { WordBook } from './WordBook'

type Mode = 'log' | 'all' | 'words'
// Open a chapter and come back and you are still where you were looking.
const remembered: { mode?: Mode; topic?: string } = {}

const topicStatus = (progress: Progress, topic: PathTopic): Status => {
  const all = topic.chapters.map((c) => statusOf(progress, c.id))
  return all.every((s) => s === 'done') ? 'done' : all.some((s) => s !== 'new') ? 'doing' : 'new'
}

function Row({ lesson, title, detail, status, marked }: { lesson: Lesson; title: string; detail: string; status: Status; marked?: boolean }) {
  const open = useAptis((s) => s.open)
  return (
    <button type="button" onClick={() => open({ name: 'chapter', id: lesson.id })}
      className={`flex w-full cursor-pointer items-center gap-2.5 rounded-2xl bg-white p-2.5 text-left hover:bg-blush ${marked ? 'ring-2 ring-brand' : ''}`}>
      {status === 'done' ? <span className="grid size-5 shrink-0 place-items-center rounded-full bg-emerald-500 text-white"><Check size={13} /></span>
        : status === 'doing' ? <CircleDot size={20} className="shrink-0 text-amber-600" /> : <Circle size={20} className="shrink-0 text-neutral-300" />}
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{title}</span>
        {detail && <span className="block truncate text-[11px] text-neutral-500">{detail}</span>}
      </span>
      <ChevronRight size={15} className="shrink-0 text-neutral-400" />
    </button>
  )
}

const scoreText = (progress: Progress, id: string) => {
  const score = chapterScore(progress, id)
  return score === null ? '' : `đúng ${Math.round(score * 100)}%`
}
const join = (...parts: string[]) => parts.filter(Boolean).join(' · ')

/** Journal: every lesson learned, including self-study and the VOA course, newest day on top. */
function Log() {
  const { progress, today, go } = useAptis()
  const row = (lesson: Lesson, status: Status, extra: string) => (
    <Row key={lesson.id} lesson={lesson} status={status} title={`${lessonEmoji(lesson)} ${lesson.title}`}
      detail={join(topicOf(lesson.id)?.title ?? (lesson.voa ? 'Giáo trình VOA' : ''), extra, scoreText(progress, lesson.id))} />
  )
  const doing = Object.keys(progress.parts).flatMap((id) => (statusOf(progress, id) === 'doing' ? lessonById.get(id) ?? [] : []))
  const byDay = new Map<string, Lesson[]>()
  for (const [id, day] of Object.entries(progress.learned)) {
    const lesson = lessonById.get(id)
    if (lesson) byDay.set(day, [...(byDay.get(day) ?? []), lesson])
  }
  const days = [...byDay.keys()].sort().reverse()
  if (!days.length && !doing.length) {
    return (
      <div className="space-y-2 py-6 text-center">
        <p className="text-neutral-500">Chưa có chương nào trong sổ. Bài học đầu tiên đang đợi ở màn Học.</p>
        <button type="button" className="btn" onClick={() => go('home')}>Về màn Học</button>
      </div>
    )
  }
  return (
    <>
      {doing.length > 0 && <section className="space-y-1.5 rounded-[20px] bg-petal p-3"><h2>Đang học dở</h2>{doing.map((l) => row(l, 'doing', `đã làm ${progress.parts[l.id]!.length} phần`))}</section>}
      {days.map((day) => (
        <section key={day} className="space-y-1.5 rounded-[20px] bg-petal p-3">
          <h2>{shortDate(day, today)} · {byDay.get(day)!.length} chương{progress.days[day]?.words ? ` · ${progress.days[day].words} từ mới` : ''}</h2>
          {byDay.get(day)!.map((l) => row(l, 'done', ''))}
        </section>
      ))}
    </>
  )
}

/** Table of contents: 30 lessons and every chapter, each with its own flag. */
function Contents() {
  const { progress, today } = useAptis()
  const coming = plan(progress, today).chapters.filter((c) => !(c.id in progress.learned))
  const [shown, setShown] = useState(() => remembered.topic ?? (coming[0] && topicOf(coming[0].id)?.id) ?? '')
  const show = (id: string) => {
    remembered.topic = id
    setShown(id)
  }
  return (
    <>
      {STAGES.map((stage) => (
        <section key={stage.id} className="space-y-1.5">
          <h2>{stage.label} · {stage.hint}</h2>
          {TOPICS.filter((t) => t.level === stage.id).map((topic) => {
            const done = topic.chapters.filter((c) => c.id in progress.learned).length
            const expanded = shown === topic.id
            return (
              <div key={topic.id} className="rounded-[20px] bg-petal">
                <button type="button" aria-expanded={expanded} onClick={() => show(expanded ? '' : topic.id)} className="flex w-full cursor-pointer items-center gap-3 p-3 text-left">
                  <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-white text-[20px]">{topic.emoji}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold">Bài {TOPICS.indexOf(topic) + 1}. {topic.title}</span>
                    <span className="block text-[11px] text-neutral-500">{done}/{topic.chapters.length} chương</span>
                  </span>
                  <Badge status={topicStatus(progress, topic)} />
                  <ChevronDown size={15} className={`shrink-0 text-neutral-400 transition ${expanded ? 'rotate-180' : ''}`} />
                </button>
                {expanded && (
                  <div className="space-y-1 px-3 pb-3">
                    <p className="text-[12px] text-neutral-600">{topic.goal}</p>
                    {topic.chapters.map((chapter, i) => {
                      const status = statusOf(progress, chapter.id)
                      const state = status === 'done' ? `Đã học · ${shortDate(progress.learned[chapter.id]!, today).toLowerCase()}`
                        : status === 'doing' ? `Đang học · đã làm ${progress.parts[chapter.id]!.length} phần` : 'Chưa học'
                      const queued = coming.includes(chapter)
                      return <Row key={chapter.id} lesson={chapter} status={status} marked={queued} title={`Chương ${i + 1}. ${chapter.title}`}
                        detail={join(state, scoreText(progress, chapter.id), queued ? 'sắp học ở màn Học' : '')} />
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </section>
      ))}
    </>
  )
}

export function Path() {
  const progress = useAptis((s) => s.progress)
  const learned = PATH.filter((l) => l.id in progress.learned).length
  const topics = TOPICS.filter((t) => topicStatus(progress, t) === 'done').length
  const [mode, setMode] = useState<Mode>(() => remembered.mode ?? (Object.keys(progress.learned).length ? 'log' : 'all'))
  const tab = (id: Mode, label: string) => (
    <button type="button" aria-pressed={mode === id} className={`chip flex-1 !py-1.5 ${mode === id ? 'chip-on' : ''}`} onClick={() => setMode((remembered.mode = id))}>{label}</button>
  )
  return (
    <div className={PAGE}>
      <div className="space-y-2 rounded-[22px] bg-gradient-to-b from-blush to-petal p-4">
        <p className="text-[15px] font-semibold">Đã học {learned}/{PATH.length} chương · xong {topics}/{TOPICS.length} bài</p>
        <Bar value={learned} max={PATH.length} label="Lộ trình đã đi" />
        <div className="flex gap-1.5">{tab('log', 'Đã học')}{tab('all', 'Toàn bộ bài')}{tab('words', 'Từ vựng')}</div>
      </div>
      {mode === 'log' ? <Log /> : mode === 'words' ? <WordBook /> : <Contents />}
    </div>
  )
}

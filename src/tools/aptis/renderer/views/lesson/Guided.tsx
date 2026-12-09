/** Step-by-step study: one thing per screen, with a "your task" line saying exactly what to do. No graded questions while studying. */
import { ArrowRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { Lesson } from '../../../shared/content'
import { topicOf } from '../../../shared/content/path'
import { guidePlan, type Show } from '../../../shared/guide'
import type { Member } from '../../../shared/vocab'
import { Bar, PAGE, Rich, Say, TimeAxis } from '../../components/ui'
import { SayBack } from '../../components/Voice'
import { dialogue, stopSpeaking } from '../../speech'
import { WordCard } from '../WordCard'
import { Pairs, PlayAll, Pattern, Script } from './parts'
import { posTone, Rows, Tree, WordGrid } from './Reading'

// Leaving the lesson midway and coming back lands on the card being viewed.
const places = new Map<string, number>()

/** `start` and `onStep`: the saved step and where to save a new step, so quitting midway still lets study resume at the same place. */
export function Guided({ lesson, memo, onDone, doneLabel = 'Xong phần học', start, onStep }: { lesson: Lesson; memo: string; onDone: () => void; doneLabel?: string; start?: number; onStep?: (at: number) => void }) {
  const specs = useMemo(() => guidePlan(lesson), [lesson])
  const [at, setAt] = useState(() => Math.min(places.get(memo) ?? start ?? 0, specs.length - 1))
  const spec = specs[at]!
  const last = at === specs.length - 1
  const go = (next: number) => {
    stopSpeaking()
    places.set(memo, next)
    onStep?.(next)
    setAt(next)
  }
  return (
    <>
      <div key={at} className={PAGE}>
        <div className="space-y-1">
          <p className="flex justify-between text-[12px] text-neutral-500"><span>Bước {at + 1}/{specs.length}</span><span>{lesson.title}</span></p>
          <Bar value={at + 1} max={specs.length} label="Các bước học" />
        </div>
        <p className="text-[20px] leading-tight font-semibold">{spec.title}</p>
        <p className="rounded-2xl bg-blush px-4 py-3 text-[14px] leading-relaxed font-medium">👉 {spec.todo}</p>
        <Body show={spec.show} lesson={lesson} />
      </div>
      <div className="flex justify-center gap-2 pt-2">
        {at > 0 && <button type="button" className="btn btn-soft !px-4 !py-2.5" onClick={() => go(at - 1)}>Lùi</button>}
        <button type="button" className="btn !px-8 !py-2.5" onClick={() => (last ? (places.delete(memo), onDone()) : go(at + 1))}>{last ? doneLabel : 'Tiếp'}<ArrowRight size={14} /></button>
      </div>
    </>
  )
}

function Body({ show, lesson }: { show: Show; lesson: Lesson }) {
  switch (show.kind) {
    case 'intro':
      return (
        <div className="space-y-2 text-center">
          <p className="text-[48px] leading-none">{topicOf(lesson.id)?.emoji}</p>
          <p className="text-[12px] text-neutral-500">Mục tiêu của bài</p>
          <p className="rounded-[20px] bg-petal p-4 text-[17px] leading-relaxed font-semibold">{show.goal}</p>
          <p className="pt-1 text-[12px] text-neutral-500">Các bước hôm nay</p>
          <ol className="flex flex-wrap justify-center gap-1.5">
            {show.steps.map((step, i) => <li key={step} className="rounded-full bg-blush px-3 py-1 text-[12.5px] font-medium">{i + 1}. {step}</li>)}
            <li className="rounded-full bg-brand px-3 py-1 text-[12.5px] font-medium text-white">Cuối cùng: bài tập</li>
          </ol>
        </div>
      )
    case 'notes':
      return <ul className="panel list-disc space-y-1.5 !pl-7 text-[15px] leading-relaxed select-text">{show.notes.map((n) => <li key={n}><Rich text={n} /></li>)}</ul>
    case 'timeline':
      return <TimeAxis items={show.items} />
    case 'rows':
      return <Rows rows={show.rows} hidden={false} compact={show.compact} />
    case 'sentences':
      return <Pairs list={show.list} />
    case 'mistakes':
      return (
        <div className="space-y-1.5">
          {show.list.map(([wrong, right]) => (
            <p key={wrong} className="rounded-2xl bg-petal px-3 py-2.5 text-[15px] select-text"><span className="text-rose-600 line-through">{wrong}</span> → <span className="font-medium text-emerald-700">{right}</span></p>
          ))}
        </div>
      )
    case 'words':
      return <WordGrid words={show.list} hidden={false} />
    case 'tree':
      return <div className="grid gap-2">{show.list.map((f) => <Tree key={f.base} family={f} />)}</div>
    case 'members':
      return <div className="grid gap-2">{show.list.map((members) => <Members key={members[0]!.word} members={members} />)}</div>
    case 'frame':
      return <Pattern {...show.frame} />
    case 'dialogue':
      return (
        <>
          <PlayAll lines={dialogue(show.lines)} label="Nghe hội thoại" />
          <Script lines={show.lines} />
        </>
      )
    case 'passage':
      return <div className="flex items-start gap-1 rounded-[20px] bg-petal p-3"><Say text={show.text} slow size={18} /><p className="pt-1 text-[15px] leading-relaxed select-text">{show.text}</p></div>
    case 'vocab':
      return <>{show.list.map((w) => <WordCard key={w.w} word={w} />)}</>
    case 'try':
      return <Try {...show} />
    case 'say':
      return <>{show.list.map(([en, vi]) => <SayBack key={en} text={en} vi={vi} />)}</>
    case 'recap':
      return (
        <ul className="space-y-1.5">
          {show.list.map(([en, vi]) => (
            <li key={en} className="flex items-center gap-1.5 rounded-2xl bg-petal px-3 py-2"><Say text={en} slow /><span className="font-medium select-text">{en}</span>{vi && <span className="ml-auto text-right text-[12px] text-neutral-500">{vi}</span>}</li>
          ))}
        </ul>
      )
  }
}

function Members({ members }: { members: Member[] }) {
  return (
    <ul className="space-y-1.5 rounded-[20px] bg-petal p-3">
      {members.map((m) => (
        <li key={m.word + m.pos} className="flex items-center gap-1.5">
          <Say text={m.word} />
          <span className={`w-9 shrink-0 rounded-md text-center text-[10px] font-semibold ${posTone(m.pos)}`}>{m.pos}</span>
          <span className="shrink-0 font-medium select-text">{m.word}</span>
          <span className="truncate text-[12px] text-neutral-500">{m.vi}</span>
        </li>
      ))}
    </ul>
  )
}

/** Say it yourself first, then look at the model sentence to compare. */
function Try({ prompt, listen, sample, say }: { prompt: string; listen?: string; sample: string; say: string }) {
  const [shown, setShown] = useState(false)
  return (
    <div className="space-y-3">
      <div className="flex items-start gap-1.5 rounded-[20px] bg-petal p-4 text-[16px] leading-relaxed">
        {listen && <Say text={listen} slow size={18} />}<p className="pt-1 select-text">{prompt}</p>
      </div>
      {shown
        ? <div className="flex items-start gap-1 rounded-[20px] bg-emerald-50 p-4"><Say text={say} slow size={18} /><p className="pt-1 text-[16px] font-semibold select-text">{sample}</p></div>
        : <button type="button" className="btn btn-soft w-full !py-3" onClick={() => setShown(true)}>Xem câu mẫu</button>}
    </div>
  )
}

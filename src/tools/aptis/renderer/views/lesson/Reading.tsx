/** The "study" part of foundation, grammar, vocabulary and word-family lessons. */
import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import type { Family, Lesson, Row, Word } from '../../../shared/content'
import { Rich, Say, TimeAxis } from '../../components/ui'
import { speak } from '../../speech'

export function Reading({ lesson }: { lesson: Lesson }) {
  const [hidden, setHidden] = useState(false)
  return (
    <>
      {lesson.notes && <ul className="panel list-disc !pl-7 leading-relaxed select-text">{lesson.notes.map((n) => <li key={n}><Rich text={n} /></li>)}</ul>}
      {lesson.timeline && <TimeAxis items={lesson.timeline} />}
      {lesson.mistakes && (
        <>
          <h2>Lỗi người Việt hay mắc</h2>
          {lesson.mistakes.map(([wrong, right]) => (
            <p key={wrong} className="rounded-2xl bg-petal px-3 py-2 select-text"><span className="text-rose-600 line-through">{wrong}</span> → <span className="font-medium text-emerald-700">{right}</span></p>
          ))}
        </>
      )}
      {lesson.examples && (
        <>
          <h2>Ví dụ</h2>
          {lesson.examples.map(([en, vi]) => (
            <div key={en} className="flex items-start gap-1 rounded-2xl bg-petal p-2">
              <Say text={en} slow /><p className="pt-1 select-text"><span className="font-medium">{en}</span><span className="block text-[12px] text-neutral-500">{vi}</span></p>
            </div>
          ))}
        </>
      )}
      {(lesson.rows || lesson.words) && (
        <div className="flex items-center justify-between gap-2">
          <h2>Bấm để nghe, đọc to theo</h2>
          <button type="button" className={`chip inline-flex items-center gap-1 ${hidden ? 'chip-on' : ''}`} onClick={() => setHidden(!hidden)}>
            {hidden ? <EyeOff size={12} /> : <Eye size={12} />}{hidden ? 'Đang che, tự nhớ lại' : 'Che nghĩa'}
          </button>
        </div>
      )}
      {lesson.rows && <Rows rows={lesson.rows} hidden={hidden} compact={lesson.rowQuiz !== 'pairs' && lesson.rows.every((row) => row.say.length < 30)} />}
      {lesson.words && <WordGrid words={lesson.words} hidden={hidden} />}
      {lesson.families && (
        <>
          <h2>Cây họ từ</h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-2">{lesson.families.map((f) => <Tree key={f.base} family={f} />)}</div>
        </>
      )}
    </>
  )
}

const veil = (hidden: boolean) => (hidden ? 'rounded bg-black/10 !text-transparent group-hover:bg-transparent group-hover:!text-neutral-500' : '')

export function Rows({ rows, hidden, compact }: { rows: Row[]; hidden: boolean; compact: boolean }) {
  return (
    <div className={`grid gap-1.5 ${compact ? 'grid-cols-[repeat(auto-fill,minmax(120px,1fr))]' : 'grid-cols-[repeat(auto-fill,minmax(250px,1fr))]'}`}>
      {rows.map((row) => (
        <button key={row.label} type="button" onClick={() => speak(row.say)} className={`group cursor-pointer rounded-2xl bg-petal p-2.5 transition hover:bg-blush ${compact ? 'text-center' : 'text-left'}`}>
          <span className={`block font-semibold ${compact ? 'text-[18px]' : ''}`}>{row.label}</span>
          {/* Numbers, times and prices must show how to read them. */}
          {(compact || /\d/.test(row.label)) && row.say.toLowerCase() !== row.label.toLowerCase() && !/^\w \w$/.test(row.label) && <span className={`block text-[12px] text-brand ${veil(hidden)}`}>{row.say}</span>}
          {row.note && <span className={`block text-[12px] text-neutral-500 ${veil(hidden)}`}>{row.note}</span>}
        </button>
      ))}
    </div>
  )
}

export function WordGrid({ words, hidden }: { words: Word[]; hidden: boolean }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-1.5">
      {words.map((w) => (
        <button key={w.en} type="button" onClick={() => speak(`${w.en}. ${w.ex}`)} className="group flex cursor-pointer flex-col items-center gap-0.5 rounded-[20px] bg-petal p-3 text-center transition hover:bg-blush">
          <span className="text-[40px] leading-tight">{w.emoji}</span>
          <span className="text-[15px] font-semibold">{w.en}</span>
          <span className={`text-[12px] text-neutral-500 ${veil(hidden)}`}>{w.vi}</span>
          <span className="text-[11px] leading-snug text-neutral-500 italic">{w.ex}</span>
        </button>
      ))}
    </div>
  )
}

const POS: Record<string, string> = {
  n: 'bg-blue-100 text-blue-900', v: 'bg-emerald-100 text-emerald-900', adj: 'bg-amber-100 text-amber-900', adv: 'bg-violet-100 text-violet-900'
}
export const posTone = (pos: string) => POS[pos] ?? 'bg-white'

export function Tree({ family }: { family: Family }) {
  return (
    <div className="rounded-[20px] bg-petal p-3">
      <div className="flex items-center gap-2">
        <span className="text-[34px]">{family.emoji}</span>
        <p className="mr-auto"><span className="block text-[15px] font-semibold">{family.base}</span><span className="text-[12px] text-neutral-500">{family.vi}</span></p>
        <Say text={family.forms.map((f) => f.word).join('. ')} />
      </div>
      <ul className="mt-1.5 ml-4 space-y-1 border-l-2 border-black/10 pl-3">
        {family.forms.map((f) => (
          <li key={f.pos + f.word} className="relative flex items-center gap-1.5 before:absolute before:-left-3 before:w-2.5 before:border-t-2 before:border-black/10">
            <span className={`w-9 rounded-md text-center text-[10px] font-semibold ${posTone(f.pos)}`}>{f.pos}</span>
            <span className="font-medium select-text">{f.word}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[12px] text-neutral-500 select-text">{family.gap.sentence.replace('___', family.gap.answer)}</p>
    </div>
  )
}

/** Reading and Listening: do the whole paper, submit, then each question is graded. */
import { ArrowDown, ArrowUp, Square, Timer, Volume2 } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import type { ListeningSet, ReadingSet } from '../../../shared/content'
import type { Skill } from '../../../shared/progress'
import { shuffle } from '../../../shared/quiz'
import { Back, clock, PAGE, useCountdown } from '../../components/ui'
import { speakLines, stopSpeaking } from '../../speech'
import { useAptis } from '../../store'

const MAX_PLAYS = 2

interface Sheet {
  answers: Record<string, string>
  checked: boolean
  pick(key: string, value: string): void
}

function Frame({ title, skill, minutes, keys, shown, moved, children }: {
  title: string; skill: Skill; minutes: number; keys: Record<string, string>
  /** The answer currently shown on screen (question order in Reading part 2). */
  shown?: Record<string, string>
  moved?: boolean
  children: (sheet: Sheet) => ReactNode
}) {
  const { open, act } = useAptis()
  const [picked, setAnswers] = useState<Record<string, string>>({})
  const answers = { ...shown, ...picked }
  const [score, setScore] = useState<number | null>(null)
  const total = Object.keys(keys).length
  const submit = () => {
    if (score !== null) return
    stopSpeaking()
    const correct = Object.entries(keys).filter(([k, v]) => answers[k] === v).length
    setScore(correct)
    // Leaving without having answered any question does not count as practised.
    if (!moved && !Object.keys(picked).length) return
    void act({ type: 'answer', results: Object.entries(keys).map(([k, v]) => ({ card: '', correct: answers[k] === v, skill })) })
      .then(() => act({ type: 'finish', kind: 'exam', label: title, correct, total }))
  }
  const left = useCountdown(minutes * 60, score === null, submit)
  const sheet: Sheet = { answers, checked: score !== null, pick: (key, value) => setAnswers((a) => ({ ...a, [key]: value })) }
  return (
    <>
      <div className={PAGE}>
        <div className="flex items-center justify-between">
          <Back onClick={() => open(null)}>{title}</Back>
          <span className={`flex items-center gap-1 font-semibold tabular-nums ${left < 120 ? 'text-rose-600' : ''}`}><Timer size={14} />{clock(left)}</span>
        </div>
        {score !== null && <p role="status" className="rounded-[20px] bg-blush p-3 text-center font-semibold">Đúng {score}/{total} ({Math.round((score / total) * 100)}%) · xem đáp án ngay dưới từng câu</p>}
        {children(sheet)}
      </div>
      {score === null && <div className="flex justify-center pt-2"><button type="button" className="btn !px-8 !py-2.5" onClick={submit}>Nộp bài</button></div>}
    </>
  )
}

function Pick({ id, label, options, answer, sheet }: { id: string; label: ReactNode; options: string[]; answer: string; sheet: Sheet }) {
  const value = sheet.answers[id] ?? ''
  const right = value === answer
  return (
    <label className={`block space-y-1 rounded-2xl p-2.5 ${sheet.checked ? (right ? 'bg-emerald-50' : 'bg-rose-50') : 'bg-petal'}`}>
      <span className="block leading-relaxed">{label}</span>
      <select className="field w-full !py-1.5" value={value} disabled={sheet.checked} onChange={(e) => sheet.pick(id, e.target.value)}>
        <option value="">— chọn —</option>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
      {sheet.checked && !right && <span className="block text-[12px] font-medium text-emerald-700">Đáp án: {answer}</span>}
    </label>
  )
}

export function Reading({ data }: { data: ReadingSet }) {
  const mixed = useMemo(() => ({
    p1: data.p1.map((c) => shuffle([c[1], c[2], c[3]])),
    p3: data.p3.people.map((p) => p[0]),
    p4: shuffle([...data.p4.headings, data.p4.extra])
  }), [])
  const [moved, setMoved] = useState(false)
  const [order, setOrder] = useState(() => {
    const rest = data.p2.sentences.slice(1)
    const result = shuffle(rest)
    return result.join() === rest.join() ? result.reverse() : result
  })
  const keys: Record<string, string> = Object.fromEntries<string>([
    ...data.p1.map((c, i) => [`a${i}`, c[1]]),
    ...data.p2.sentences.slice(1).map((s, i) => [`b${i}`, s]),
    ...data.p3.statements.map((s, i) => [`c${i}`, s[1]]),
    ...data.p4.headings.map((h, i) => [`d${i}`, h])
  ] as [string, string][])
  return (
    <Frame title={`Reading · ${data.title}`} skill="vocab" minutes={35} keys={keys} moved={moved} shown={Object.fromEntries(order.map((s, i) => [`b${i}`, s]))}>{(sheet) => {
      const move = (from: number, step: number) => {
        const next = [...order]
        ;[next[from], next[from + step]] = [next[from + step]!, next[from]!]
        setOrder(next)
        setMoved(true)
      }
      return (
        <>
          <h2>Part 1 · Chọn từ điền vào câu</h2>
          {data.p1.map((c, i) => <Pick key={i} id={`a${i}`} sheet={sheet} label={c[0]} options={mixed.p1[i]!} answer={c[1]} />)}

          <h2>Part 2 · Sắp xếp câu: {data.p2.topic}</h2>
          <p className="rounded-2xl bg-blush p-2.5">{data.p2.sentences[0]}</p>
          {order.map((sentence, i) => (
            <div key={sentence} className={`flex items-center gap-2 rounded-2xl p-2 ${sheet.checked ? (sheet.answers[`b${i}`] === data.p2.sentences[i + 1] ? 'bg-emerald-50' : 'bg-rose-50') : 'bg-petal'}`}>
              <span className="w-4 text-center text-[11px] text-neutral-400">{i + 2}</span>
              <span className="flex-1">{sentence}</span>
              <button type="button" aria-label="Đưa lên" className="ib ib-mini" disabled={sheet.checked || !i} onClick={() => move(i, -1)}><ArrowUp size={13} /></button>
              <button type="button" aria-label="Đưa xuống" className="ib ib-mini" disabled={sheet.checked || i === order.length - 1} onClick={() => move(i, 1)}><ArrowDown size={13} /></button>
            </div>
          ))}
          {sheet.checked && <ol className="panel list-decimal !pl-7 select-text">{data.p2.sentences.map((s) => <li key={s}>{s}</li>)}</ol>}

          <h2>Part 3 · Ai nói ý này? {data.p3.topic}</h2>
          {data.p3.people.map(([name, text]) => <p key={name} className="panel leading-relaxed select-text"><b>{name}</b><br />{text}</p>)}
          {data.p3.statements.map(([text, name], i) => <Pick key={i} id={`c${i}`} sheet={sheet} label={text} options={mixed.p3} answer={name} />)}

          <h2>Part 4 · Chọn tiêu đề cho từng đoạn: {data.p4.title}</h2>
          {data.p4.paragraphs.map((text, i) => <Pick key={i} id={`d${i}`} sheet={sheet} label={<span className="select-text">{text}</span>} options={mixed.p4} answer={data.p4.headings[i]!} />)}
        </>
      )
    }}</Frame>
  )
}

function Player({ id, lines, plays, setPlays, checked }: { id: string; lines: ['M' | 'W', string][]; plays: Record<string, number>; setPlays: (id: string) => void; checked: boolean }) {
  const [playing, setPlaying] = useState(false)
  const used = plays[id] ?? 0
  const spent = !checked && used >= MAX_PLAYS
  return (
    <div className="space-y-1">
      <div className="flex gap-1.5">
        <button type="button" className="btn btn-soft" disabled={spent} onClick={() => {
          setPlays(id)
          setPlaying(true)
          speakLines(lines, undefined, () => setPlaying(false))
        }}><Volume2 size={14} />{checked ? 'Nghe lại' : `Nghe (còn ${MAX_PLAYS - used} lần)`}</button>
        {playing && <button type="button" aria-label="Dừng" className="ib ib-mini" onClick={() => (stopSpeaking(), setPlaying(false))}><Square size={12} /></button>}
      </div>
      {checked && <p className="panel text-[12px] select-text">{lines.map(([who, text], i) => <span key={i} className="block">{lines.length > 1 && <b>{who === 'M' ? 'Man: ' : 'Woman: '}</b>}{text}</span>)}</p>}
    </div>
  )
}

export function Listening({ data }: { data: ListeningSet }) {
  const [plays, setCounts] = useState<Record<string, number>>({})
  const mixed = useMemo(() => ({
    p1: data.p1.map(([, , a, b, c]) => shuffle([a, b, c])),
    p2: shuffle([...data.p2.speakers.map((s) => s[1]), ...data.p2.extra]),
    p4: data.p4.map((m) => m.qs.map((c) => shuffle([c[1], c[2], c[3]])))
  }), [])
  const keys: Record<string, string> = Object.fromEntries<string>([
    ...data.p1.map((q, i) => [`a${i}`, q[2]]),
    ...data.p2.speakers.map((s, i) => [`b${i}`, s[1]]),
    ...data.p3.statements.map((s, i) => [`c${i}`, s[1]]),
    ...data.p4.flatMap((m, i) => m.qs.map((c, j) => [`d${i}.${j}`, c[1]]))
  ] as [string, string][])
  return (
    <Frame title={`Listening · ${data.title}`} skill="listening" minutes={40} keys={keys}>{(sheet) => {
      const player = (id: string, lines: ['M' | 'W', string][]) => <Player id={id} lines={lines} plays={plays} checked={sheet.checked} setPlays={(k) => setCounts((c) => ({ ...c, [k]: (c[k] ?? 0) + 1 }))} />
      return (
        <>
          <h2>Part 1 · Nghe thông tin cụ thể</h2>
          {data.p1.map(([script, question, right], i) => (
            <div key={i} className="space-y-1.5">
              {player(`a${i}`, [[i % 2 ? 'M' : 'W', script]])}
              <Pick id={`a${i}`} sheet={sheet} label={question} options={mixed.p1[i]!} answer={right} />
            </div>
          ))}
          <h2>Part 2 · {data.p2.topic}</h2>
          {data.p2.speakers.map(([script, answer], i) => (
            <div key={i} className="space-y-1.5">
              {player(`b${i}`, [[i % 2 ? 'M' : 'W', script]])}
              <Pick id={`b${i}`} sheet={sheet} label={`Speaker ${'ABCD'[i]}`} options={mixed.p2} answer={answer} />
            </div>
          ))}
          <h2>Part 3 · {data.p3.topic}</h2>
          {player('c', data.p3.dialog)}
          {data.p3.statements.map(([text, who], i) => <Pick key={i} id={`c${i}`} sheet={sheet} label={`Who thinks: “${text}”`} options={['Man', 'Woman', 'Both']} answer={who} />)}
          <h2>Part 4 · Suy luận từ bài nói dài</h2>
          {data.p4.map((m, i) => (
            <div key={i} className="space-y-1.5">
              {player(`d${i}`, [[i % 2 ? 'M' : 'W', m.script]])}
              {m.qs.map((c, j) => <Pick key={j} id={`d${i}.${j}`} sheet={sheet} label={c[0]} options={mixed.p4[i]![j]!} answer={c[1]} />)}
            </div>
          ))}
        </>
      )
    }}</Frame>
  )
}

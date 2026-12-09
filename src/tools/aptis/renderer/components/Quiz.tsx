import { Check, ChevronLeft, ChevronRight, Timer, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { STAGES } from '../../shared/content'
import { compare, SPOKEN_PASS } from '../../shared/match'
import type { Answer } from '../../shared/progress'
import { isRight, levelFrom, PLACEMENT_STAGES, shuffle, skillOf, type Question } from '../../shared/quiz'
import type { Recording } from '../recorder'
import { speak, narrate } from '../speech'
import { useAptis, type Session } from '../store'
import { Back, Bar, clock, PAGE, Say, useCountdown } from './ui'
import { Heard, MicButton } from './Voice'
import { plain, reaction, type Beat } from '../../shared/teacher'
import { GlobeFace } from './GlobeFace'

export interface Outcome {
  ok: boolean
  /** Empty: the question is skipped and not scored. */
  cards: Answer[]
  given: string
}

export const rightAnswer = (q: Question) =>
  q.kind === 'choice' || q.kind === 'order' ? q.answer : q.kind === 'type' ? q.accept[0]! : q.kind === 'speak' ? q.target : q.pairs.map((p) => `${p.left} = ${p.right}`).join(' · ')

const answered = (q: Question, card: string, correct: boolean): Answer => ({ card, correct, skill: skillOf(q, card) })

export function grade(q: Question, given: string): Outcome {
  if (q.kind === 'match') return { ok: false, given, cards: q.pairs.map((p) => answered(q, p.card, false)) }
  const ok = q.kind === 'choice' ? given === q.answer
    : q.kind === 'speak' ? compare(q.target, given).score >= SPOKEN_PASS
      : isRight(given, q.kind === 'order' ? [q.answer] : q.accept)
  return { ok, given, cards: [answered(q, q.card, ok)] }
}

export function Quiz({ session }: { session: Session }) {
  const close = useAptis((s) => s.close)
  return session.limit ? <Paper session={session} /> : <Practice session={session} onExit={close} />
}

/**
 * Answer question by question, showing right or wrong immediately. With `onDone` it is a step in a lesson.
 * `flow`: continuous study — correct moves on by itself, wrong goes to the end of the round.
 */
export function Practice({ session, onExit, onDone, onFinished, flow }: { session: Omit<Session, 'key'>; onExit: () => void; onDone?: () => void; onFinished?: (results: Outcome[]) => void; flow?: boolean }) {
  const act = useAptis((s) => s.act)
  const [index, setIndex] = useState(0)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [results, setResults] = useState<Outcome[]>([])
  const [ended, setEnded] = useState(false)
  const latest = useRef(results)
  latest.current = results
  const [queue, setQueue] = useState(session.questions)
  // In continuous study, Teacher Globe praises or teases after each question.
  const [beat, setBeat] = useState<Beat | null>(null)
  const combo = useRef(0)
  // When the grading panel grows longer it scrolls along, so the "Next question" button is never hidden below the edge.
  const feedback = useRef<HTMLDivElement>(null)
  useEffect(() => {
    feedback.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [outcome, beat])
  const question = queue[index]
  const done = ended || !question

  const finish = () => {
    if (ended) return
    setEnded(true)
    const counted = latest.current.filter((r) => r.cards.length)
    if (counted.length) void act({ type: 'finish', kind: session.kind, label: session.label, correct: counted.filter((r) => r.ok).length, total: counted.length })
    // The section's score counts only the first round; the repeat round is for remembering.
    onFinished?.(latest.current.slice(0, session.questions.length))
  }
  const left = useCountdown(session.budget ?? 0, !!session.budget && !done, finish)

  const answer = (result: Outcome) => {
    if (outcome) return
    setOutcome(result)
    setResults((r) => [...r, result])
    combo.current = result.ok ? combo.current + 1 : 0
    if (flow) setBeat(reaction({ ok: result.ok, skipped: !result.cards.length, combo: combo.current, answer: question!.kind === 'match' ? '' : rightAnswer(question!) }))
    if (result.cards.length) void act({ type: 'answer', results: result.cards })
    // Each wrong question is asked again exactly once.
    if (flow && !result.ok && result.cards.length && index < session.questions.length) setQueue((q) => [...q, question!])
  }
  const next = () => {
    if (index + 1 >= queue.length) finish()
    setIndex(index + 1)
    setOutcome(null)
    setBeat(null)
  }

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || !outcome || done) return
      e.preventDefault()
      next()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  const advance = useRef(next)
  advance.current = next
  // If correct, wait for the teacher to finish praising then move on by itself.
  useEffect(() => {
    if (!beat || done) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const cancel = narrate(beat, () => {
      if (outcome?.ok) timer = setTimeout(() => advance.current(), question?.kind === 'speak' ? 1800 : 400)
    })
    return () => {
      cancel()
      clearTimeout(timer)
    }
  }, [beat])

  if (done) return <Summary session={session} results={results.slice(0, session.questions.length)} onClose={onDone ?? onExit} closeLabel={onDone ? 'Sang phần tiếp theo' : 'Xong'} />
  const skipped = outcome && !outcome.cards.length
  return (
    <div className={PAGE}>
      <div className="flex items-center justify-between gap-2">
        {onDone ? <span className="text-[12px] text-neutral-500">{flow ? 'Đúng thì tự sang câu' : 'Bài tập'}</span> : <Back onClick={onExit}>{session.label}</Back>}
        <span className="shrink-0 text-[12px] text-neutral-500 tabular-nums">{index >= session.questions.length && 'Làm lại câu sai · '}Câu {index + 1}/{queue.length}{!!session.budget && ` · còn ${clock(left)}`}</span>
      </div>
      <Bar value={index + (outcome ? 1 : 0)} max={queue.length} label="Đã làm" />
      <Card key={index} question={question} outcome={outcome} timed={session.timed} onAnswer={answer} />
      {outcome && (
        <div ref={feedback} role="status" className={`space-y-1 rounded-[20px] p-3 ${skipped ? 'bg-petal' : outcome.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>
          <p className="flex items-center gap-1.5 font-semibold">{skipped ? 'Đã bỏ qua' : outcome.ok ? <><Check size={16} />Chính xác</> : <><X size={16} />Chưa đúng, câu này sẽ vào phần ôn lại</>}</p>
          {beat && (
            <div className="flex items-center gap-2">
              <GlobeFace mood={beat.face} effect={beat.effect} className="w-[64px] shrink-0" />
              <p className="rounded-2xl rounded-bl-sm bg-white px-3 py-2 text-ink">{plain(beat.text)}</p>
            </div>
          )}
          {question.kind !== 'match' && !outcome.ok && <p className="select-text">Đáp án: <b>{rightAnswer(question)}</b><Say text={rightAnswer(question)} /></p>}
          {question.why && <p className="text-[12px] select-text">{question.why}</p>}
          {question.say && <p className="flex items-center gap-1 text-[12px]">Bạn đã nghe: <b>{question.say}</b><Say text={question.say} slow /></p>}
          <button type="button" className="btn mt-1" onClick={next}>{index + 1 >= queue.length ? 'Xem kết quả' : 'Câu tiếp'} (Enter)</button>
        </div>
      )}
    </div>
  )
}

/** Exam: free movement back and forth, grading only after submitting or when time runs out. */
function Paper({ session }: { session: Session }) {
  const { act, close } = useAptis()
  const [index, setIndex] = useState(0)
  const [given, setGiven] = useState<string[]>([])
  const [results, setResults] = useState<Outcome[] | null>(null)
  const submitted = useRef(false)
  const submit = () => {
    if (submitted.current) return
    submitted.current = true
    const graded = session.questions.map((q, i) => grade(q, given[i] ?? ''))
    setResults(graded)
    // A blank question does not count as answered, but is still wrong in the score.
    void act({ type: 'answer', results: graded.filter((r) => r.given).flatMap((r) => r.cards) })
      .then(() => act({ type: 'finish', kind: session.kind, label: session.label, correct: graded.filter((r) => r.ok).length, total: graded.length }))
  }
  const left = useCountdown(session.limit!, !results, submit)
  if (results) return <Summary session={session} results={results} onClose={close} closeLabel="Xong" />
  const question = session.questions[index]!
  const answered = given.filter(Boolean).length
  return (
    <div className={PAGE}>
      <div className="flex items-center justify-between">
        <Back onClick={close}>Thoát (không lưu)</Back>
        <span className={`flex items-center gap-1 font-semibold tabular-nums ${left < 60 ? 'text-rose-600' : ''}`}><Timer size={14} />{clock(left)}</span>
      </div>
      <p className="text-[12px] text-neutral-500">{session.label} · Câu {index + 1}/{session.questions.length} · đã chọn {answered}</p>
      {question.kind === 'choice' && (
        <>
          <p className="text-[15px] leading-relaxed font-medium"><Prompt text={question.prompt} /></p>
          <div className="grid gap-2">
            {question.options.map((option) => (
              <button key={option} type="button" aria-pressed={given[index] === option} className={`${OPTION} ${given[index] === option ? 'border-brand bg-blush' : ''}`}
                onClick={() => setGiven((g) => Object.assign([...g], { [index]: option }))}>{option}</button>
            ))}
          </div>
        </>
      )}
      <div className="flex items-center justify-between gap-2">
        <button type="button" className="btn btn-soft" disabled={!index} onClick={() => setIndex(index - 1)}><ChevronLeft size={14} />Trước</button>
        <button type="button" className="btn btn-soft" onClick={submit}>Nộp bài</button>
        <button type="button" className="btn" disabled={index + 1 === session.questions.length} onClick={() => setIndex(index + 1)}>Sau<ChevronRight size={14} /></button>
      </div>
      <div className="flex flex-wrap gap-1">
        {session.questions.map((_, i) => (
          <button key={i} type="button" aria-label={`Câu ${i + 1}${given[i] ? ', đã chọn' : ''}`} onClick={() => setIndex(i)}
            className={`size-7 cursor-pointer rounded-lg text-[11px] ${i === index ? 'ring-2 ring-brand' : ''} ${given[i] ? 'bg-brand text-white' : 'bg-mist'}`}>{i + 1}</button>
        ))}
      </div>
    </div>
  )
}

export function Summary({ session, results, onClose, closeLabel }: { session: Omit<Session, 'key'>; results: Outcome[]; onClose: () => void; closeLabel: string }) {
  const counted = results.filter((r) => r.cards.length)
  const correct = counted.filter((r) => r.ok).length
  const percent = counted.length ? Math.round((correct / counted.length) * 100) : 0
  const levelTest = session.label === 'Thử sức'
  const score = Object.fromEntries(PLACEMENT_STAGES.map((stage) => [stage, session.questions.filter((q, i) => q.stage === stage && results[i]?.ok).length]))
  const wrong = session.questions.flatMap((q, i) => (results[i] && results[i].cards.length && !results[i].ok ? [{ q, given: results[i].given }] : []))
  return (
    <div className={PAGE}>
      <div className="rounded-[22px] bg-petal p-4 text-center">
        <p className="text-[40px] leading-none">{percent >= 80 ? '🏆' : percent >= 50 ? '💪' : '🌱'}</p>
        <p className="mt-2 text-[26px] font-semibold">{correct}/{counted.length}</p>
        <p className="text-[12px] text-neutral-500">{session.label} · đúng {percent}%</p>
        {session.limit && <p className="mt-1 text-[11px] text-neutral-500">Điểm luyện tập, không quy đổi sang thang điểm Aptis chính thức. Mốc nên đạt trước khi thi: từ 70%.</p>}
      </div>
      {levelTest && (
        <div className="panel">
          {PLACEMENT_STAGES.map((stage) => <p key={stage}>{stage.toUpperCase()}: {score[stage]}/6</p>)}
          <p className="font-semibold">Ngữ pháp cần tập trung: cấp {STAGES.find((s) => s.id === levelFrom(score))!.label}</p>
        </div>
      )}
      <button type="button" className="btn w-full !py-2.5" onClick={onClose}>{closeLabel}</button>
      {wrong.length > 0 && <h2>Xem lại câu sai ({wrong.length})</h2>}
      {wrong.map(({ q, given }, i) => (
        <div key={i} className="rounded-2xl bg-petal p-3 select-text">
          <p>{q.big && <span className="mr-1.5">{q.big}</span>}{q.say ? `🔊 ${q.say}` : q.prompt}</p>
          {given && q.kind !== 'match' && <p className="text-rose-600">Bạn trả lời: {given}</p>}
          <p className="font-medium text-emerald-700">Đúng: {rightAnswer(q)}</p>
          {q.why && <p className="text-[12px] text-neutral-500">{q.why}</p>}
        </div>
      ))}
    </div>
  )
}

const OPTION = 'cursor-pointer rounded-2xl border border-black/10 bg-white px-4 py-3 text-left text-[14px] transition hover:border-brand/60 disabled:cursor-default'
const Prompt = ({ text }: { text: string }) => <>{text.replaceAll('**', '')}</>

function Card({ question, outcome, timed, onAnswer }: { question: Question; outcome: Outcome | null; timed?: boolean; onAnswer: (o: Outcome) => void }) {
  // A speaking question has its own recording timer.
  const clocked = !!timed && question.kind !== 'speak'
  const left = useCountdown(question.seconds, clocked && !outcome, () => onAnswer(grade(question, '')))
  useEffect(() => {
    if (question.say) speak(question.say)
  }, [])
  return (
    <div className="space-y-3">
      {question.ai && <p className="text-center text-[11px] text-leaf">✨ Câu mới do AI soạn từ bài bạn đã học</p>}
      {clocked && (
        <div className={`flex items-center gap-2 tabular-nums ${left <= 10 ? 'text-rose-600' : 'text-neutral-500'}`}>
          <Timer size={14} /><span className="w-9 font-semibold">{left}s</span>
          <div className="flex-1"><Bar value={left} max={question.seconds} label="Thời gian còn lại" /></div>
        </div>
      )}
      <QuestionBody question={question} outcome={outcome} onAnswer={onAnswer} />
    </div>
  )
}

interface BodyProps {
  question: Question
  outcome: Outcome | null
  onAnswer: (o: Outcome) => void
  /** A wrong option that the hint already eliminated. */
  removed?: string
  /** Recording or transcribing: the review session pauses its clock. */
  onBusy?: (busy: boolean) => void
}

/** The question and the answer area, shared by normal quizzes and review sessions with Globe. */
export function QuestionBody({ question, outcome, onAnswer, removed, onBusy }: BodyProps) {
  return (
    <div className="space-y-3">
      {question.big && <p className="text-center text-[56px] leading-tight">{question.big}</p>}
      {question.say && (
        <div className="flex justify-center gap-2">
          <button type="button" className="btn btn-soft px-6 py-3" onClick={() => speak(question.say!)}>🔊 Nghe lại</button>
          <button type="button" className="btn btn-soft py-3" onClick={() => speak(question.say!, 0.6)}>🐢 Chậm</button>
        </div>
      )}
      <p className="text-center text-[15px] leading-relaxed font-medium"><Prompt text={question.prompt} /></p>
      {question.kind === 'choice' && <Options question={question} outcome={outcome} removed={removed} onAnswer={onAnswer} />}
      {question.kind === 'type' && <Typed outcome={outcome} onAnswer={(text) => onAnswer(grade(question, text))} />}
      {question.kind === 'order' && <Order words={question.words} outcome={outcome} onAnswer={(text) => onAnswer(grade(question, text))} />}
      {question.kind === 'match' && <Match question={question} outcome={outcome} onAnswer={onAnswer} />}
      {question.kind === 'speak' && <Speak question={question} outcome={outcome} onAnswer={onAnswer} onBusy={onBusy} />}
    </div>
  )
}

function Speak({ question, outcome, onAnswer, onBusy }: { question: Extract<Question, { kind: 'speak' }>; outcome: Outcome | null; onAnswer: (o: Outcome) => void; onBusy?: (busy: boolean) => void }) {
  const [recording, setRecording] = useState<Recording | null>(null)
  return (
    <div className="space-y-2 text-center">
      {!outcome && (
        <div className="flex justify-center gap-2">
          <MicButton max={20} onBusy={onBusy} onResult={(r) => {
            setRecording(r)
            if (r.text) onAnswer(grade(question, r.text))
          }} />
          <button type="button" className="btn btn-soft" onClick={() => onAnswer({ ok: false, given: '', cards: [] })}>Chưa nói được lúc này</button>
        </div>
      )}
      {recording && <Heard target={question.target} recording={recording} />}
    </div>
  )
}

function Options({ question, outcome, removed, onAnswer }: { question: Extract<Question, { kind: 'choice' }>; outcome: Outcome | null; removed?: string; onAnswer: (o: Outcome) => void }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const option = question.options[Number(e.key) - 1]
      if (option && option !== removed && !outcome) onAnswer(grade(question, option))
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  return (
    <div className="grid gap-2">
      {question.options.map((option, i) => {
        const tone = !outcome ? (option === removed ? 'line-through opacity-40' : '') : option === question.answer ? '!border-emerald-500 bg-emerald-50' : option === outcome.given ? '!border-rose-500 bg-rose-50' : 'opacity-60'
        return (
          <button key={option} type="button" disabled={!!outcome || option === removed} className={`${OPTION} ${tone}`} onClick={() => onAnswer(grade(question, option))}>
            <span className="mr-2 text-[11px] text-neutral-400">{i + 1}</span>{option}
          </button>
        )
      })}
    </div>
  )
}

function Typed({ outcome, onAnswer }: { outcome: Outcome | null; onAnswer: (text: string) => void }) {
  const [text, setText] = useState('')
  return (
    <form className="flex gap-2" onSubmit={(e) => {
      e.preventDefault()
      if (!text.trim()) return
      // Drop focus so the next Enter key moves to the next question.
      ;(document.activeElement as HTMLElement | null)?.blur()
      onAnswer(text)
    }}>
      <input autoFocus aria-label="Câu trả lời" className="field min-w-0 flex-1 text-[15px]" value={text} disabled={!!outcome} spellCheck={false} autoComplete="off" placeholder="Gõ đáp án…" onChange={(e) => setText(e.target.value)} />
      <button type="submit" className="btn" disabled={!!outcome || !text.trim()}>Trả lời</button>
    </form>
  )
}

function Order({ words, outcome, onAnswer }: { words: string[]; outcome: Outcome | null; onAnswer: (text: string) => void }) {
  const [picked, setPicked] = useState<number[]>([])
  const word = (i: number, onClick: () => void, hidden = false): ReactNode => (
    <button key={i} type="button" disabled={!!outcome || hidden} onClick={onClick} className={`chip !text-[13px] !text-ink ${hidden ? 'invisible' : ''}`}>{words[i]}</button>
  )
  return (
    <div className="space-y-3">
      <div aria-label="Câu đang xếp" className="flex min-h-14 flex-wrap items-center gap-1.5 rounded-2xl border-2 border-dashed border-black/10 p-2">
        {picked.map((i) => word(i, () => setPicked(picked.filter((p) => p !== i))))}
      </div>
      <div className="flex flex-wrap justify-center gap-1.5">{words.map((_, i) => word(i, () => setPicked([...picked, i]), picked.includes(i)))}</div>
      <button type="button" className="btn w-full" disabled={!!outcome || picked.length !== words.length} onClick={() => onAnswer(picked.map((i) => words[i]).join(' '))}>Kiểm tra</button>
    </div>
  )
}

function Match({ question, outcome, onAnswer }: { question: Extract<Question, { kind: 'match' }>; outcome: Outcome | null; onAnswer: (o: Outcome) => void }) {
  const rights = useMemo(() => shuffle(question.pairs.map((p) => p.right)), [])
  const [left, setLeft] = useState<number | null>(null)
  const [solved, setSolved] = useState<number[]>([])
  const [missed, setMissed] = useState<number[]>([])
  const [shake, setShake] = useState('')
  const match = (right: string) => {
    if (left === null) return
    if (question.pairs[left]!.right !== right) {
      setMissed([...missed, left])
      setShake(right)
      return
    }
    const next = [...solved, left]
    setSolved(next)
    setLeft(null)
    setShake('')
    if (next.length === question.pairs.length) {
      onAnswer({ ok: !missed.length, given: '', cards: question.pairs.map((p, i) => answered(question, p.card, !missed.includes(i))) })
    }
  }
  return (
    <div className="grid grid-cols-2 gap-2">
      <div className="grid gap-2">
        {question.pairs.map((p, i) => (
          <button key={p.left} type="button" aria-pressed={left === i} disabled={!!outcome || solved.includes(i)} onClick={() => setLeft(i)}
            className={`${OPTION} !px-3 ${solved.includes(i) ? '!border-emerald-500 bg-emerald-50' : left === i ? 'border-brand bg-blush' : ''}`}>{p.left}</button>
        ))}
      </div>
      <div className="grid gap-2">
        {rights.map((right) => {
          const used = solved.some((i) => question.pairs[i]!.right === right)
          return <button key={right} type="button" disabled={!!outcome || used} onClick={() => match(right)}
            className={`${OPTION} !px-3 ${used ? '!border-emerald-500 bg-emerald-50' : shake === right ? '!border-rose-500 bg-rose-50' : ''}`}>{right}</button>
        })}
      </div>
    </div>
  )
}

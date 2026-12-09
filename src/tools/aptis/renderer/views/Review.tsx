/** Review with Teacher Globe: instructions, a 3-2-1 countdown, each question with hints, then feedback. */
import { Check, LoaderCircle, Play, SkipForward, Timer, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { errorText } from '../../../../core/renderer/store'
import type { ReviewItem } from '../../shared/api'
import { streak } from '../../shared/progress'
import type { Question } from '../../shared/quiz'
import { buildReview, EXTRA_SECONDS, PARTS, partOf, THINK_SECONDS, type Part, type ReviewPlan } from '../../shared/review'
import { briefing, closing, COUNTDOWN, cue, hint, plain, reaction, rest, REST_SECONDS, type Beat } from '../../shared/teacher'
import { GlobeFace } from '../components/GlobeFace'
import { grade, QuestionBody, rightAnswer, Summary, type Outcome } from '../components/Quiz'
import { Back, Bar, clock, PAGE, Say, useCountdown } from '../components/ui'
import { hasVietnameseVoice, narrate, speak, stopSpeaking } from '../speech'
import { useAptis } from '../store'

type Stage =
  | { name: 'loading' }
  | { name: 'brief'; plan: ReviewPlan }
  | { name: 'count'; plan: ReviewPlan }
  | { name: 'ask'; plan: ReviewPlan }
  | { name: 'end'; plan: ReviewPlan; results: Outcome[] }

export function Review() {
  const { open, composeReview } = useAptis()
  const [stage, setStage] = useState<Stage>({ name: 'loading' })
  const [error, setError] = useState('')
  const waiting = useRef(0)

  const prepare = (items: ReviewItem[]) => {
    waiting.current++
    const { progress, today } = useAptis.getState()
    const plan = buildReview(progress, today, items)
    if (plan.questions.length) setStage({ name: 'brief', plan })
    else open(null)
  }
  const compose = () => {
    const mine = ++waiting.current
    setError('')
    setStage({ name: 'loading' })
    composeReview().then(
      (items) => mine === waiting.current && prepare(items),
      (e) => mine === waiting.current && (setError(errorText(e)), prepare([]))
    )
  }
  useEffect(() => {
    compose()
    return () => {
      waiting.current++
      stopSpeaking()
    }
  }, [])

  const leave = () => open(null)
  if (stage.name === 'loading') return <Loading onSkip={() => prepare([])} onExit={leave} />
  if (stage.name === 'brief') return <Briefing plan={stage.plan} error={error} onRetry={compose} onExit={leave} onReady={() => setStage({ name: 'count', plan: stage.plan })} />
  if (stage.name === 'count') return <Countdown onDone={() => setStage({ name: 'ask', plan: stage.plan })} />
  if (stage.name === 'ask') return <Lesson plan={stage.plan} onExit={leave} onDone={(results) => setStage({ name: 'end', plan: stage.plan, results })} />
  return <End plan={stage.plan} results={stage.results} onClose={leave} />
}

/** Globe and the speech bubble. */
function Teacher({ beat, mood, size = 'w-[190px]' }: { beat: Beat; mood?: Beat['face']; size?: string }) {
  return (
    <div className="flex items-end gap-3 rounded-[24px] bg-gradient-to-b from-blush to-petal px-3 pt-2">
      <GlobeFace mood={mood ?? beat.face} effect={mood ? undefined : beat.effect} className={size} />
      <p role="status" className="mb-3 min-w-0 flex-1 self-center rounded-2xl rounded-bl-sm bg-white px-3.5 py-2.5 text-[13px] leading-relaxed">{plain(beat.text)}</p>
    </div>
  )
}

const FRAME = 'mx-auto flex w-full max-w-[820px] flex-col gap-2'

function Loading({ onSkip, onExit }: { onSkip: () => void; onExit: () => void }) {
  const beat: Beat = { face: 'wink', text: 'Chờ cô soạn đề một xíu nha. Cô đang lục lại bài bạn đã học…' }
  useEffect(() => narrate(beat), [])
  return (
    <div className={`${PAGE} text-center`}>
      <div className="text-left"><Back onClick={onExit}>Ôn bài với cô Globe</Back></div>
      <Teacher beat={beat} />
      <p className="flex items-center justify-center gap-2"><LoaderCircle size={14} className="animate-spin" />AI đang soạn câu mới, thường mất khoảng 1 phút.</p>
      <button type="button" className="btn btn-soft" onClick={onSkip}>Không đợi, dùng đề có sẵn</button>
    </div>
  )
}

function Briefing({ plan, error, onRetry, onReady, onExit }: { plan: ReviewPlan; error: string; onRetry: () => void; onReady: () => void; onExit: () => void }) {
  const [beats] = useState(() => { const { progress, today } = useAptis.getState(); return briefing(plan, streak(progress.days, today).current) })
  const [at, setAt] = useState(0)
  const last = at === beats.length - 1
  useEffect(() => narrate(beats[at]!, () => setAt((n) => Math.min(n + 1, beats.length - 1))), [at])
  const ai = plan.questions.filter((q) => q.ai).length
  return (
    <div className={`${PAGE} text-center`}>
      <div className="text-left"><Back onClick={onExit}>Ôn bài với cô Globe</Back></div>
      <Teacher beat={beats[at]!} />
      <div className="flex items-center justify-center gap-1.5">
        {beats.map((_, i) => <button key={i} type="button" aria-label={`Lời dặn ${i + 1}`} onClick={() => setAt(i)} className={`h-1.5 w-6 cursor-pointer rounded-full ${i <= at ? 'bg-brand' : 'bg-blush'}`} />)}
        {!last && <button type="button" className="chip inline-flex items-center gap-1" onClick={() => setAt(at + 1)}><SkipForward size={11} />Câu sau</button>}
      </div>
      <div className="space-y-2 rounded-[20px] bg-petal p-3 text-left">
        <p className="font-semibold">Hôm nay kiểm tra</p>
        <ul className="flex flex-wrap gap-1.5">{plan.focus.map((t) => <li key={t} className="rounded-full bg-brand px-2.5 py-1 text-[12px] text-white">{t}</li>)}</ul>
        {plan.learned.some((t) => !plan.focus.includes(t)) && <p className="text-[12px] text-neutral-500">Để lần khác: {plan.learned.filter((t) => !plan.focus.includes(t)).join(' · ')}</p>}
        <p className="text-[12px]">{plan.questions.length} câu ({plan.parts.map(([p, n]) => `${n} ${PARTS[p]}`).join(', ')}) · khoảng {plan.minutes} phút · độ khó {plan.tier.level}/5 “{plan.tier.name}”{ai > 0 && ` · ${ai} câu AI mới soạn`}</p>
        <p className="text-[12px] text-neutral-500">Mỗi câu {THINK_SECONDS} giây, hết giờ có gợi ý và thêm {EXTRA_SECONDS} giây.</p>
      </div>
      {error && <p className="rounded-2xl bg-amber-50 p-2.5 text-amber-800">Chưa soạn được câu mới nên hôm nay dùng đề có sẵn: {error} <button type="button" className="chip" onClick={onRetry}>Thử soạn lại</button></p>}
      {!hasVietnameseVoice() && <p className="text-[11px] text-neutral-500">Máy chưa có giọng tiếng Việt nên Globe chỉ hiện chữ. Cài thêm ở System Settings → Accessibility → Spoken Content.</p>}
      <button type="button" className="btn w-full !py-3 !text-[15px]" onClick={onReady}><Play size={16} />Mình sẵn sàng!</button>
    </div>
  )
}

function Countdown({ onDone }: { onDone: () => void }) {
  const [at, setAt] = useState(0)
  const beat = COUNTDOWN[at]!
  useEffect(() => {
    const cancel = narrate(beat)
    const timer = setTimeout(() => (at === COUNTDOWN.length - 1 ? onDone() : setAt(at + 1)), 1100)
    return () => {
      clearTimeout(timer)
      // The last line is left to be read to the end, the first question will interrupt it by itself.
      if (at < COUNTDOWN.length - 1) cancel()
    }
  }, [at])
  return (
    <div className={`${PAGE} flex flex-1 flex-col items-center justify-center`}>
      <GlobeFace mood={beat.face} effect={beat.effect} className="w-[260px]" />
      <p key={at} aria-live="assertive" className="text-[64px] font-bold text-brand">{3 - at > 0 ? 3 - at : 'Bắt đầu!'}</p>
    </div>
  )
}

function Lesson({ plan, onExit, onDone }: { plan: ReviewPlan; onExit: () => void; onDone: (results: Outcome[]) => void }) {
  const act = useAptis((s) => s.act)
  const [index, setIndex] = useState(0)
  const [questions, setQuestions] = useState(plan.questions)
  const results = useRef<Outcome[]>([])
  const combo = useRef(0)
  const ended = useRef(false)
  const first = plan.questions.length
  const [resting, setResting] = useState<{ done: number; beat: Beat } | null>(null)
  // The marks that open a new round, plus the mark where re-asking wrong questions begins.
  const marks = [...plan.rounds, first]

  // Score counted on the first round; the round re-asking wrong questions is for remembering.
  const log = () => {
    if (ended.current) return
    ended.current = true
    const counted = results.current.slice(0, first).filter((r) => r.cards.length)
    if (counted.length) void act({ type: 'finish', kind: 'review', label: 'Ôn với cô Globe', correct: counted.filter((r) => r.ok).length, total: counted.length })
  }
  const leave = () => {
    // Having done more than half still counts as having reviewed today.
    if (results.current.length * 2 >= first) log()
    onExit()
  }

  const record = (outcome: Outcome) => {
    results.current = [...results.current, outcome]
    combo.current = outcome.ok ? combo.current + 1 : 0
    if (outcome.cards.length) void act({ type: 'answer', results: outcome.cards })
    if (!outcome.ok && outcome.cards.length && index < first) setQuestions((q) => [...q, q[index]!])
    return combo.current
  }
  const total = questions.length
  const part = partOf(questions[index]!)
  const next = () => {
    if (index + 1 >= total) {
      log()
      return onDone(results.current)
    }
    if (!marks.includes(index + 1)) return setIndex(index + 1)
    const from = [...marks].reverse().find((m) => m <= index)!
    const mine = results.current.slice(from, index + 1).filter((r) => r.cards.length)
    const round = marks.indexOf(from)
    setResting({ done: round + 1, beat: rest(mine.filter((r) => r.ok).length, mine.length, round, index + 1 === first ? null : partOf(questions[index + 1]!)) })
  }
  const resume = () => {
    stopSpeaking()
    setResting(null)
    setIndex(index + 1)
  }
  return (
    <>
      <div className={`${FRAME} pb-2`}>
        <div className="flex items-center justify-between gap-2">
          <Back onClick={leave}>{index >= first ? 'Ôn bài · hỏi lại câu sai' : `Ôn bài · vòng ${plan.rounds.filter((m) => m <= index).length}/${plan.rounds.length}: ${PARTS[part]}`}</Back>
          <span className="shrink-0 text-[12px] text-neutral-500 tabular-nums">Câu {index + 1}/{total} · <Elapsed /></span>
        </div>
        <Bar value={index} max={total} label="Đã làm" />
      </div>
      {resting
        ? <Rest beat={resting.beat} done={resting.done} total={plan.rounds.length} onNext={resume} onStop={leave} counted={results.current.length * 2 >= first} />
        : <Turn key={index} questions={questions} index={index} part={part} first={first} onAnswer={record} onNext={next} />}
    </>
  )
}

/** Break between two rounds: continues by itself after a few seconds, press hold to rest longer. */
function Rest({ beat, done, total, counted, onNext, onStop }: { beat: Beat; done: number; total: number; counted: boolean; onNext: () => void; onStop: () => void }) {
  const [held, setHeld] = useState(false)
  const left = useCountdown(REST_SECONDS, !held, onNext)
  useEffect(() => narrate(beat), [])
  return (
    <div className={`${PAGE} text-center`}>
      <GlobeFace mood={beat.face} effect={beat.effect} className="mx-auto w-[180px]" />
      <p role="status" className="rounded-2xl bg-blush px-4 py-3 leading-relaxed">{plain(beat.text)}</p>
      <p className="text-[12px] text-neutral-500">Xong {Math.min(done, total)}/{total} vòng</p>
      <Bar value={Math.min(done, total)} max={total} label="Vòng đã xong" />
      <button type="button" className="btn w-full !py-3" onClick={onNext}><Play size={15} />Đi tiếp{held ? '' : ` (${left}s)`}</button>
      <div className="flex justify-center gap-2">
        <button type="button" className="btn btn-soft" aria-pressed={held} onClick={() => setHeld(!held)}>{held ? 'Đang nghỉ thêm' : 'Nghỉ thêm'}</button>
        <button type="button" className="btn btn-soft" onClick={onStop}>{counted ? 'Dừng ở đây, vẫn tính đã ôn' : 'Dừng ở đây'}</button>
      </div>
    </div>
  )
}

/** Time spent studying, including thinking time. */
function Elapsed() {
  const [start] = useState(() => Date.now())
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 1000)
    return () => clearInterval(timer)
  }, [])
  return <>đã học {clock(seconds)}</>
}

type Phase = 'cue' | 'think' | 'hint' | 'extra' | 'done'

function Turn({ questions, index, part, first, onAnswer, onNext }: { questions: Question[]; index: number; part: Part; first: number; onAnswer: (o: Outcome) => number; onNext: () => void }) {
  const question = questions[index]!
  const newPart = index < first && (index === 0 || partOf(questions[index - 1]!) !== part)
  const [phase, setPhase] = useState<Phase>('cue')
  const [beat, setBeat] = useState(() => {
    const opening = cue(question, part, index, questions.length, newPart)
    return index === first ? { ...opening, text: `Giờ cô hỏi lại những câu lúc nãy chưa đúng nha. ${opening.text}` } : opening
  })
  const [spoken, setSpoken] = useState(false)
  // While looking at an explanation do not move to the next question by yourself.
  const [held, setHeld] = useState(false)
  const [help] = useState(() => hint(question))
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [busy, setBusy] = useState(false)
  const usedHint = useRef(false)

  // Every phase that has lines reads them; the clock starts only after reading ends.
  useEffect(() => {
    if (phase === 'think' || phase === 'extra') return
    return narrate(beat, () => (phase === 'done' ? setSpoken(true) : setPhase((p) => (p === 'cue' ? 'think' : p === 'hint' ? 'extra' : p))))
  }, [beat])

  // The review runs in one go: when Globe finishes giving feedback it moves to the next question.
  const advance = useRef(onNext)
  advance.current = onNext
  useEffect(() => {
    if (!spoken || held) return
    const timer = setTimeout(() => advance.current(), outcome?.ok ? 700 : 3500)
    return () => clearTimeout(timer)
  }, [spoken, held])

  const answer = (result: Outcome, timedOut = false) => {
    if (outcome) return
    setOutcome(result)
    const combo = onAnswer(result)
    setPhase('done')
    setBeat(reaction({ ok: result.ok, skipped: !result.cards.length, timedOut, hinted: usedHint.current, combo, answer: question.kind === 'match' ? '' : rightAnswer(question) }))
  }
  const timeUp = () => {
    if (phase === 'think') {
      usedHint.current = true
      setPhase('hint')
      setBeat(help.beat)
    } else answer(grade(question, ''), true)
  }

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || !outcome) return
      e.preventDefault()
      onNext()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  const waiting = phase === 'think' || phase === 'extra'
  // While waiting for the answer the teacher dozes; in the last seconds she wakes fully.
  const mood = phase === 'think' ? 'sleepy' : phase === 'extra' ? 'surprised' : undefined
  const shown: Beat = waiting && phase === 'think' ? { ...beat, text: busy ? 'Cô đang nghe đây…' : 'Zzz… Bạn cứ suy nghĩ đi, cô chợp mắt một chút.' } : beat
  const skipped = outcome && !outcome.cards.length
  return (
    <div className={`${FRAME} min-h-0 flex-1`}>
      <Teacher beat={shown} mood={mood} size="w-[140px]" />
      <div className={PAGE}>
        {phase === 'extra'
          ? <Clock key="extra" seconds={EXTRA_SECONDS} running={!busy} onEnd={timeUp} label="Thêm sau gợi ý" />
          : phase !== 'done' && <Clock key="think" seconds={THINK_SECONDS} running={phase === 'think' && !busy} onEnd={timeUp} label="Thời gian suy nghĩ" />}
        {question.ai && <p className="text-center text-[11px] text-leaf">✨ Câu mới do AI soạn từ bài bạn đã học</p>}
        <QuestionBody question={question} outcome={outcome} removed={usedHint.current ? help.removed : undefined} onBusy={setBusy} onAnswer={(r) => answer(r)} />
        {outcome && (
          <div className={`space-y-1 rounded-[20px] p-3 ${skipped ? 'bg-petal' : outcome.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>
            <p className="flex items-center gap-1.5 font-semibold">{skipped ? 'Đã bỏ qua' : outcome.ok ? <><Check size={16} />Chính xác</> : <><X size={16} />Chưa đúng, câu này sẽ vào phần ôn lại</>}</p>
            {question.kind !== 'match' && !outcome.ok && <p className="select-text">Đáp án: <b>{rightAnswer(question)}</b><Say text={rightAnswer(question)} /></p>}
            {question.why && <p className="text-[12px] select-text">{question.why}</p>}
            {question.say && <p className="flex items-center gap-1 text-[12px]">Bạn đã nghe: <b>{question.say}</b><button type="button" className="chip" onClick={() => speak(question.say!, 0.6)}>Nghe chậm</button></p>}
            <div className="mt-1 flex gap-2">
              <button type="button" className="btn" onClick={onNext}>{index + 1 === questions.length ? 'Xem kết quả' : 'Câu tiếp'} (Enter)</button>
              <button type="button" className="chip" aria-pressed={held} onClick={() => setHeld(!held)}>{held ? 'Đang dừng lại xem' : 'Dừng lại xem'}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function Clock({ seconds, running, onEnd, label }: { seconds: number; running: boolean; onEnd: () => void; label: string }) {
  const left = useCountdown(seconds, running, onEnd)
  return (
    <div className={`flex items-center gap-2 tabular-nums ${left <= 10 ? 'text-rose-600' : 'text-neutral-500'}`}>
      <Timer size={14} /><span className="w-9 font-semibold">{left}s</span>
      <div className="flex-1"><Bar value={left} max={seconds} label={label} /></div>
    </div>
  )
}

function End({ plan, results, onClose }: { plan: ReviewPlan; results: Outcome[]; onClose: () => void }) {
  const [beat] = useState(() => {
    const scores = plan.parts.map(([part]) => {
      const mine = results.filter((r, i) => r.cards.length && partOf(plan.questions[i]!) === part)
      return { part, share: mine.length ? mine.filter((r) => r.ok).length / mine.length : 1 }
    }).filter((s) => s.share < 0.7).sort((a, b) => a.share - b.share)
    const counted = results.slice(0, plan.questions.length).filter((r) => r.cards.length)
    return closing(counted.filter((r) => r.ok).length, counted.length, scores[0]?.part ?? null)
  })
  useEffect(() => narrate(beat), [])
  return (
    <div className={`${FRAME} min-h-0 flex-1`}>
      <Teacher beat={beat} size="w-[140px]" />
      <Summary session={{ kind: 'review', label: 'Ôn với cô Globe', questions: plan.questions.slice(0, results.length) }} results={results.slice(0, plan.questions.length)} onClose={onClose} closeLabel="Về màn chính" />
    </div>
  )
}

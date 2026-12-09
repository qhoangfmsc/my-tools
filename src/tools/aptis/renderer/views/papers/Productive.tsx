/** Writing and Speaking: cannot be auto-graded right/wrong, so there is a timer, a model answer and AI grading. */
import { Play, Timer } from 'lucide-react'
import { useState } from 'react'
import type { Prompt, Scene, SpeakingSet, WritingSet } from '../../../shared/content'
import { Back, clock, PAGE, Say, useCountdown } from '../../components/ui'
import { SpokenAnswer } from '../../components/Voice'
import { WritingBox } from '../../components/WritingBox'
import { useAptis } from '../../store'

function Done({ label }: { label: string }) {
  const { act, open } = useAptis()
  const [saved, setSaved] = useState(false)
  return (
    <button type="button" className="btn w-full" disabled={saved} onClick={async () => {
      setSaved(true)
      await act({ type: 'finish', kind: 'exam', label, correct: 0, total: 0 })
      open(null)
    }}>Hoàn thành buổi luyện (điểm danh)</button>
  )
}

export function Writing({ data }: { data: WritingSet }) {
  const open = useAptis((s) => s.open)
  const [running, setRunning] = useState(false)
  const left = useCountdown(50 * 60, running, () => setRunning(false))
  const label = `Writing · ${data.title}`
  const box = (key: string, [question, model]: Prompt, range: [number, number], rows?: number) => <WritingBox key={key} id={`${data.id}:${key}`} label={label} question={question} model={model} range={range} rows={rows} />
  return (
    <div className={PAGE}>
      <div className="flex items-center justify-between gap-2">
        <Back onClick={() => open(null)}>{label}</Back>
        <button type="button" className="chip inline-flex items-center gap-1 tabular-nums" onClick={() => setRunning(!running)}>{running ? <Timer size={12} /> : <Play size={12} />}{clock(left)}</button>
      </div>
      {left === 0 && <p className="rounded-2xl bg-rose-50 p-2.5 text-rose-700">Hết 50 phút.</p>}
      <p className="panel">{data.club}</p>
      <h2>Part 1 · Trả lời ngắn (1–5 từ)</h2>
      {data.p1.map((p, i) => box(`1.${i}`, p, [1, 5], 1))}
      <h2>Part 2 · Đoạn ngắn</h2>
      {box('2', data.p2, [20, 30])}
      <h2>Part 3 · Chat nhóm</h2>
      {data.p3.map((p, i) => box(`3.${i}`, p, [30, 40]))}
      <h2>Part 4 · Hai email</h2>
      <p className="panel leading-relaxed select-text">{data.p4.notice}</p>
      {box('4a', [`${data.p4.informal[0]}\n(Thông báo: ${data.p4.notice})`, data.p4.informal[1]], [40, 50], 4)}
      {box('4b', [`${data.p4.formal[0]}\n(Thông báo: ${data.p4.notice})`, data.p4.formal[1]], [120, 150], 10)}
      <Done label={label} />
    </div>
  )
}

const Picture = ({ scene }: { scene: Scene }) => (
  <figure className="flex flex-1 flex-col items-center justify-center rounded-[20px] bg-gradient-to-b from-sky-100 to-amber-50 p-4">
    <div role="img" aria-label={scene.alt} className="text-center text-[34px] leading-snug whitespace-pre-line">{scene.art}</div>
    <details className="mt-1 text-center text-[11px] text-neutral-500"><summary className="cursor-pointer">Bí quá? Xem mô tả cảnh</summary>{scene.alt}<Say text={scene.alt} /></details>
  </figure>
)

export function Speaking({ data }: { data: SpeakingSet }) {
  const open = useAptis((s) => s.open)
  const label = `Speaking · ${data.title}`
  const ask = ([question, model]: Prompt, seconds: number) => <SpokenAnswer key={question} question={question} sample={model} seconds={seconds} label={label} />
  return (
    <div className={PAGE}>
      <Back onClick={() => open(null)}>{label}</Back>
      <p className="text-[12px] text-neutral-500">Bấm loa để nghe câu hỏi. Máy chép lại lời bạn nói; bấm “Chấm bài nói” để được nhận xét ngữ pháp, từ vựng, độ trôi chảy.</p>
      <h2>Part 1 · Thông tin cá nhân (30 giây/câu)</h2>
      {data.p1.map((p) => ask(p, 30))}
      <h2>Part 2 · Tả tranh (45 giây/câu)</h2>
      <div className="flex"><Picture scene={data.p2.scene} /></div>
      {data.p2.qs.map((p) => ask(p, 45))}
      <h2>Part 3 · So sánh hai tranh (45 giây/câu)</h2>
      <div className="flex gap-2">{data.p3.scenes.map((s) => <Picture key={s.alt} scene={s} />)}</div>
      {data.p3.qs.map((p) => ask(p, 45))}
      <h2>Part 4 · Chủ đề trừu tượng (chuẩn bị 1 phút, nói 2 phút)</h2>
      <div className="flex"><Picture scene={data.p4.scene} /></div>
      <ol className="panel list-decimal !pl-7">{data.p4.qs.map((q) => <li key={q}>{q}</li>)}</ol>
      <Preparation />
      {ask([data.p4.qs.join(' '), data.p4.model], 120)}
      <Done label={label} />
    </div>
  )
}

function Preparation() {
  const [running, setRunning] = useState(false)
  const [round, setRound] = useState(0)
  return running
    ? <Countdown key={round} onEnd={() => setRunning(false)} />
    : <button type="button" className="chip inline-flex items-center gap-1" onClick={() => (setRound(round + 1), setRunning(true))}><Timer size={12} />Đếm 1 phút chuẩn bị</button>
}

function Countdown({ onEnd }: { onEnd: () => void }) {
  const left = useCountdown(60, true, onEnd)
  return <p className="flex items-center gap-1 font-semibold tabular-nums"><Timer size={14} />Chuẩn bị {clock(left)}</p>
}

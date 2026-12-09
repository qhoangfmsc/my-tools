/** Speaking practice: record, the machine transcribes, compare with a model sentence or ask AI to grade. */
import { LoaderCircle, Mic, Sparkles, Square } from 'lucide-react'
import { useEffect, useState } from 'react'
import { reportError } from '../../../../core/renderer/store'
import type { Grade } from '../../shared/api'
import { compare, SPOKEN_PASS } from '../../shared/match'
import { api } from '../api'
import { useRecorder, type Recording } from '../recorder'
import { useAptis } from '../store'
import { GradeView } from './GradeView'
import { clock, Reveal, Say } from './ui'

export function MicButton({ max, label = 'Bấm để nói', onResult, onBusy, disabled }: { max: number; label?: string; onResult: (r: Recording) => void; onBusy?: (busy: boolean) => void; disabled?: boolean }) {
  const { phase, left, start, stop } = useRecorder(max, onResult)
  useEffect(() => {
    onBusy?.(phase !== 'idle')
  }, [phase])
  if (phase === 'recording') {
    return <button type="button" className="btn !bg-rose-600" onClick={stop}><Square size={12} />Xong <span className="tabular-nums opacity-80">{clock(left)}</span></button>
  }
  if (phase === 'working') return <button type="button" className="btn" disabled><LoaderCircle size={14} className="animate-spin" />Đang nghe lại…</button>
  return <button type="button" className="btn" disabled={disabled} onClick={start}><Mic size={14} />{label}</button>
}

/** A word the machine heard is green, one it did not is red. */
export function Heard({ target, recording }: { target: string; recording: Recording }) {
  if (!recording.text) return <p className="text-[12px] text-rose-600">Máy không nghe thấy gì. Kiểm tra micro rồi nói to hơn nhé.</p>
  const { words, score } = compare(target, recording.text)
  return (
    <div className="space-y-1">
      <p className="text-[15px] leading-relaxed">{words.map((w, i) => <span key={i} className={w.ok ? 'text-emerald-700' : 'font-semibold text-rose-600 underline decoration-wavy'}>{w.text} </span>)}</p>
      <p className="text-[12px] text-neutral-500">Máy nghe được: “{recording.text}” · khớp {Math.round(score * 100)}% {score >= SPOKEN_PASS ? '👍' : '– nghe mẫu rồi thử lại'}</p>
    </div>
  )
}

/** Repeat after a model sentence. */
export function SayBack({ text, vi }: { text: string; vi?: string }) {
  const [recording, setRecording] = useState<Recording | null>(null)
  return (
    <div className="space-y-2 rounded-[20px] bg-petal p-4 text-center">
      <p className="text-[17px] leading-relaxed font-semibold select-text">{text}</p>
      {vi && <p className="text-[12px] text-neutral-500">{vi}</p>}
      <div className="flex flex-wrap items-center justify-center gap-2"><Say text={text} slow size={18} /><MicButton max={20} label={recording ? 'Nói lại' : 'Nói theo'} onResult={setRecording} /></div>
      {recording && <><Heard target={text} recording={recording} /><audio controls src={recording.url} className="mx-auto h-8 w-full max-w-[320px]" /></>}
    </div>
  )
}

/** Answer freely by voice, with a model sentence and AI grading. */
export function SpokenAnswer({ question, sample, seconds, label }: { question: string; sample?: string; seconds: number; label: string }) {
  const act = useAptis((s) => s.act)
  const [recording, setRecording] = useState<Recording | null>(null)
  const [grade, setGrade] = useState<Grade | null>(null)
  const [busy, setBusy] = useState(false)
  const check = async () => {
    setBusy(true)
    try {
      const next = await api.ai.grade({ mode: 'speaking', task: question, target: `about ${seconds} seconds`, text: recording!.text, seconds: recording!.seconds })
      setGrade(next)
      await act({ type: 'finish', kind: 'talk', label, correct: 0, total: 0, level: next.level })
    } catch (error) {
      reportError(error)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="space-y-2 rounded-[20px] bg-petal p-3">
      <p className="flex items-start gap-1 text-[14px] font-medium"><Say text={question} /><span className="pt-1">{question}</span></p>
      <div className="flex flex-wrap items-center gap-2">
        <MicButton max={seconds} label={recording ? 'Trả lời lại' : `Trả lời (${seconds}s)`} onResult={(r) => (setRecording(r), setGrade(null))} />
        {recording?.text && <button type="button" className="chip inline-flex items-center gap-1 !text-leaf" disabled={busy} onClick={check} title="Gửi lời đã chép tới Claude qua Claude Code CLI">
          {busy ? <LoaderCircle size={12} className="animate-spin" /> : <Sparkles size={12} />}Chấm bài nói
        </button>}
        {sample && <Reveal label="Xem câu mẫu"><span className="basis-full rounded-2xl bg-emerald-50 p-2 select-text">{sample}<Say text={sample} slow /></span></Reveal>}
      </div>
      {recording && (
        <>
          <p className="select-text">{recording.text ? <>Bạn nói: “{recording.text}”</> : <span className="text-rose-600">Máy không nghe thấy gì, thử lại nhé.</span>}</p>
          <audio controls src={recording.url} className="h-8 w-full" />
        </>
      )}
      {grade && <GradeView grade={grade} note="Chấm trên lời máy chép lại, không chấm được phát âm." />}
    </div>
  )
}

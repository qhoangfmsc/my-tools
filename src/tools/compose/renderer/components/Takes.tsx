import { LoaderCircle, Mic, Pause, Play, Square, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { reportError } from '../../../../core/renderer/store'
import { formatTime, songName } from '../../shared/text'
import { LIMITS, type Song, type Take } from '../../shared/types'
import { api } from '../api'
import { useCompose } from '../store'
import type { Audio } from '../usePlayer'
import { selectedLyrics } from './Editor'
import { Delete } from './ui'

/** Chỉ một đoạn phát tại một thời điểm. */
let current: HTMLAudioElement | null = null

function TakeRow({ take }: { take: Take }) {
  const { renameTake, deleteTake, pending } = useCompose()
  const [state, setState] = useState<'idle' | 'loading' | 'playing'>('idle')
  const [position, setPosition] = useState(0)
  const media = useRef<HTMLAudioElement | null>(null)
  const url = useRef('')
  const busy = !!pending[`take:${take.id}`]

  useEffect(() => () => {
    media.current?.pause()
    if (current === media.current) current = null
    if (url.current) URL.revokeObjectURL(url.current)
  }, [])

  const toggle = async () => {
    if (state === 'playing') return media.current?.pause()
    try {
      if (!media.current) {
        setState('loading')
        const bytes = await api.takes.read(take.id)
        url.current = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'audio/wav' }))
        const audio = new Audio(url.current)
        audio.onplay = () => setState('playing')
        audio.onpause = () => setState('idle')
        audio.onended = () => setPosition(0)
        audio.ontimeupdate = () => setPosition(audio.currentTime)
        media.current = audio
      }
      if (current && current !== media.current) current.pause()
      current = media.current
      await media.current.play()
    } catch (error) {
      setState('idle')
      reportError(error)
    }
  }

  return (
    <li className="rounded-2xl bg-white p-2 shadow-[0_1px_4px_rgb(0_0_0/0.05)]">
      <div className="flex items-center gap-2">
        <button type="button" aria-label={state === 'playing' ? 'Tạm dừng' : 'Nghe lại'} className="ib ib-mini ib-dark" onClick={() => void toggle()}>
          {state === 'loading' ? <LoaderCircle size={14} className="animate-spin" /> : state === 'playing' ? <Pause size={14} /> : <Play size={14} />}
        </button>
        <input aria-label="Tên đoạn" className="min-w-0 flex-1 rounded-lg bg-transparent px-1.5 py-1 text-[13px] font-medium outline-none focus:bg-petal" defaultValue={take.label} maxLength={LIMITS.label} disabled={busy}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          onBlur={(e) => {
            const label = e.target.value.trim()
            if (!label) e.target.value = take.label
            else if (label !== take.label) void renameTake(take.id, label)
          }} />
        <span className="shrink-0 text-[11px] tabular-nums text-neutral-500">{formatTime(take.seconds)}</span>
        <Delete label="Xóa đoạn ghi" disabled={busy} onConfirm={() => void deleteTake(take.id)} />
      </div>
      {(state !== 'idle' || position > 0) && (
        <div className="mx-1 mt-1.5 h-1 overflow-hidden rounded-full bg-blush"><div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (position / Math.max(take.seconds, 0.1)) * 100)}%` }} /></div>
      )}
      <p className="px-1.5 pt-0.5 text-[10px] text-neutral-400">{new Date(take.createdAt).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</p>
    </li>
  )
}

function Clock({ since }: { since: number }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(timer)
  }, [])
  return <>{formatTime((now - since) / 1000)}</>
}

function Meter() {
  const level = useCompose((s) => s.level)
  return <div aria-hidden className="h-1.5 flex-1 overflow-hidden rounded-full bg-rose-100"><div className="h-full rounded-full bg-rose-500 transition-[width] duration-100" style={{ width: `${Math.round(level * 100)}%` }} /></div>
}

/** Ghi âm từng đoạn của bài: tên đoạn tự đặt, hoặc lấy câu đang bôi đen trong lời, hoặc "Đoạn N". */
export function Takes({ song, audio }: { song: Song; audio: Audio }) {
  const { takes: all, recording, backing, pending, startRecording, stopRecording, cancelRecording, set } = useCompose()
  const takes = useMemo(() => all.filter((t) => t.songId === song.id), [all, song.id])
  const [label, setLabel] = useState('')
  const hasMusic = song.mediaKind === 'file' && audio.ready
  const here = recording?.songId === song.id
  const elsewhere = recording && !here
  const withMusic = useRef(false)

  // Ghi xong (dù tự dừng vì hết giờ) thì tắt nhạc nền mà mình đã bật.
  useEffect(() => {
    if (!recording && withMusic.current) {
      withMusic.current = false
      audio.pause()
    }
  }, [recording])

  const start = async () => {
    await startRecording(song.id, label.trim() || selectedLyrics() || `Đoạn ${takes.length + 1}`)
    if (!useCompose.getState().recording) return
    setLabel('')
    if (backing && hasMusic) {
      withMusic.current = true
      await audio.play()
    }
  }

  return (
    <div className="panel space-y-2.5">
      <h2 className="!pt-0">Ghi âm từng đoạn</h2>
      {!here && (
        <div className="flex gap-2">
          <input aria-label="Tên đoạn sắp ghi" className="field min-w-0 flex-1" placeholder="Tên đoạn, vd: Verse 1" maxLength={LIMITS.label} value={label} disabled={!!elsewhere}
            onChange={(e) => setLabel(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void start()} />
          <button type="button" className="btn" disabled={!!elsewhere || !!pending.record} onClick={() => void start()}>
            {pending.record ? <LoaderCircle size={15} className="animate-spin" /> : <Mic size={15} />}Ghi âm
          </button>
        </div>
      )}
      {here && recording && (
        <div className="flex items-center gap-2 rounded-2xl bg-rose-50 p-2">
          <span className="size-2.5 shrink-0 animate-pulse rounded-full bg-rose-500" />
          <span className="max-w-[40%] truncate text-[12px] font-semibold text-rose-900">{recording.label}</span>
          <Meter />
          <span className="w-10 text-right text-[12px] font-semibold tabular-nums text-rose-900"><Clock since={recording.startedAt} /></span>
          <button type="button" className="btn !bg-rose-600" disabled={!!pending.stop} onClick={() => void stopRecording()}><Square size={13} />Dừng</button>
          <button type="button" aria-label="Hủy bản ghi" title="Hủy, không lưu" className="ib ib-mini ib-plain" onClick={cancelRecording}><X size={14} /></button>
        </div>
      )}
      {elsewhere && <p className="text-[12px] text-neutral-500">Đang ghi ở một bài khác. Dừng bản ghi đó trước khi ghi ở bài này.</p>}
      {!here && !elsewhere && (
        <p className="text-[11px] text-neutral-500">Bôi đen một câu trong lời rồi bấm Ghi âm: câu đó thành tên đoạn. Mỗi đoạn tối đa {LIMITS.takeSeconds / 60} phút.</p>
      )}
      {hasMusic && (
        <label className="flex cursor-pointer items-center gap-2 text-[12px]">
          <input type="checkbox" className="accent-brand" checked={backing} disabled={!!recording} onChange={(e) => set({ backing: e.target.checked })} />
          Phát nhạc nền khi ghi <span className="text-neutral-500">(nên đeo tai nghe)</span>
        </label>
      )}
      {takes.length > 0 && <ul className="space-y-1.5">{takes.map((t) => <TakeRow key={t.id} take={t} />)}</ul>}
      {takes.length === 0 && !here && <p className="text-[12px] text-neutral-500">Chưa có đoạn ghi nào cho “{songName(song)}”.</p>}
    </div>
  )
}

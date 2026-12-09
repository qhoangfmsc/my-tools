import { AudioLines, Hourglass, Link2, LoaderCircle, Mic, Music, Pause, Pencil, Play, Repeat, SkipForward, Square, Star, Timer, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { IconButton } from '../../../../core/renderer/components/ui/IconButton'
import { transposeChord } from '../../shared/chords'
import { lineKey, lineLabel, lyricBlocks } from '../../shared/lines'
import { formatTime } from '../../shared/text'
import type { Song, Take } from '../../shared/types'
import { beep } from '../beep'
import { useCompose } from '../store'
import { toggleTake, useTakePlayer } from '../takePlayer'
import type { Audio } from '../usePlayer'
import { useVocalMix, type VocalPart } from '../useVocalMix'
import { Delete } from '../../../../core/renderer/components/ui/Delete'

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const typing = (target: EventTarget | null) => target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
/** A line's representative take: the chosen best take, or the newest if none. */
const bestOf = (list: Take[] | undefined) => list?.find((t) => t.best) ?? list?.[0]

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

/** The line's text; if there are chords they show above in the right place, following the key being heard. */
function LineText({ parts, semitones }: { parts: { chord?: string; text: string }[]; semitones: number }) {
  if (!parts.some((p) => p.chord)) return <>{parts.map((p) => p.text).join('')}</>
  return (
    <>
      {parts.map((p, i) => (
        <span key={i} className="inline-flex flex-col align-bottom whitespace-pre-wrap">
          <span className="h-4 text-[11px] leading-4 font-bold text-brand">{p.chord ? transposeChord(p.chord, semitones) : ' '}</span>
          <span>{p.text}</span>
        </span>
      ))}
    </>
  )
}

/** One take: listen back, pick as best, delete. `text` only exists for an orphan take (an edited line); `onAttach` to reattach it to the selected line. */
function TakeRow({ take, text, n, onAttach }: { take: Take; text?: string; n?: number; onAttach?: () => void }) {
  const { deleteTake, setBest } = useCompose()
  const busy = useCompose((s) => !!s.pending[`take:${take.id}`])
  const player = useTakePlayer()
  const mine = player.id === take.id
  const playing = mine && !player.loading
  return (
    <li className="rounded-xl bg-white/80 px-1.5 py-1">
      <div className="flex items-center gap-1.5">
        <IconButton icon={mine && player.loading ? LoaderCircle : playing ? Pause : Play} size={13} className={`ib-mini ib-dark ${mine && player.loading ? '[&_svg]:animate-spin' : ''}`}
          tip={{ title: playing ? 'Tạm dừng' : 'Nghe lại', hint: 'Bản ghi giọng của câu này' }} onClick={() => void toggleTake(take.id)} />
        <span className="min-w-0 flex-1 truncate text-[12px] text-neutral-600" title={new Date(take.createdAt).toLocaleString('vi-VN')}>{text ?? `Bản ${n}`}</span>
        <span className="shrink-0 text-[11px] tabular-nums text-neutral-500">{formatTime(take.seconds)}</span>
        <IconButton icon={Star} size={14} className={`ib-mini ${take.best ? 'ib-on [&_svg]:fill-current' : 'ib-plain'}`} disabled={busy} align="right"
          tip={{ title: take.best ? 'Bỏ chọn bản hay nhất' : 'Chọn là bản hay nhất', hint: 'Bản hay nhất được dùng khi nghe cả bài' }} onClick={() => void setBest(take.id, !take.best)} />
        {onAttach && <IconButton icon={Link2} size={13} className="ib-mini ib-plain" disabled={busy} align="right" tip={{ title: 'Gắn vào câu đang chọn', hint: 'Dùng khi bạn đã sửa chữ của câu này' }} onClick={onAttach} />}
        <Delete label="Xóa bản ghi" disabled={busy} onConfirm={() => void deleteTake(take.id)} />
      </div>
      {mine && <div className="mx-1 mt-1 h-1 overflow-hidden rounded-full bg-blush"><div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (player.position / Math.max(take.seconds, 0.1)) * 100)}%` }} /></div>}
    </li>
  )
}

interface Props {
  song: Song
  audio: Audio
  semitones: number
  marks: Record<string, number>
  onMarks: (marks: Record<string, number>) => void
  onWrite: () => void
}

/**
 * Sing and record line by line of the lyrics. Each line is a row with its own record button; the takes sit right under their line,
 * matched by the line's text (editing a line moves old takes to the "edited lines" section).
 * A line can have a time mark in the music: recording jumps the music to that mark, and while the music plays the line lights up in step.
 */
export function Lines({ song, audio, semitones, marks, onMarks, onWrite }: Props) {
  const { takes: all, recording, backing, countIn, loop, vocals, pending, startRecording, stopRecording, renameTake, setBest, set } = useCompose()
  const player = useTakePlayer()
  const blocks = useMemo(() => lyricBlocks(song.content), [song.content])
  const sentences = useMemo(() => blocks.flatMap((b, at) => (b.kind === 'line' ? [{ ...b, at }] : [])), [blocks])
  const mine = useMemo(() => all.filter((t) => t.songId === song.id), [all, song.id])
  const byKey = useMemo(() => {
    const map = new Map<string, Take[]>()
    for (const t of mine) map.set(lineKey(t.label), [...(map.get(lineKey(t.label)) ?? []), t])
    return map
  }, [mine])
  const orphans = useMemo(() => {
    const keys = new Set(sentences.map((s) => s.key))
    return mine.filter((t) => !keys.has(lineKey(t.label)))
  }, [mine, sentences])
  const done = sentences.filter((s) => byKey.has(s.key)).length

  const [sel, setSel] = useState(0)
  const [recAt, setRecAt] = useState<number | null>(null)
  const [count, setCount] = useState<number | null>(null)
  const aborted = useRef(false)
  const withMusic = useRef(false)
  const listenWithMusic = useRef(false)
  const rows = useRef<(HTMLLIElement | null)[]>([])
  const here = recording?.songId === song.id
  const elsewhere = !!recording && !here
  const hasMusic = song.mediaKind === 'file' && audio.ready
  const current = Math.min(sel, Math.max(0, sentences.length - 1))
  const line = sentences[current]
  const markOf = (i: number) => marks[sentences[i]?.key ?? '']
  // A recording keeps running when the mode changes: when returning, find the line being recorded by its text.
  const liveAt = here ? (recAt !== null && sentences[recAt]?.key === lineKey(recording.label) ? recAt : sentences.findIndex((s) => s.key === lineKey(recording.label))) : -1
  const latest = (i: number) => bestOf(byKey.get(sentences[i]?.key ?? ''))
  const listening = !!line && !!byKey.get(line.key)?.some((t) => t.id === player.id) && !player.loading

  // Lines that have marks, in music order: to know which line is coming and where each line ends.
  const marked = useMemo(() => sentences.flatMap((s, i) => (marks[s.key] === undefined ? [] : [{ i, at: marks[s.key]! }])).sort((a, b) => a.at - b.at), [sentences, marks])
  const playingAt = audio.playing ? marked.reduce((found, m) => (m.at <= audio.time + 0.05 ? m.i : found), -1) : -1
  const loopRange = (i: number) => {
    const start = markOf(i)
    if (start === undefined) return null
    const next = marked.map((m) => m.at).filter((t) => t > start + 0.5)
    return { start, end: next.length ? Math.min(...next) : Math.min(audio.duration, start + 12) }
  }

  // The recorded voice of each marked line, to listen to the whole song.
  const vocalParts = useMemo<VocalPart[]>(() => marked.flatMap((m) => {
    const take = bestOf(byKey.get(sentences[m.i]!.key))
    return take ? [{ at: m.at, take: take.id, seconds: take.seconds }] : []
  }), [marked, byKey, sentences])
  useVocalMix(vocals && hasMusic && !recording, audio, vocalParts)

  // After recording (even if it stopped on its own at the time limit) turn off the background music that I started.
  useEffect(() => {
    if (!recording && withMusic.current) {
      withMusic.current = false
      audio.pause()
    }
  }, [recording])
  // Listen back with music: when the take ends, turn off the music.
  useEffect(() => {
    if (!player.id && listenWithMusic.current) {
      listenWithMusic.current = false
      audio.pause()
    }
  }, [player.id])
  // Loop a line: if the music runs past the end of the line (or before its start) go back to the mark of the selected line.
  useEffect(() => {
    const range = loop && audio.playing ? loopRange(current) : null
    if (range && (audio.time >= range.end || audio.time < range.start - 0.3)) audio.seek(range.start)
  }, [audio.time, audio.playing, loop, current])
  useEffect(() => {
    rows.current[current]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    // When recording starts the row expands (adding a level bar): scroll back so it is not covered by the toolbar.
  }, [current, liveAt])
  useEffect(() => {
    if (playingAt >= 0) rows.current[playingAt]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [playingAt])

  const start = async (i: number) => {
    const target = sentences[i]
    if (!target || elsewhere || pending.record) return
    setSel(i)
    const at = marks[target.key]
    if (backing && hasMusic && at !== undefined) audio.seek(at)
    if (countIn) {
      aborted.current = false
      for (const n of [3, 2, 1]) {
        setCount(n)
        beep(n === 1)
        await sleep(700)
        if (aborted.current) return setCount(null)
      }
      setCount(null)
    }
    await startRecording(song.id, lineLabel(target.text))
    if (!useCompose.getState().recording) return
    setRecAt(i)
    if (backing && hasMusic) {
      withMusic.current = true
      await audio.play()
    }
  }
  const toggle = async (i: number) => {
    if (count !== null) {
      aborted.current = true
      return
    }
    return here ? stopRecording() : start(i)
  }
  const next = async () => {
    if (here) {
      await stopRecording()
      if (current + 1 < sentences.length) await start(current + 1)
    } else setSel(Math.min(sentences.length - 1, current + 1))
  }
  const listen = () => {
    const take = latest(current)
    if (!take) return
    const starting = !listening
    void toggleTake(take.id)
    const at = markOf(current)
    if (starting && backing && hasMusic && at !== undefined) {
      listenWithMusic.current = true
      audio.seek(at)
      void audio.play()
    }
  }
  const star = () => {
    const list = line ? byKey.get(line.key) : undefined
    const target = list?.find((t) => t.id === player.id) ?? bestOf(list)
    if (target) void setBest(target.id, !target.best)
  }
  /** Set mark: this line starts where the music is now; then move to the next line to mark on while listening. */
  const mark = () => {
    if (!hasMusic || !line) return
    onMarks({ ...marks, [line.key]: Math.round(audio.now() * 10) / 10 })
    setSel(Math.min(sentences.length - 1, current + 1))
  }
  const clearMark = (i: number) => {
    const { [sentences[i]!.key]: _gone, ...rest } = marks
    onMarks(rest)
  }
  const toggleLoop = () => {
    set({ loop: !loop })
    const range = !loop ? loopRange(current) : null
    if (range) {
      audio.seek(range.start)
      void audio.play()
    }
  }

  // Mnemonic shortcuts, only when not typing text. Every key is in the tooltip of its button.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (typing(e.target) || e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return
      const key = e.key.toLowerCase()
      if (!['arrowup', 'arrowdown', 'r', 'p', 'n', 's', 't', 'l', 'b', 'c', 'v'].includes(key)) return
      e.preventDefault()
      ;(document.activeElement as HTMLElement | null)?.blur()
      if (key === 'arrowdown') setSel(Math.min(sentences.length - 1, current + 1))
      else if (key === 'arrowup') setSel(Math.max(0, current - 1))
      else if (key === 'r') void toggle(current)
      else if (key === 'p') listen()
      else if (key === 'n') void next()
      else if (key === 's') star()
      else if (key === 't') mark()
      else if (key === 'l' && hasMusic) toggleLoop()
      else if (key === 'b' && hasMusic && !recording) set({ backing: !backing })
      else if (key === 'c') set({ countIn: !countIn })
      else if (key === 'v' && hasMusic) set({ vocals: !vocals })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (!sentences.length) {
    return (
      <div className="panel grid justify-items-center gap-3 py-10 text-center text-neutral-500">
        <Mic size={28} className="text-brand/50" />
        <p>Chưa có lời để hát.<br />Viết lời trước, mỗi dòng hoặc mỗi câu sẽ thành một câu để thu âm.</p>
        <IconButton icon={Pencil} className="ib-dark" tip={{ title: 'Soạn lời', keys: 'Command+1' }} onClick={onWrite} />
      </div>
    )
  }

  const divider = <span aria-hidden className="mx-0.5 h-5 w-px bg-black/10" />
  return (
    <div className="@container space-y-2">
      {/* Action bar of the selected line, on top: icons only; hover to see the name and shortcut. */}
      <div className="flex flex-wrap items-center justify-center gap-0.5 rounded-full bg-petal p-1.5">
        <IconButton icon={here ? Square : Mic} size={here ? 15 : 17} className={`ib-dark ${here ? '!bg-rose-600 [&_svg]:fill-current' : ''}`} disabled={elsewhere || !!pending.stop}
          tip={{ title: here ? 'Dừng ghi' : 'Ghi âm', hint: 'Câu đang chọn; bấm lại để dừng', keys: 'R' }} onClick={() => void toggle(current)} />
        <IconButton icon={listening ? Pause : Play} disabled={!latest(current)} tip={{ title: listening ? 'Tạm dừng' : 'Nghe lại', hint: 'Bản hay nhất (hoặc mới nhất) của câu', keys: 'P' }} onClick={listen} />
        <IconButton icon={SkipForward} disabled={!here && current >= sentences.length - 1}
          tip={{ title: here ? 'Dừng và ghi câu kế' : 'Câu kế', hint: 'Mũi tên lên xuống để chọn câu', keys: 'N' }} onClick={() => void next()} />
        <IconButton icon={Star} className={latest(current)?.best ? '[&_svg]:fill-current' : ''} active={!!latest(current)?.best} disabled={!latest(current)}
          tip={{ title: 'Chọn bản hay nhất', hint: 'Đánh dấu bản đang nghe (hoặc mới nhất) của câu', keys: 'S' }} onClick={star} />
        {hasMusic && (
          <>
            {divider}
            <IconButton icon={Timer} tip={{ title: 'Gắn mốc thời gian', hint: 'Câu này bắt đầu ở chỗ nhạc đang chạy, rồi sang câu kế', keys: 'T' }} onClick={mark} />
            <IconButton icon={Repeat} active={loop} disabled={markOf(current) === undefined}
              tip={{ title: loop ? 'Lặp câu: bật' : 'Lặp câu: tắt', hint: markOf(current) === undefined ? 'Gắn mốc cho câu này trước' : 'Nhạc lặp lại đúng đoạn của câu đang chọn để tập', keys: 'L' }} onClick={toggleLoop} />
            <IconButton icon={Music} active={backing} disabled={!!recording} tip={{ title: backing ? 'Nhạc nền: bật' : 'Nhạc nền: tắt', hint: 'Phát nhạc khi ghi và khi nghe lại (nên đeo tai nghe)', keys: 'B' }} onClick={() => set({ backing: !backing })} />
            <IconButton icon={AudioLines} active={vocals} tip={{ title: vocals ? 'Kèm giọng mình: bật' : 'Kèm giọng mình: tắt', hint: 'Khi nghe nhạc, giọng đã thu của các câu có mốc sẽ vang lên đúng chỗ', keys: 'V' }} onClick={() => set({ vocals: !vocals })} />
          </>
        )}
        {divider}
        <IconButton icon={Hourglass} active={countIn} tip={{ title: countIn ? 'Đếm nhịp: bật' : 'Đếm nhịp: tắt', hint: 'Đếm 3-2-1 trước khi bắt đầu ghi', keys: 'C' }} onClick={() => set({ countIn: !countIn })} />
      </div>
      <div className="flex items-center gap-2 px-1" title="Số câu đã có bản ghi">
        <div aria-hidden className="h-1 flex-1 overflow-hidden rounded-full bg-blush"><div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${(done / sentences.length) * 100}%` }} /></div>
        <span className="shrink-0 text-[11px] tabular-nums text-neutral-500">{done}/{sentences.length}</span>
      </div>
      {elsewhere && <p className="px-1 text-[12px] text-neutral-500">Đang ghi ở một bài khác. Dừng bản ghi đó trước.</p>}

      <ul data-suggest className="space-y-1">
        {blocks.map((b, at) => {
          if (b.kind === 'heading') return <li key={at} className="px-1 pt-3 text-[11px] font-bold tracking-[0.08em] text-brand uppercase">{b.text}</li>
          const i = sentences.findIndex((s) => s.at === at)
          const list = byKey.get(b.key) ?? []
          const live = liveAt === i
          const active = i === current
          const time = marks[b.key]
          return (
            <li key={at} ref={(el) => void (rows.current[i] = el)} aria-current={active}
              className={`scroll-mb-4 rounded-2xl p-2 transition ${live ? 'bg-rose-50' : playingAt === i ? 'bg-brand/10 ring-1 ring-brand/40' : active ? 'bg-blush' : 'bg-petal/60 hover:bg-petal'}`} onClick={() => setSel(i)}>
              <div className="flex items-center gap-2.5">
                {count !== null && active ? (
                  <button type="button" aria-label="Hủy đếm nhịp" onClick={() => void toggle(i)} className="ib ib-dark text-[16px] font-bold">{count}</button>
                ) : (
                  <IconButton icon={live ? Square : Mic} size={live ? 14 : 16} className={`ib-dark ${live ? '!bg-rose-600 [&_svg]:fill-current' : ''}`} disabled={elsewhere || (here && !live) || !!pending.stop}
                    tip={{ title: live ? 'Dừng ghi' : 'Ghi âm câu này', hint: live ? 'Lưu bản ghi vào câu này' : 'Hát câu này; ghi nhiều lần để chọn bản hay nhất', keys: 'R' }}
                    onClick={() => void toggle(i)} />
                )}
                <p className="min-w-0 flex-1 text-[15px] leading-snug"><LineText parts={b.parts} semitones={semitones} /></p>
                {time !== undefined && (
                  <span className="group/mark flex shrink-0 items-center">
                    <IconButton icon={Timer} size={12} className="ib-mini ib-plain" align="right" disabled={!hasMusic}
                      tip={{ title: `Mốc ${formatTime(time)}`, hint: 'Bấm để nhảy nhạc tới mốc này' }} onClick={() => audio.seek(time)} />
                    <span className="text-[11px] tabular-nums text-neutral-500">{formatTime(time)}</span>
                    <button type="button" aria-label="Xóa mốc" title="Xóa mốc" onClick={(e) => { e.stopPropagation(); clearMark(i) }} className="hidden cursor-pointer text-neutral-400 hover:text-rose-600 group-hover/mark:block"><X size={12} /></button>
                  </span>
                )}
                {list.length > 0 && <span aria-label={`${list.length} bản ghi`} className="flex shrink-0 items-center gap-0.5 text-[11px] text-neutral-500"><Mic size={11} />{list.length}</span>}
              </div>
              {live && recording && (
                <div className="mt-2 flex items-center gap-2 pl-[46px]">
                  <span className="size-2 shrink-0 animate-pulse rounded-full bg-rose-500" />
                  <Meter />
                  <span className="w-10 text-right text-[12px] font-semibold tabular-nums text-rose-900"><Clock since={recording.startedAt} /></span>
                </div>
              )}
              {list.length > 0 && <ul className="mt-1.5 space-y-1 pl-[46px]">{list.map((t, k) => <TakeRow key={t.id} take={t} n={list.length - k} />)}</ul>}
            </li>
          )
        })}
      </ul>

      {orphans.length > 0 && (
        <details className="panel !p-2.5">
          <summary className="cursor-pointer text-[12px] font-semibold text-neutral-600">{orphans.length} bản ghi của câu đã sửa hoặc xóa</summary>
          <ul className="mt-2 space-y-1">{orphans.map((t) => <TakeRow key={t.id} take={t} text={t.label} onAttach={() => void renameTake(t.id, lineLabel(line!.text))} />)}</ul>
        </details>
      )}
    </div>
  )
}

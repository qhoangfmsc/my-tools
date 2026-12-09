import { ExternalLink, FileAudio, Link2, LoaderCircle, Minus, Music, Pause, Play, Plus, RotateCcw, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { IconButton } from '../../../../core/renderer/components/ui/IconButton'
import { Tooltip } from '../../../../core/renderer/components/ui/Tooltip'
import { LIMITS, type Song } from '../../shared/types'
import { formatTime, semitoneLabel } from '../../shared/text'
import { youtubeEmbed, youtubeWatch } from '../../shared/youtube'
import type { Audio } from '../usePlayer'
import { useCompose } from '../store'
import { Delete } from '../../../../core/renderer/components/ui/Delete'

function LinkForm({ onSubmit, onCancel, busy }: { onSubmit: (url: string) => Promise<boolean>; onCancel: () => void; busy: boolean }) {
  const [url, setUrl] = useState('')
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (await onSubmit(url)) setUrl('')
  }
  return (
    <form className="flex items-center gap-1.5" onSubmit={submit} onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), onCancel())}>
      <input aria-label="Link YouTube" autoFocus className="field min-w-0 flex-1 !py-1.5" placeholder="Dán link YouTube rồi nhấn Enter…" maxLength={LIMITS.url} value={url} onChange={(e) => setUrl(e.target.value)} />
      <Tooltip tip={{ title: 'Gắn link', keys: 'Return' }}>
        <button type="submit" aria-label="Gắn link" className="ib ib-dark" disabled={busy || !url.trim()}>
          {busy ? <LoaderCircle size={16} className="animate-spin" /> : <Link2 size={16} />}
        </button>
      </Tooltip>
      <IconButton icon={X} className="ib-plain" tip={{ title: 'Đóng', keys: 'Escape' }} onClick={onCancel} />
    </form>
  )
}

/** Key: number of semitones raised (+) or lowered (−); the song's tempo stays the same. */
function ToneControl({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const set = (n: number) => onChange(Math.max(-LIMITS.semitones, Math.min(LIMITS.semitones, n)))
  return (
    <div className="flex shrink-0 items-center rounded-full bg-white p-0.5 shadow-[0_2px_8px_rgb(0_0_0/0.06)]">
      <IconButton icon={Minus} size={14} className="ib-mini ib-plain" disabled={value <= -LIMITS.semitones} tip={{ title: 'Hạ tone', hint: 'Xuống nửa cung, giữ nguyên tốc độ; hợp âm đổi theo' }} onClick={() => set(value - 1)} />
      <Tooltip tip={{ title: 'Tone', hint: 'Số nửa cung nâng hoặc hạ; 2 nửa cung = 1 cung' }}>
        <output aria-label="Tone hiện tại" className={`w-11 text-center text-[13px] font-semibold tabular-nums ${value ? 'text-brand' : ''}`}>{semitoneLabel(value)}</output>
      </Tooltip>
      <IconButton icon={Plus} size={14} className="ib-mini ib-plain" disabled={value >= LIMITS.semitones} tip={{ title: 'Nâng tone', hint: 'Lên nửa cung, giữ nguyên tốc độ; hợp âm đổi theo' }} onClick={() => set(value + 1)} />
      {value !== 0 && <IconButton icon={RotateCcw} size={13} className="ib-mini ib-plain" tip={{ title: 'Về tone gốc' }} onClick={() => set(0)} />}
    </div>
  )
}

/** Song music: a YouTube link (play only) or a file on the machine (playable, key changeable). One row of icons to stay compact. */
export function MediaPanel({ song, audio, semitones, onSemitones, side = false }: { song: Song; audio: Audio; semitones: number; onSemitones: (value: number) => void; side?: boolean }) {
  const { pending, setYoutube, pickFile, clearMedia } = useCompose()
  const busy = !!pending[`media:${song.id}`]
  const [linking, setLinking] = useState(false)
  const youtube = song.mediaKind === 'youtube'
  const file = song.mediaKind === 'file'
  const none = song.mediaKind === 'none'

  const attach = async (url: string) => {
    const ok = await setYoutube(song.id, url)
    if (ok) setLinking(false)
    return ok
  }

  const actions = (
    <span className="ml-auto flex shrink-0 items-center gap-0.5">
      {youtube && (
        <Tooltip tip={{ title: 'Mở trên YouTube', hint: 'Video không phát được ở đây thì xem ở YouTube' }} align="right">
          <a href={youtubeWatch(song.mediaRef)} target="_blank" rel="noreferrer" aria-label="Mở trên YouTube" className="ib ib-plain"><ExternalLink size={16} /></a>
        </Tooltip>
      )}
      <IconButton icon={Link2} className={linking ? 'ib-on' : 'ib-plain'} disabled={busy} align="right"
        tip={{ title: 'Dùng link YouTube', hint: none ? 'Chỉ phát được, không đổi tone' : 'Thay nhạc hiện tại' }} onClick={() => setLinking(!linking)} />
      <IconButton icon={FileAudio} className="ib-plain" disabled={busy} align="right"
        tip={{ title: 'Chọn file âm thanh', hint: 'mp3, m4a, wav, flac… Có file thì đổi tone, gắn mốc, lặp câu được' }} onClick={() => void pickFile(song.id)} />
      {!none && <Delete label="Gỡ nhạc" disabled={busy} onConfirm={() => void clearMedia(song.id)} />}
    </span>
  )
  const status = (
    <>
      {file && audio.loading && <span className="flex flex-1 items-center gap-2 text-[12px] text-neutral-500"><LoaderCircle size={14} className="animate-spin" />Đang nạp nhạc…</span>}
      {file && audio.error && <span role="alert" className="flex-1 text-[12px] text-rose-600">{audio.error}</span>}
      {(none || youtube) && <span className="min-w-0 flex-1 truncate text-[13px] text-neutral-500">{youtube ? (side ? '' : 'Nhạc từ YouTube') : 'Chưa có nhạc'}</span>}
    </>
  )
  const play = file && audio.ready && (
    <IconButton icon={audio.playing ? Pause : Play} className="ib-dark" tip={{ title: audio.playing ? 'Tạm dừng nhạc' : 'Phát nhạc', hint: song.mediaName, keys: 'M' }} onClick={() => (audio.playing ? audio.pause() : void audio.play())} />
  )
  const slider = file && audio.ready && (
    <input type="range" aria-label="Vị trí bài nhạc" className="min-w-[90px] flex-1 accent-brand" min={0} max={audio.duration} step={0.1} value={audio.time} onChange={(e) => audio.seek(Number(e.target.value))} />
  )
  const clock = file && audio.ready && <span className="w-[68px] shrink-0 text-right text-[11px] tabular-nums text-neutral-500">{formatTime(audio.time)} / {formatTime(audio.duration)}</span>
  const tone = file && audio.ready && <ToneControl value={semitones} onChange={onSemitones} />
  const player = youtube && (
    <div className={`aspect-video overflow-hidden bg-black ${side ? 'w-full rounded-2xl' : 'w-56 max-w-full rounded-xl'}`}>
      <iframe key={song.mediaRef} title="Nhạc từ YouTube" src={youtubeEmbed(song.mediaRef)} className="size-full border-0"
        allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
    </div>
  )

  // Right column: stacked vertically, one thing per row. Narrow space (one column): compact on one horizontal row.
  if (side) {
    return (
      <div className="panel space-y-2 !p-2.5">
        <div className="flex items-center gap-1.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-brand"><Music size={16} /></span>
          {status}
          {actions}
        </div>
        {linking && <LinkForm onSubmit={attach} busy={busy} onCancel={() => setLinking(false)} />}
        {file && audio.ready && (
          <>
            <div className="flex items-center gap-2.5">{play}{slider}</div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] tabular-nums text-neutral-500">{formatTime(audio.time)} / {formatTime(audio.duration)}</span>
              {tone}
            </div>
          </>
        )}
        {player}
      </div>
    )
  }
  return (
    <div className="panel space-y-2 !p-2">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-brand"><Music size={16} /></span>
        {play}{slider}{clock}{tone}
        {status}
        {actions}
      </div>
      {linking && <LinkForm onSubmit={attach} busy={busy} onCancel={() => setLinking(false)} />}
      {player}
    </div>
  )
}

import { ExternalLink, FileAudio, Link2, LoaderCircle, Minus, Music, Pause, Play, Plus, RotateCcw } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { LIMITS, type Song } from '../../shared/types'
import { formatTime, semitoneLabel } from '../../shared/text'
import { youtubeEmbed, youtubeWatch } from '../../shared/youtube'
import type { Audio } from '../usePlayer'
import { useCompose } from '../store'
import { Action, Delete, Tool } from './ui'

/** `onCancel` có nghĩa là form vừa được người dùng mở ra nên nhận focus; form luôn hiện sẵn thì không giành focus của tên bài. */
function LinkForm({ onSubmit, onCancel, busy }: { onSubmit: (url: string) => Promise<boolean>; onCancel?: () => void; busy: boolean }) {
  const [url, setUrl] = useState('')
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (await onSubmit(url)) setUrl('')
  }
  return (
    <form className="flex gap-2" onSubmit={submit}>
      <input aria-label="Link YouTube" autoFocus={!!onCancel} className="field min-w-0 flex-1" placeholder="Dán link YouTube…" maxLength={LIMITS.url} value={url} onChange={(e) => setUrl(e.target.value)} />
      <button type="submit" className="btn" disabled={busy || !url.trim()}>
        {busy ? <LoaderCircle size={15} className="animate-spin" /> : <Link2 size={15} />}Gắn
      </button>
      {onCancel && <button type="button" className="btn btn-soft" onClick={onCancel}>Hủy</button>}
    </form>
  )
}

/** Tone: số nửa cung nâng (+) hoặc hạ (−); tốc độ bài giữ nguyên. */
function ToneControl({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const set = (n: number) => onChange(Math.max(-LIMITS.semitones, Math.min(LIMITS.semitones, n)))
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[12px] font-semibold">Tone</span>
      <div className="flex items-center rounded-full bg-white p-0.5 shadow-[0_2px_8px_rgb(0_0_0/0.06)]">
        <Tool icon={Minus} tip={{ title: 'Hạ tone', hint: 'Xuống 1 nửa cung' }} disabled={value <= -LIMITS.semitones} onClick={() => set(value - 1)} />
        <output aria-label="Tone hiện tại" className={`w-14 text-center text-[13px] font-semibold tabular-nums ${value ? 'text-brand' : ''}`}>{semitoneLabel(value)}</output>
        <Tool icon={Plus} tip={{ title: 'Nâng tone', hint: 'Lên 1 nửa cung' }} disabled={value >= LIMITS.semitones} onClick={() => set(value + 1)} />
      </div>
      <span className="text-[11px] text-neutral-500">nửa cung (2 nửa cung = 1 cung)</span>
      {value !== 0 && <Tool icon={RotateCcw} tip={{ title: 'Về tone gốc' }} onClick={() => set(0)} />}
    </div>
  )
}

/** Nhạc của bài: link YouTube (chỉ phát) hoặc file trên máy (phát được, đổi tone được). */
export function MediaPanel({ song, audio, semitones, onSemitones }: { song: Song; audio: Audio; semitones: number; onSemitones: (value: number) => void }) {
  const { pending, setYoutube, pickFile, clearMedia } = useCompose()
  const busy = !!pending[`media:${song.id}`]
  const [linking, setLinking] = useState(false)
  const youtube = song.mediaKind === 'youtube'
  const file = song.mediaKind === 'file'

  const attach = async (url: string) => {
    const ok = await setYoutube(song.id, url)
    if (ok) setLinking(false)
    return ok
  }

  return (
    <div className="panel space-y-3">
      <div className="flex items-center gap-2">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-brand"><Music size={16} /></span>
        <p className="min-w-0 flex-1 truncate text-[13px] font-semibold">
          {file ? song.mediaName : youtube ? 'Nhạc từ YouTube' : 'Nhạc cho bài này'}
        </p>
        {youtube && (
          <a href={youtubeWatch(song.mediaRef)} target="_blank" rel="noreferrer" aria-label="Mở trên YouTube" title="Mở trên YouTube"
            className="grid size-8 place-items-center rounded-full text-neutral-500 hover:text-brand"><ExternalLink size={15} /></a>
        )}
        {song.mediaKind !== 'none' && (
          <>
            <Tool icon={Link2} tip={{ title: 'Dùng link YouTube', hint: 'Thay nhạc hiện tại' }} on={linking} disabled={busy} onClick={() => setLinking(!linking)} />
            <Tool icon={FileAudio} tip={{ title: 'Chọn file âm thanh', hint: 'Thay nhạc hiện tại' }} disabled={busy} onClick={() => void pickFile(song.id)} />
            <Delete label="Gỡ nhạc" disabled={busy} onConfirm={() => void clearMedia(song.id)} />
          </>
        )}
      </div>

      {song.mediaKind === 'none' && (
        <>
          <LinkForm onSubmit={attach} busy={busy} />
          <div className="flex items-center gap-2">
            <Action soft icon={FileAudio} busy={busy} onClick={() => void pickFile(song.id)}>Chọn file âm thanh</Action>
            <span className="text-[12px] text-neutral-500">mp3, m4a, wav, flac… Đổi tone được với file.</span>
          </div>
        </>
      )}
      {linking && song.mediaKind !== 'none' && <LinkForm onSubmit={attach} busy={busy} onCancel={() => setLinking(false)} />}

      {youtube && (
        <>
          <div className="aspect-video overflow-hidden rounded-2xl bg-black">
            <iframe key={song.mediaRef} title="Nhạc từ YouTube" src={youtubeEmbed(song.mediaRef)} className="size-full border-0"
              allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
          </div>
          <p className="text-[11px] text-neutral-500">YouTube chỉ phát nguyên bản; muốn hạ hay nâng tone, hãy dùng file âm thanh của bài đó. Video không phát được (chủ video cấm nhúng) thì bấm biểu tượng mở trên YouTube ở góc.</p>
        </>
      )}

      {file && (
        <>
          {audio.loading && <p className="flex items-center gap-2 text-[12px] text-neutral-500"><LoaderCircle size={14} className="animate-spin" />Đang nạp nhạc…</p>}
          {audio.error && <p role="alert" className="text-[12px] text-rose-600">{audio.error}</p>}
          {audio.ready && (
            <>
              <div className="flex items-center gap-2.5">
                <button type="button" aria-label={audio.playing ? 'Tạm dừng' : 'Phát nhạc'} className="ib ib-dark" onClick={() => (audio.playing ? audio.pause() : void audio.play())}>
                  {audio.playing ? <Pause size={16} /> : <Play size={16} />}
                </button>
                <input type="range" aria-label="Vị trí bài nhạc" className="min-w-0 flex-1 accent-brand" min={0} max={audio.duration} step={0.1} value={audio.time}
                  onChange={(e) => audio.seek(Number(e.target.value))} />
                <span className="w-[84px] shrink-0 text-right text-[11px] tabular-nums text-neutral-500">{formatTime(audio.time)} / {formatTime(audio.duration)}</span>
              </div>
              <ToneControl value={semitones} onChange={onSemitones} />
            </>
          )}
        </>
      )}
    </div>
  )
}

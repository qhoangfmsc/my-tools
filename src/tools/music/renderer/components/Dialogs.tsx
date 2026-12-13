import { useState, type FormEvent } from 'react'
import { Popup } from '../../../../core/renderer/components/ui/Popup'
import { LIMITS, type Track } from '../../shared/types'
import { useMusic } from '../store'

function LinkForm({ close }: { close: () => void }) {
  const [url, setUrl] = useState('')
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    if (await useMusic.getState().addLink(url, title)) close()
    else setBusy(false)
  }
  return (
    <form className="space-y-2 text-[13px]" onSubmit={submit}>
      <input aria-label="Link nhạc" className="field w-full" placeholder="https://…" autoFocus value={url} onChange={(e) => setUrl(e.target.value)} />
      <input aria-label="Tên bài" className="field w-full" placeholder="Tên bài (để trống thì app tự đặt)" maxLength={LIMITS.name} value={title} onChange={(e) => setTitle(e.target.value)} />
      <p className="text-[11px] text-neutral-500">Link file nhạc (mp3, m4a…) phát ngay trong app, nghe nền được. Link YouTube và trang khác được lưu lại, bấm vào thì mở trên trình duyệt.</p>
      <button type="submit" className="btn w-full justify-center" disabled={busy || !url.trim()}>Lưu link</button>
    </form>
  )
}

function EditForm({ track, close }: { track: Track; close: () => void }) {
  const [title, setTitle] = useState(track.title)
  const [artist, setArtist] = useState(track.artist)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (await useMusic.getState().edit(track.id, { title, artist })) close()
  }
  return (
    <form className="space-y-2 text-[13px]" onSubmit={submit}>
      <input aria-label="Tên bài" className="field w-full" placeholder="Tên bài" autoFocus maxLength={LIMITS.name} value={title} onChange={(e) => setTitle(e.target.value)} />
      <input aria-label="Ca sĩ" className="field w-full" placeholder="Ca sĩ" maxLength={LIMITS.name} value={artist} onChange={(e) => setArtist(e.target.value)} />
      <button type="submit" className="btn w-full justify-center" disabled={!title.trim()}>Lưu</button>
    </form>
  )
}

function PlaylistPicker({ track }: { track: Track }) {
  const playlists = useMusic((s) => s.playlists)
  const { createPlaylist, setInPlaylist } = useMusic.getState()
  const [name, setName] = useState('')
  const create = async (e: FormEvent) => {
    e.preventDefault()
    const made = await createPlaylist(name)
    if (!made) return
    setName('')
    await setInPlaylist(made.id, track.id, true)
  }
  return (
    <div className="space-y-2 text-[13px]">
      {playlists.map((p) => (
        <label key={p.id} className="flex items-center gap-2 rounded-2xl bg-petal px-3 py-2">
          <input type="checkbox" className="accent-brand" checked={p.trackIds.includes(track.id)} onChange={(e) => void setInPlaylist(p.id, track.id, e.target.checked)} />
          <span className="min-w-0 flex-1 truncate">{p.name}</span>
        </label>
      ))}
      <form className="flex gap-2" onSubmit={create}>
        <input aria-label="Tên playlist mới" className="field min-w-0 flex-1" placeholder="Playlist mới" maxLength={LIMITS.name} value={name} onChange={(e) => setName(e.target.value)} />
        <button type="submit" className="btn" disabled={!name.trim()}>Tạo</button>
      </form>
    </div>
  )
}

/** The popup the screen has open. It sits outside the scrolling sheet so it covers the whole frame. */
export function Dialogs() {
  const dialog = useMusic((s) => s.dialog)
  if (!dialog) return null
  const close = () => useMusic.getState().set({ dialog: null })
  const title = dialog.name === 'link' ? 'Thêm link nhạc' : dialog.name === 'edit' ? 'Sửa tên bài' : `Playlist cho “${dialog.track.title}”`
  return (
    <Popup title={title} onClose={close}>
      {dialog.name === 'link' ? <LinkForm close={close} />
        : dialog.name === 'edit' ? <EditForm track={dialog.track} close={close} />
        : <PlaylistPicker track={dialog.track} />}
    </Popup>
  )
}

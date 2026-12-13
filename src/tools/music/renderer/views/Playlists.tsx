import { ArrowLeft, ListMusic, Play } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Delete } from '../../../../core/renderer/components/ui/Delete'
import { LIMITS, type Playlist } from '../../shared/types'
import { TrackList } from '../components/TrackList'
import { usePlayer } from '../player'
import { songsOf, useMusic } from '../store'

function PlayAll({ playlist }: { playlist: Playlist }) {
  const tracks = useMusic((s) => s.tracks)
  const songs = songsOf(playlist, tracks).filter((t) => t.kind !== 'page')
  return (
    <button type="button" aria-label={`Phát ${playlist.name}`} className="btn" disabled={!songs.length}
      onClick={() => usePlayer.getState().play(songs[usePlayer.getState().shuffle ? Math.floor(Math.random() * songs.length) : 0]!, songs)}>
      <Play size={14} />Phát
    </button>
  )
}

export function Playlists() {
  const playlists = useMusic((s) => s.playlists)
  const tracks = useMusic((s) => s.tracks)
  const openId = useMusic((s) => s.openId)
  const { set, createPlaylist, deletePlaylist } = useMusic.getState()
  const [name, setName] = useState('')
  const open = playlists.find((p) => p.id === openId)
  const create = async (e: FormEvent) => {
    e.preventDefault()
    if (await createPlaylist(name)) setName('')
  }

  if (open) return (
    <>
      <button type="button" className="chip inline-flex items-center gap-1" onClick={() => set({ openId: null })}><ArrowLeft size={13} />Tất cả playlist</button>
      <div className="flex items-center gap-2">
        <h1 className="mr-auto min-w-0 truncate">{open.name}</h1>
        <PlayAll playlist={open} />
      </div>
      {!open.trackIds.length && <p className="py-6 text-center text-neutral-500">Playlist trống. Ở tab Bài hát, bấm nút thêm vào playlist cạnh bài muốn thêm.</p>}
      <TrackList tracks={songsOf(open, tracks)} playlistId={open.id} />
    </>
  )

  return (
    <>
      <h1>Playlist</h1>
      <form className="flex gap-2" onSubmit={create}>
        <input aria-label="Tên playlist mới" className="field min-w-0 flex-1" placeholder="Tên playlist mới" maxLength={LIMITS.name} value={name} onChange={(e) => setName(e.target.value)} />
        <button type="submit" className="btn" disabled={!name.trim()}>Tạo</button>
      </form>
      <ul className="space-y-1">
        {playlists.map((p) => (
          <li key={p.id} className="flex items-center gap-2 rounded-2xl bg-petal px-2 py-1.5">
            <button type="button" className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left" onClick={() => set({ openId: p.id })}>
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white text-brand"><ListMusic size={14} /></span>
              <span className="min-w-0">
                <span className="block truncate font-medium">{p.name}</span>
                <span className="block text-[11px] text-neutral-500">{p.trackIds.length} bài</span>
              </span>
            </button>
            <PlayAll playlist={p} />
            <Delete label="Xoá playlist" onConfirm={() => void deletePlaylist(p.id)} />
          </li>
        ))}
      </ul>
    </>
  )
}

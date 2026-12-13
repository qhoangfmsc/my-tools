import { ExternalLink, ListPlus, Pencil, Play, Volume2, X } from 'lucide-react'
import { Delete } from '../../../../core/renderer/components/ui/Delete'
import { usePlayer } from '../player'
import { useMusic } from '../store'
import type { Track } from '../../shared/types'
import { clock } from './Controls'

const about = (t: Track) => [t.artist, t.origin, t.duration ? clock(t.duration) : ''].filter(Boolean).join(' · ')

/** Songs to play. Inside a playlist, `playlistId` turns deleting into taking out of the list. */
export function TrackList({ tracks, playlistId }: { tracks: Track[]; playlistId?: string }) {
  const currentId = usePlayer((s) => s.current?.id)
  const playing = usePlayer((s) => s.playing)
  const { set, remove, setInPlaylist } = useMusic.getState()
  return (
    <ul className="space-y-1">
      {tracks.map((track) => {
        const on = track.id === currentId
        const Icon = track.kind === 'page' ? ExternalLink : on && playing ? Volume2 : Play
        return (
          <li key={track.id} className={`flex items-center gap-1 rounded-2xl px-2 py-1.5 ${on ? 'bg-[#d8effd]' : 'bg-white/80'}`}>
            <button type="button" className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left" title={track.kind === 'page' ? 'Mở trên trình duyệt' : 'Phát'}
              onClick={() => usePlayer.getState().play(track, tracks)}>
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white text-brand"><Icon size={13} /></span>
              <span className="min-w-0">
                <span className="block truncate font-medium">{track.title}</span>
                <span className="block truncate text-[11px] text-neutral-500">{about(track) || 'File trên máy'}</span>
              </span>
            </button>
            <button type="button" aria-label={`Thêm ${track.title} vào playlist`} title="Thêm vào playlist" className="cursor-pointer rounded-full p-1.5 text-neutral-400 hover:text-brand"
              onClick={() => set({ dialog: { name: 'playlists', track } })}><ListPlus size={15} /></button>
            {playlistId ? (
              <button type="button" aria-label={`Bỏ ${track.title} khỏi playlist`} title="Bỏ khỏi playlist" className="cursor-pointer rounded-full p-1.5 text-neutral-400 hover:text-rose-600"
                onClick={() => void setInPlaylist(playlistId, track.id, false)}><X size={15} /></button>
            ) : !track.managed && (
              <>
                <button type="button" aria-label={`Sửa tên ${track.title}`} title="Sửa tên" className="cursor-pointer rounded-full p-1.5 text-neutral-400 hover:text-brand"
                  onClick={() => set({ dialog: { name: 'edit', track } })}><Pencil size={14} /></button>
                <Delete onConfirm={() => void remove(track.id)} />
              </>
            )}
          </li>
        )
      })}
    </ul>
  )
}

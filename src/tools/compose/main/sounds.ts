/** The music attached to songs: imported files and video links. Voice takes are recorded here, not imported. */
import type { SoundProvider } from '../../../core/main/tools/types'
import type { KeptSound } from '../../../core/shared/sounds'
import { readMedia } from './files'
import { songs } from './repositories'

export const composeSounds: SoundProvider = {
  list: async () => (await songs.list()).flatMap<KeptSound>((song) => {
    if (song.mediaKind === 'none') return []
    const title = song.mediaName.replace(/\.[a-z0-9]+$/i, '') || song.title
    const url = song.mediaKind === 'youtube' ? `https://www.youtube.com/watch?v=${song.mediaRef}` : undefined
    return [{ id: song.id, title, detail: `Nhạc của bài “${song.title}”`, url }]
  }),
  read: (songId) => readMedia(songId)
}

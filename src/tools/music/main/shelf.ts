/** The one library: the songs added here, plus the music imported into other mini apps. */
import type { SoundLibrary } from '../../../core/main/tools/types'
import type { Library } from '../shared/types'
import { tracks, type Held } from './repositories'

export async function loadLibrary(library: SoundLibrary): Promise<Library> {
  const { sounds, hidden } = await library.shelf()
  const held: Held[] = sounds.map((s) => ({
    sharedKey: s.key, title: s.title, artist: s.detail, origin: s.from, duration: Math.round(s.seconds ?? 0),
    kind: s.url ? 'page' : 'shared', source: s.url ?? s.key
  }))
  return { tracks: await tracks.sync(held, hidden.map((t) => t.id)), hidden }
}

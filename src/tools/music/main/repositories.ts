import { db } from '../../../core/main/database/client'
import type { Playlist, Track, TrackKind } from '../shared/types'

type Row = Omit<Track, 'kind' | 'managed'> & { kind: string; sharedKey: string }

const toTrack = ({ id, title, artist, kind, source, origin, duration, sharedKey }: Row): Track => ({ id, title, artist, kind: kind as TrackKind, source, origin, duration, managed: !!sharedKey })

/** A song another mini app holds, as it is now. */
export type Held = Pick<Track, 'title' | 'artist' | 'kind' | 'source' | 'origin' | 'duration'> & { sharedKey: string }

export const tracks = {
  list: async () => (await db().musicTrack.findMany({ orderBy: { createdAt: 'desc' } })).map(toTrack),
  /**
   * Follows what is held elsewhere: new ones are added, changed ones updated, gone ones removed. Those of a `hidden` mini app
   * are left alone (they keep their place in playlists) and left out of the answer.
   */
  async sync(held: Held[], hidden: string[]) {
    const hides = (key: string) => hidden.some((id) => key.startsWith(`${id}/`))
    const rows = await db().musicTrack.findMany({ where: { NOT: { sharedKey: '' } } })
    const known = new Map(rows.map((row) => [row.sharedKey, row]))
    for (const item of held) {
      const row = known.get(item.sharedKey)
      known.delete(item.sharedKey)
      // A length learnt by playing is kept when the owner does not know one.
      const next = { ...item, duration: item.duration || row?.duration || 0 }
      if (!row) await db().musicTrack.create({ data: next })
      else if ((Object.keys(next) as (keyof Held)[]).some((field) => row[field] !== next[field])) await db().musicTrack.update({ where: { id: row.id }, data: next })
    }
    const gone = [...known.values()].filter((row) => !hides(row.sharedKey)).map((row) => row.id)
    if (gone.length) await db().musicTrack.deleteMany({ where: { id: { in: gone } } })
    const all = await db().musicTrack.findMany({ orderBy: { createdAt: 'desc' } })
    return all.filter((row) => !hides(row.sharedKey)).map(toTrack)
  },
  sharedKey: async (id: string) => (await db().musicTrack.findUniqueOrThrow({ where: { id }, select: { sharedKey: true } })).sharedKey,
  get: async (id: string) => toTrack(await db().musicTrack.findUniqueOrThrow({ where: { id } })),
  add: async (track: Omit<Track, 'id' | 'duration' | 'managed'> & { duration?: number }) => toTrack(await db().musicTrack.create({ data: track })),
  /** The same link saved twice is one song. */
  bySource: async (source: string) => {
    const row = await db().musicTrack.findFirst({ where: { source } })
    return row && toTrack(row)
  },
  update: async (id: string, patch: { title?: string; artist?: string; duration?: number }) => toTrack(await db().musicTrack.update({ where: { id }, data: patch })),
  delete: async (id: string) => toTrack(await db().musicTrack.delete({ where: { id } }))
}

const include = { tracks: { orderBy: { position: 'asc' as const } } }
const toPlaylist = (row: { id: string; name: string; tracks: { trackId: string }[] }): Playlist => ({ id: row.id, name: row.name, trackIds: row.tracks.map((t) => t.trackId) })
const playlist = async (id: string) => toPlaylist(await db().musicPlaylist.findUniqueOrThrow({ where: { id }, include }))

export const playlists = {
  list: async () => (await db().musicPlaylist.findMany({ orderBy: { createdAt: 'asc' }, include })).map(toPlaylist),
  create: async (name: string) => toPlaylist(await db().musicPlaylist.create({ data: { name }, include })),
  rename: async (id: string, name: string) => toPlaylist(await db().musicPlaylist.update({ where: { id }, data: { name }, include })),
  delete: async (id: string) => void (await db().musicPlaylist.delete({ where: { id } })),
  /** At the end; a song already in the list keeps its place. */
  async add(id: string, trackId: string) {
    const last = await db().musicPlaylistTrack.aggregate({ where: { playlistId: id }, _max: { position: true } })
    await db().musicPlaylistTrack.upsert({
      where: { playlistId_trackId: { playlistId: id, trackId } },
      create: { playlistId: id, trackId, position: (last._max.position ?? 0) + 1 },
      update: {}
    })
    return playlist(id)
  },
  async remove(id: string, trackId: string) {
    await db().musicPlaylistTrack.deleteMany({ where: { playlistId: id, trackId } })
    return playlist(id)
  }
}

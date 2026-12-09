import type { ComposeSong, ComposeTake } from '@prisma/client'
import { db } from '../../../core/main/database/client'
import type { MediaKind, Song, SongPatch, Take } from '../shared/types'
import { defaultTitle } from '../shared/text'

/** Time marks stored as JSON; corrupted data counts as having no marks. */
const readMarks = (json: string): Record<string, number> => {
  try {
    const value: unknown = JSON.parse(json)
    return value && typeof value === 'object' && !Array.isArray(value) ? Object.fromEntries(Object.entries(value as Record<string, unknown>).filter((e): e is [string, number] => typeof e[1] === 'number')) : {}
  } catch {
    return {}
  }
}
const toSong = (r: ComposeSong): Song => ({
  id: r.id, title: r.title, content: r.content ?? '', mediaKind: (r.mediaKind ?? 'none') as MediaKind, mediaRef: r.mediaRef ?? '', mediaName: r.mediaName ?? '',
  semitones: r.semitones, status: r.status as Song['status'], pinned: r.pinned, marks: readMarks(r.marks),
  createdAt: r.createdAt.toISOString(), updatedAt: r.updatedAt.toISOString()
})
const toTake = (r: ComposeTake): Take => ({ id: r.id, songId: r.songId, label: r.label, seconds: r.seconds, best: r.best, createdAt: r.createdAt.toISOString() })

export type Media = { mediaKind: MediaKind; mediaRef: string; mediaName: string }

export const songs = {
  list: async () => (await db().composeSong.findMany({ orderBy: { createdAt: 'desc' } })).map(toSong),
  get: async (id: string) => toSong(await db().composeSong.findUniqueOrThrow({ where: { id } })),
  create: async () => toSong(await db().composeSong.create({ data: { title: defaultTitle() } })),
  /** The song name must not be empty: sending an empty name keeps the old name. Empty lyrics are saved as null. */
  update: async (id: string, { marks, title, content, ...patch }: SongPatch) =>
    toSong(await db().composeSong.update({
      where: { id },
      data: {
        ...patch,
        ...(title?.trim() && { title }),
        ...(content !== undefined && { content: content || null }),
        ...(marks && { marks: JSON.stringify(marks) })
      }
    })),
  /** Changing the music resets the key to the original and clears the time marks, because they only mean something for the old music. */
  setMedia: async (id: string, media: Media) => toSong(await db().composeSong.update({ where: { id }, data: { mediaKind: media.mediaKind === 'none' ? null : media.mediaKind, mediaRef: media.mediaRef || null, mediaName: media.mediaName || null, semitones: 0, marks: '{}' } })),
  delete: async (id: string) => void (await db().composeSong.delete({ where: { id } }))
}

export const takes = {
  list: async () => (await db().composeTake.findMany({ orderBy: { createdAt: 'desc' } })).map(toTake),
  ofSong: async (songId: string) => await db().composeTake.findMany({ where: { songId }, select: { file: true } }),
  file: async (id: string) => (await db().composeTake.findUniqueOrThrow({ where: { id }, select: { file: true } })).file,
  add: async (data: { songId: string; label: string; file: string; seconds: number }) => toTake(await db().composeTake.create({ data })),
  rename: async (id: string, label: string) => toTake(await db().composeTake.update({ where: { id }, data: { label } })),
  delete: async (id: string) => (await db().composeTake.delete({ where: { id }, select: { file: true } })).file,
  /** Each line keeps only one best take: picking this take unpicks the others for the same line of the song. Returns the takes that changed. */
  setBest: async (id: string, best: boolean) => {
    const take = await db().composeTake.findUniqueOrThrow({ where: { id } })
    await db().$transaction([
      ...(best ? [db().composeTake.updateMany({ where: { songId: take.songId, label: take.label, NOT: { id } }, data: { best: false } })] : []),
      db().composeTake.update({ where: { id }, data: { best } })
    ])
    return (await db().composeTake.findMany({ where: { songId: take.songId, label: take.label } })).map(toTake)
  }
}

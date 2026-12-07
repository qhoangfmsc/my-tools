import { db } from '../../../core/main/database/client'
import type { MediaKind, Song, SongPatch, Take } from '../shared/types'

const toSong = (r: any): Song => ({
  id: r.id, title: r.title, content: r.content, mediaKind: r.mediaKind, mediaRef: r.mediaRef, mediaName: r.mediaName,
  semitones: r.semitones, createdAt: r.createdAt.toISOString(), updatedAt: r.updatedAt.toISOString()
})
const toTake = (r: any): Take => ({ id: r.id, songId: r.songId, label: r.label, seconds: r.seconds, createdAt: r.createdAt.toISOString() })

export type Media = { mediaKind: MediaKind; mediaRef: string; mediaName: string }

export const songs = {
  list: async () => (await db().composeSong.findMany({ orderBy: { updatedAt: 'desc' } })).map(toSong),
  get: async (id: string) => toSong(await db().composeSong.findUniqueOrThrow({ where: { id } })),
  create: async () => toSong(await db().composeSong.create({ data: {} })),
  update: async (id: string, patch: SongPatch) => toSong(await db().composeSong.update({ where: { id }, data: patch })),
  /** Đổi nhạc thì tone về gốc, vì tone cũ không còn ý nghĩa với bài nhạc mới. */
  setMedia: async (id: string, media: Media) => toSong(await db().composeSong.update({ where: { id }, data: { ...media, semitones: 0 } })),
  delete: async (id: string) => void (await db().composeSong.delete({ where: { id } }))
}

export const takes = {
  list: async () => (await db().composeTake.findMany({ orderBy: { createdAt: 'desc' } })).map(toTake),
  ofSong: async (songId: string) => await db().composeTake.findMany({ where: { songId }, select: { file: true } }),
  file: async (id: string) => (await db().composeTake.findUniqueOrThrow({ where: { id }, select: { file: true } })).file,
  add: async (data: { songId: string; label: string; file: string; seconds: number }) => toTake(await db().composeTake.create({ data })),
  rename: async (id: string, label: string) => toTake(await db().composeTake.update({ where: { id }, data: { label } })),
  delete: async (id: string) => (await db().composeTake.delete({ where: { id }, select: { file: true } })).file
}

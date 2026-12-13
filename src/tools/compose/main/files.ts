import { app } from 'electron'
import { randomUUID } from 'node:crypto'
import { copyFile, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { basename, extname, join } from 'node:path'
import { AUDIO_TYPES, LIMITS } from '../shared/types'
import { inspectMedia } from '../../../core/main/security/file-guard'
import { isWav } from '../../../core/shared/wav'
import { songs, takes } from './repositories'

const mediaDir = () => join(app.getPath('userData'), 'compose-media')
const takeDir = () => join(app.getPath('userData'), 'compose-takes')
// basename: a file name in the DB can never lead outside its folder.
const mediaPath = (file: string) => join(mediaDir(), basename(file))
const takePath = (file: string) => join(takeDir(), basename(file))

/** Copies the music file into the data folder, so a song does not lose its music when the original file is moved or deleted. */
export async function importMedia(source: string) {
  const type = extname(source).slice(1).toLowerCase()
  if (!(AUDIO_TYPES as readonly string[]).includes(type)) throw new Error(`Chỉ nhận file âm thanh: ${AUDIO_TYPES.join(', ')}`)
  if ((await stat(source)).size > LIMITS.media) throw new Error(`File lớn quá ${LIMITS.media / 1024 / 1024} MB`)
  await inspectMedia(source, ['audio'])
  const ref = `${randomUUID()}.${type}`
  await mkdir(mediaDir(), { recursive: true })
  await copyFile(source, mediaPath(ref))
  return { mediaKind: 'file' as const, mediaRef: ref, mediaName: basename(source).slice(0, 160) }
}

export const readMedia = async (id: string) => {
  const { mediaKind, mediaRef } = await songs.get(id)
  if (mediaKind !== 'file') throw new Error('Bài này không có file nhạc')
  return readFile(mediaPath(mediaRef))
}

export async function saveTake(songId: string, label: string, seconds: number, wav: Uint8Array) {
  if (!isWav(wav)) throw new Error('Bản ghi không đúng định dạng')
  if (wav.byteLength > LIMITS.takeBytes) throw new Error('Đoạn ghi âm quá dài')
  await songs.get(songId)
  const file = `${randomUUID()}.wav`
  await mkdir(takeDir(), { recursive: true })
  await writeFile(takePath(file), wav)
  try {
    return await takes.add({ songId, label, file, seconds })
  } catch (error) {
    await rm(takePath(file), { force: true })
    throw error
  }
}

export const readTake = async (id: string) => readFile(takePath(await takes.file(id)))

export async function removeTake(id: string) {
  await rm(takePath(await takes.delete(id)), { force: true })
}

/** Deleting a song: its recordings go too (the DB deletes the rows itself, the files must be deleted by hand). */
export async function removeSong(id: string) {
  const song = await songs.get(id)
  const files = await takes.ofSong(id)
  await songs.delete(id)
  await Promise.all(files.map((t) => rm(takePath(t.file), { force: true })))
  if (song.mediaKind === 'file') await rm(mediaPath(song.mediaRef), { force: true })
}

/** Removes the old music file after the song has switched to other music. */
export const discardMedia = (media: { mediaKind: string; mediaRef: string }) =>
  media.mediaKind === 'file' ? rm(mediaPath(media.mediaRef), { force: true }) : Promise.resolve()

import { app } from 'electron'
import { randomUUID } from 'node:crypto'
import { copyFile, mkdir, readFile, rm, stat } from 'node:fs/promises'
import { basename, extname, join } from 'node:path'
import { inspectBytes, inspectMedia } from '../../../core/main/security/file-guard'
import type { SoundLibrary } from '../../../core/main/tools/types'
import { isAudioName, namesFrom } from '../shared/links'
import { AUDIO_TYPES, LIMITS, type Track } from '../shared/types'
import { tracks } from './repositories'

const folder = () => join(app.getPath('userData'), 'music-files')
// basename: a file name in the DB can never lead outside its folder.
const pathOf = (file: string) => join(folder(), basename(file))

/** Copies a song into the data folder, so it stays when the original is moved or deleted. */
export async function importFile(source: string): Promise<Track> {
  if (!isAudioName(source)) throw new Error(`Chỉ nhận file âm thanh, hãy chọn ${AUDIO_TYPES.join(', ')}`)
  if ((await stat(source)).size > LIMITS.file) throw new Error(`File lớn quá ${LIMITS.file / 1024 / 1024} MB, hãy chọn file nhỏ hơn`)
  await inspectMedia(source, ['audio'])
  const file = `${randomUUID()}${extname(source).toLowerCase()}`
  await mkdir(folder(), { recursive: true })
  await copyFile(source, pathOf(file))
  try {
    return await tracks.add({ ...namesFrom(basename(source)), kind: 'file', source: file, origin: '' })
  } catch (error) {
    await rm(pathOf(file), { force: true })
    throw error
  }
}

export async function readSong(id: string, library: SoundLibrary): Promise<Uint8Array> {
  const track = await tracks.get(id)
  if (track.kind === 'shared') {
    const bytes = await library.read(track.source)
    inspectBytes(bytes, ['audio'])
    return bytes
  }
  if (track.kind !== 'file') throw new Error('Bài này là link, hãy phát trực tiếp')
  return readFile(pathOf(track.source)).catch((error: unknown) => {
    throw new Error('File nhạc không còn, hãy xoá bài này rồi thêm lại', { cause: error })
  })
}

/** Songs another mini app holds are renamed and deleted there. */
export async function assertOwn(id: string): Promise<void> {
  if (await tracks.sharedKey(id)) throw new Error('Bài này thuộc mini app khác, hãy sửa hoặc xoá ở app đó')
}

export async function removeTrack(id: string): Promise<void> {
  await assertOwn(id)
  const track = await tracks.delete(id)
  if (track.kind === 'file') await rm(pathOf(track.source), { force: true })
}

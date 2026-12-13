/**
 * The pictures sent in chats, kept as files so they can be zoomed later (and sent again by an automatic run).
 * The database only holds each one's small thumbnail and file name.
 */
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Picture } from '../shared/types'

/** The only names written here, so a read cannot leave the chat's folder. */
export const PICTURE_FILE = /^[\w-]{1,60}\.(jpg|png)$/

export class PictureStore {
  constructor(private readonly root: string) {}

  /** Keeps the sharpest copy there is of each picture; returns its file name. */
  async save(chatId: string, picture: Picture): Promise<string> {
    const folder = join(this.root, chatId)
    await mkdir(folder, { recursive: true })
    // A larger copy than the one Claude gets is always JPEG.
    const name = `${randomUUID()}.${!picture.view && picture.mediaType === 'image/png' ? 'png' : 'jpg'}`
    await writeFile(join(folder, name), Buffer.from(picture.view ?? picture.data, 'base64'))
    return name
  }

  async read(chatId: string, name: string): Promise<{ mediaType: Picture['mediaType']; data: string }> {
    if (!PICTURE_FILE.test(name)) throw new Error('Tên ảnh không hợp lệ, hãy mở lại cuộc trò chuyện')
    const data = (await readFile(join(this.root, chatId, name))).toString('base64')
    return { mediaType: name.endsWith('.png') ? 'image/png' : 'image/jpeg', data }
  }

  async remove(chatId: string): Promise<void> {
    await rm(join(this.root, chatId), { recursive: true, force: true })
  }
}

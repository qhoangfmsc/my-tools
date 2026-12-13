import { app } from 'electron'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { db } from '../../../core/main/database/client'
import { inspectBytes } from '../../../core/main/security/file-guard'
import { formatStamp } from '../../../core/shared/text'
import { upgradeDreamData } from '../shared/upgrade'
import type { Dream, DreamMode, Part, Role } from '../shared/types'

const imageDir = () => join(app.getPath('userData'), 'dream-images')
// basename: an id never leads outside the image folder.
const imagePath = (id: string) => join(imageDir(), `${basename(id)}.jpg`)

const toDream = (r: { id: string; title: string; pinned: boolean; data: string; createdAt: Date }): Dream => {
  const data = upgradeDreamData(JSON.parse(r.data) as { parts: Part[]; cast: Role[]; music?: string; note?: string; cover?: string; plot?: string; mode?: DreamMode })
  return { id: r.id, title: r.title, pinned: r.pinned, parts: data.parts, cast: data.cast, music: data.music, note: data.note, cover: data.cover, plot: data.plot, mode: data.mode, createdAt: r.createdAt.toISOString() }
}
export const newPart = (): Part => ({ id: randomUUID(), text: '', images: [], pages: [], cost: null, stale: false })

/** Edits one job at a time, so saving text and saving a freshly drawn page do not overwrite each other. */
let queue: Promise<unknown> = Promise.resolve()
const inTurn = <T>(work: () => Promise<T>): Promise<T> => {
  const next = queue.then(work)
  queue = next.catch(() => {})
  return next
}

export const dreams = {
  list: async () => (await db().dreamEntry.findMany({ orderBy: { createdAt: 'desc' } })).map(toDream),
  get: async (id: string) => toDream(await db().dreamEntry.findUniqueOrThrow({ where: { id } })),
  create: async () => toDream(await db().dreamEntry.create({ data: { title: `Giấc mơ ${formatStamp(new Date())}`, data: JSON.stringify({ parts: [newPart()], cast: [] }) } })),
  change: (id: string, edit: (dream: Dream) => void) => inTurn(async () => {
    const dream = await dreams.get(id)
    edit(dream)
    return toDream(await db().dreamEntry.update({ where: { id }, data: { title: dream.title, pinned: dream.pinned, data: JSON.stringify({ parts: dream.parts, cast: dream.cast, music: dream.music, note: dream.note, cover: dream.cover, plot: dream.plot, mode: dream.mode }) } }))
  }),
  delete: (id: string) => inTurn(async () => {
    const dream = await dreams.get(id)
    await db().dreamEntry.delete({ where: { id } })
    await Promise.all([...dream.parts.flatMap((p) => p.images.map((i) => images.discard(i.id))), ...(dream.cover ? [images.discard(dream.cover)] : [])])
  })
}

export const images = {
  async save(base64: string) {
    const bytes = Buffer.from(base64, 'base64')
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error('Ảnh không đúng định dạng')
    const id = randomUUID()
    await mkdir(imageDir(), { recursive: true })
    await writeFile(imagePath(id), bytes)
    return id
  },
  read: async (id: string) => (await readFile(imagePath(id))).toString('base64'),
  discard: (id: string) => rm(imagePath(id), { force: true })
}

const soundDir = () => join(app.getPath('userData'), 'dream-sounds')
const soundPath = (id: string) => join(soundDir(), basename(id))

export const sounds = {
  async save(bytes: Uint8Array) {
    inspectBytes(bytes, ['audio'])
    const id = randomUUID()
    await mkdir(soundDir(), { recursive: true })
    await writeFile(soundPath(id), bytes)
    return id
  },
  read: async (id: string) => new Uint8Array(await readFile(soundPath(id))),
  discard: (id: string) => rm(soundPath(id), { force: true })
}

export function partOf(dream: Dream, partId: string): Part {
  const part = dream.parts.find((p) => p.id === partId)
  if (!part) throw new Error('Phần này không còn nữa')
  return part
}

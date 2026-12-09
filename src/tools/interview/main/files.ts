import { app } from 'electron'
import { randomUUID } from 'node:crypto'
import { copyFile, mkdir, rm } from 'node:fs/promises'
import { basename, extname, join } from 'node:path'
import { LIMITS } from '../shared/types'
import { extractText } from './documents'
import { cvs } from './repositories'

const folder = () => join(app.getPath('userData'), 'interview-cvs')
export const cvPath = (file: string) => join(folder(), basename(file))

/** Read the text first (a corrupt file saves nothing), then copy the original into the data folder. */
export async function importCv(source: string) {
  if ((await cvs.count()) >= LIMITS.cvs) throw new Error(`Chỉ lưu tối đa ${LIMITS.cvs} CV, hãy xóa bớt`)
  const text = (await extractText(source)).slice(0, LIMITS.cvText)
  const file = randomUUID() + extname(source).toLowerCase()
  await mkdir(folder(), { recursive: true })
  await copyFile(source, cvPath(file))
  return cvs.create({ name: basename(source, extname(source)).slice(0, 120), file, text })
}

export async function removeCv(id: string) {
  const { file } = await cvs.delete(id)
  await rm(cvPath(file), { force: true })
}

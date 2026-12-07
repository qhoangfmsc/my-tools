import { app } from 'electron'
import { resolve } from 'node:path'
import type { StorageSize } from '../shared/types'
import { exec } from './diagnostics'

/** Chỗ một thư mục chiếm trên đĩa. Dùng du vì fs của Electron coi file .asar là thư mục. */
async function sizeOf(path: string): Promise<number> {
  const { stdout } = await exec('/usr/bin/du', ['-sk', path])
  return Number.parseInt(stdout, 10) * 1024
}

export async function storageSize(): Promise<StorageSize> {
  // execPath nằm ở <Tên>.app/Contents/MacOS/<Tên>. Bản chạy thử không có gói app để đo.
  const [bundle, data] = await Promise.all([
    app.isPackaged ? sizeOf(resolve(process.execPath, '../../..')) : null,
    sizeOf(app.getPath('userData'))
  ])
  return { app: bundle, data }
}

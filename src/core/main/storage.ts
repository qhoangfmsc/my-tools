import { app } from 'electron'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import type { StorageSize } from '../shared/types'

// fs thường của Electron coi file .asar là thư mục; original-fs thấy đúng một file.
// Nạp bằng require vì đây là module chỉ có lúc chạy trong Electron, trình đóng gói không tìm thấy.
const { promises: fs } = createRequire(import.meta.url)('original-fs') as typeof import('node:fs')

/** Chỗ một thư mục chiếm trên đĩa. Không đi theo liên kết, để khỏi đếm hai lần. */
async function sizeOf(path: string): Promise<number> {
  // File biến mất giữa chừng (bộ nhớ đệm) hoặc không đọc được thì bỏ qua.
  const stat = await fs.lstat(path).catch(() => null)
  if (!stat) return 0
  const own = stat.blocks === undefined ? stat.size : stat.blocks * 512
  if (!stat.isDirectory()) return own
  const names = await fs.readdir(path).catch(() => [])
  const sizes = await Promise.all(names.map((name) => sizeOf(join(path, name))))
  return sizes.reduce((sum, size) => sum + size, own)
}

export async function storageSize(): Promise<StorageSize> {
  // Gói app: trên macOS là <Tên>.app (execPath nằm trong Contents/MacOS), Windows là thư mục chứa file chạy.
  const bundle = resolve(process.execPath, process.platform === 'darwin' ? '../../..' : '..')
  // Bản chạy thử không có gói app để đo.
  const [own, data] = await Promise.all([app.isPackaged ? sizeOf(bundle) : null, sizeOf(app.getPath('userData'))])
  return { app: own, data }
}

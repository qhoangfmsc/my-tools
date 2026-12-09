import { app } from 'electron'
import { createRequire } from 'node:module'
import { basename, join, resolve } from 'node:path'
import type { StorageBreakdown, StorageSize, ToolStorage } from '../shared/types'
import { fileOwner, settingOwner, tableOwner } from '../shared/storage'
import { databaseFile, db } from './database/client'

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

/** Gói app không đổi khi đang chạy nên chỉ đo một lần (nhiều file, đo khá lâu). */
let bundleSize: Promise<number | null> | null = null
function bundle(): Promise<number | null> {
  // Gói app: trên macOS là <Tên>.app (execPath nằm trong Contents/MacOS), Windows là thư mục chứa file chạy.
  const path = resolve(process.execPath, process.platform === 'darwin' ? '../../..' : '..')
  // Bản chạy thử không có gói app để đo.
  return (bundleSize ??= app.isPackaged ? sizeOf(path) : Promise.resolve(null))
}

export async function storageSize(): Promise<StorageSize> {
  const [own, data] = await Promise.all([bundle(), sizeOf(app.getPath('userData'))])
  return { app: own, data }
}

const count = (value: unknown) => Number(value ?? 0)

/**
 * Dữ liệu của từng mini app. Bảng đo bằng `dbstat` (số trang SQLite, gồm cả chỉ mục), cài đặt đo theo độ dài giá trị,
 * file đo theo thư mục `<mã>-…` trong thư mục dữ liệu. Phần còn lại gom vào "dùng chung".
 */
export async function toolStorage(tools: { id: string; name: string }[]): Promise<StorageBreakdown> {
  const ids = tools.map((tool) => tool.id)
  const root = app.getPath('userData')
  const rows = new Map<string, ToolStorage>(tools.map((tool) => [tool.id, { ...tool, database: 0, files: 0, total: 0 }]))

  const [tables, settings, entries] = await Promise.all([
    db().$queryRawUnsafe<{ tbl: string; bytes: bigint }[]>('SELECT m.tbl_name AS tbl, SUM(d.pgsize) AS bytes FROM dbstat d JOIN sqlite_master m ON m.name = d.name GROUP BY m.tbl_name').catch(() => []),
    db().$queryRawUnsafe<{ key: string; bytes: bigint }[]>('SELECT key, length(CAST(value AS BLOB)) AS bytes FROM AppSetting').catch(() => []),
    fs.readdir(root).catch(() => [] as string[])
  ])
  for (const { tbl, bytes } of tables) {
    const row = rows.get(tableOwner(tbl, ids) ?? '')
    if (row) row.database += count(bytes)
  }
  for (const { key, bytes } of settings) {
    const row = rows.get(settingOwner(key, ids) ?? '')
    if (row) row.database += count(bytes)
  }

  const sized = await Promise.all(entries.map(async (name) => ({ name, bytes: await sizeOf(join(root, name)) })))
  const dbName = basename(databaseFile())
  const dbFiles = sized.filter((entry) => entry.name.startsWith(dbName)).reduce((sum, entry) => sum + entry.bytes, 0)
  let models = 0
  let rest = 0
  for (const { name, bytes } of sized) {
    const row = rows.get(fileOwner(name, ids) ?? '')
    if (row) row.files += bytes
    else if (name === 'models') models += bytes
    else if (!name.startsWith(dbName)) rest += bytes
  }
  for (const row of rows.values()) row.total = row.database + row.files
  const list = [...rows.values()].sort((a, b) => b.total - a.total)
  const owned = list.reduce((sum, row) => sum + row.database, 0)
  const data = sized.reduce((sum, entry) => sum + entry.bytes, 0)
  const own = await bundle()
  return {
    app: own,
    tools: list,
    shared: [
      { label: 'Model chép lời (dùng chung)', bytes: models },
      { label: 'Cơ sở dữ liệu chung và dữ liệu cũ', bytes: Math.max(0, dbFiles - owned) },
      { label: 'Bộ nhớ đệm và cài đặt cửa sổ', bytes: rest }
    ],
    total: (own ?? 0) + data
  }
}

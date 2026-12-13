/** What differs between the source and what the running build was packaged from, grouped so the user sees what an update brings. */
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import type { UpdateChanges } from '../../shared/types'

/** Generated, downloaded or private to one machine: not part of what an update brings. */
const SKIP = new Set(['.git', '.DS_Store', 'node_modules', 'out', 'dist', 'coverage', 'models', 'settings.local.json'])
/** One line per change in the user's words, newest first; the update bar shows the lines the running build does not have. */
const NOTES_FILE = 'CHANGELOG.md'

/** Logs, compiler caches and the short-lived copy of its config that the build tool writes while reading it. */
const TEMPORARY = /\.(log|tsbuildinfo)$|\.(ts|js)\.\d+-[0-9a-f]+\.mjs$/

export function walk(root: string, relative = ''): string[] {
  const full = join(root, relative)
  if (!existsSync(full)) return []
  if (!statSync(full).isDirectory()) return [relative]
  return readdirSync(full).flatMap((name) => (SKIP.has(name) || TEMPORARY.test(name) ? [] : walk(root, relative ? `${relative}/${name}` : name)))
}

export const short = (text: Buffer | string) => createHash('sha256').update(text).digest('hex').slice(0, 10)

export const snapshot = (root: string): Record<string, string> =>
  Object.fromEntries(walk(root).map((file) => [file, short(readFileSync(join(root, file)))]))

/** Changes whenever any file does, without reading them: tells whether the scans need to run again. */
export const stamp = (root: string): string =>
  short(walk(root).map((file) => {
    const { mtimeMs, size } = statSync(join(root, file))
    return `${file}:${mtimeMs}:${size}`
  }).join('\n'))

export function notesOf(root: string): string[] {
  const file = join(root, NOTES_FILE)
  if (!existsSync(file)) return []
  return readFileSync(file, 'utf8').split('\n').filter((line) => line.startsWith('- ')).map((line) => line.slice(2).trim())
}

function areaOf(root: string, file: string): string {
  const tool = /^src\/tools\/([^/]+)\//.exec(file)?.[1]
  if (tool) {
    const info = join(root, 'src/tools', tool, 'info.ts')
    return (existsSync(info) && /\bname:\s*'([^']+)'/.exec(readFileSync(info, 'utf8'))?.[1]) || tool
  }
  if (file.startsWith('src/')) return 'Khung chung'
  if (file.startsWith('prisma/')) return 'Cơ sở dữ liệu'
  if (file.startsWith('tests/')) return 'Kiểm thử'
  return file.endsWith('.md') || file.startsWith('.claude/') ? 'Tài liệu' : 'Cài đặt và build'
}

export function overview(root: string, built: { files: Record<string, string>; notes: string[] }): UpdateChanges {
  const now = snapshot(root)
  const changed = [...new Set([...Object.keys(built.files), ...Object.keys(now)])]
    .filter((file) => built.files[file] !== now[file])
    .sort()
  const areas = new Map<string, UpdateChanges['areas'][number]['files']>()
  for (const file of changed) {
    const name = areaOf(root, file)
    const mark = !built.files[file] ? 'mới' : !now[file] ? 'xoá' : 'sửa'
    areas.set(name, [...(areas.get(name) ?? []), { path: file, mark }])
  }
  const before = new Set(built.notes)
  return {
    notes: notesOf(root).filter((note) => !before.has(note)),
    areas: [...areas].map(([name, files]) => ({ name, files })),
    data: changed.some((file) => file.startsWith('prisma/schema/migrations/') && !!now[file])
  }
}

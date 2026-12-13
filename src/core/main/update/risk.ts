/**
 * What in the source can do harm when an update runs: new libraries, commands run while building, and code that starts
 * programs, evaluates text, opens a server or talks to a new address. The running build compares the source against what it
 * was packaged from and shows the user what is new before rebuilding. It points at places to look; it does not prove safety.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { short, walk } from './changes'

/** Files whose content runs on this machine during setup, commit, build or install. */
const RUNNING_FILES = ['scripts', '.githooks', 'electron.vite.config.ts', 'electron-builder.yml', 'vitest.config.ts', 'eslint.config.js', 'knip.json', '.npmrc', '.claude/settings.json',
  'install-and-open.command', 'tsconfig.json', '.env', '.mcp.json', 'prisma.config.ts', 'vite.config.ts', 'postcss.config.js']

const PATTERNS: [kind: string, pattern: RegExp][] = [
  ['exec', /node:child_process|['"]child_process['"]/],
  ['eval', /\beval\s*\(|new Function\s*\(/],
  ['server', /\.listen\s*\(/]
]
const ADDRESS = /\b(?:https?|wss?):\/\/([a-z0-9-]+(?:\.[a-z0-9-]+)+)/gi

const json = <T>(root: string, file: string): T => JSON.parse(readFileSync(join(root, file), 'utf8')) as T

/** Sorted `kind|subject|detail` lines describing everything worth a look. */
export function riskSignals(root: string): string[] {
  const found = new Set<string>()
  const lock = json<{ packages?: Record<string, { version?: string; hasInstallScript?: boolean; resolved?: string }> }>(root, 'package-lock.json')
  for (const [path, { version, hasInstallScript, resolved }] of Object.entries(lock.packages ?? {})) {
    if (!path) continue
    const name = path.split('node_modules/').pop()
    found.add(`${hasInstallScript ? 'dep-script' : 'dep'}|${name}|${version ?? ''}`)
    if (resolved && !resolved.startsWith('https://registry.npmjs.org/')) found.add(`dep-source|${name}|${resolved}`)
  }
  for (const [name, command] of Object.entries(json<{ scripts?: Record<string, string> }>(root, 'package.json').scripts ?? {})) {
    found.add(`command|${name}|${command}`)
  }
  for (const file of RUNNING_FILES.flatMap((entry) => walk(root, entry))) {
    found.add(`run-file|${file}|${short(readFileSync(join(root, file)))}`)
  }
  for (const file of ['src', 'tests', 'prisma'].flatMap((folder) => walk(root, folder))) {
    if (!/\.(tsx?|mjs|cjs|js|html)$/.test(file)) continue
    const text = readFileSync(join(root, file), 'utf8')
    for (const [kind, pattern] of PATTERNS) if (pattern.test(text)) found.add(`${kind}|${file}|`)
    // Tests and lesson or story data quote many links; only addresses the app itself could call matter.
    if (file.startsWith('src/') && !file.includes('/content/')) for (const [, host] of text.matchAll(ADDRESS)) found.add(`address|${host!.toLowerCase()}|`)
  }
  return [...found].sort()
}

const LABELS: Record<string, (subject: string, detail: string) => string> = {
  'dep-script': (name, version) => `Thư viện mới CÓ SCRIPT TỰ CHẠY khi cài: ${name} ${version}`,
  'dep-source': (name, from) => `Thư viện tải từ nguồn lạ: ${name} (${from})`,
  dep: (name, version) => `Thư viện mới: ${name} ${version}`,
  command: (name, command) => `Lệnh npm "${name}" đổi thành: ${command}`,
  'run-file': (file) => `File chạy khi build/cài đã đổi: ${file}`,
  exec: (file) => `Code mới chạy chương trình ngoài: ${file}`,
  eval: (file) => `Code mới chạy chuỗi thành lệnh (eval): ${file}`,
  server: (file) => `Code mới mở cổng mạng: ${file}`,
  address: (host) => `Địa chỉ mạng mới trong code: ${host}`
}
const ORDER = Object.keys(LABELS)

/** What the source has that the build did not, worded for the user, the most dangerous first. `id` changes with the list. */
export function review(root: string, built: readonly string[]): { id: string; items: string[] } {
  const before = new Set(built)
  const added = riskSignals(root).filter((signal) => !before.has(signal))
  const items = added
    .map((signal) => signal.split('|') as [string, string, ...string[]])
    .sort((a, b) => ORDER.indexOf(a[0]) - ORDER.indexOf(b[0]))
    .map(([kind, subject, ...detail]) => LABELS[kind]!(subject, detail.join('|')))
  return { id: items.length ? short(added.join('\n')) : '', items }
}

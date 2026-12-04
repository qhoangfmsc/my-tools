import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

/** Những thứ mà thay đổi thì bản app đã đóng gói trở thành cũ. */
const INPUTS = [
  'src', 'prisma', 'build/icon.png', 'resources/icons',
  'package.json', 'package-lock.json', 'electron.vite.config.ts', 'electron-builder.yml', 'tsconfig.json'
]

/** Dấu vân tay mã nguồn: so được cả thay đổi chưa commit. */
export function fingerprint(root: string): string {
  const hash = createHash('sha256')
  const visit = (relative: string) => {
    const full = join(root, relative)
    if (statSync(full).isDirectory()) {
      for (const name of readdirSync(full).sort()) if (!name.startsWith('.')) visit(`${relative}/${name}`)
    } else {
      hash.update(relative).update('\0').update(readFileSync(full)).update('\0')
    }
  }
  for (const input of INPUTS) visit(input)
  return hash.digest('hex')
}

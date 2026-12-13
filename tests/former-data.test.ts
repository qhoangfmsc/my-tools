import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { adoptFormerData } from '../src/core/main/database/former-data'

let appData: string
let projects: string

const put = (file: string, text = '') => {
  mkdirSync(join(file, '..'), { recursive: true })
  writeFileSync(file, text)
}
const session = (path: string) => join(projects, path.replace(/[^a-zA-Z0-9]/g, '-'))
const read = (file: string) => readFileSync(join(appData, file), 'utf8')

beforeEach(() => {
  const root = mkdtempSync(join(tmpdir(), 'former data '))
  appData = join(root, 'Application Support')
  projects = join(root, 'projects')
  mkdirSync(appData, { recursive: true })
})

describe('data kept under the former app name', () => {
  it('moves the folder, the database with its side files and the Claude conversations', () => {
    put(join(appData, 'my-tools/my-tools.db'), 'db')
    put(join(appData, 'my-tools/my-tools.db-wal'), 'wal')
    put(join(appData, 'my-tools/models/model.bin'), 'model')
    put(join(session(join(appData, 'my-tools/claude-workdir')), 'a.jsonl'))

    expect(adoptFormerData(appData, projects)).toBeNull()

    expect(existsSync(join(appData, 'my-tools'))).toBe(false)
    expect(read('my-apps/my-apps.db')).toBe('db')
    expect(read('my-apps/my-apps.db-wal')).toBe('wal')
    expect(read('my-apps/models/model.bin')).toBe('model')
    expect(existsSync(join(session(join(appData, 'my-apps/claude-workdir')), 'a.jsonl'))).toBe(true)
    // Running again changes nothing.
    expect(adoptFormerData(appData, projects)).toBeNull()
    expect(read('my-apps/my-apps.db')).toBe('db')
  })

  it('sets aside a new folder that has no database, and finishes a move cut short', () => {
    put(join(appData, 'my-tools/my-tools.db'), 'db')
    put(join(appData, 'my-apps/Cache/x'))
    expect(adoptFormerData(appData, projects)).toBeNull()
    expect(read('my-apps/my-apps.db')).toBe('db')
    expect(readdirSync(appData).some((name) => name.startsWith('my-apps.unused-'))).toBe(true)

    put(join(appData, 'other/my-apps/my-tools.db'), 'half')
    expect(adoptFormerData(join(appData, 'other'), projects)).toBeNull()
    expect(read('other/my-apps/my-apps.db')).toBe('half')
  })

  it('never replaces data already under the new name', () => {
    put(join(appData, 'my-tools/my-tools.db'), 'old')
    put(join(appData, 'my-apps/my-apps.db'), 'new')
    expect(adoptFormerData(appData, projects)).toBeNull()
    expect(read('my-apps/my-apps.db')).toBe('new')
    expect(read('my-tools/my-tools.db')).toBe('old')
  })

  it('waits while a copy of the app still has the old folder open', () => {
    put(join(appData, 'my-tools/my-tools.db'), 'db')
    symlinkSync(`host-${process.pid}`, join(appData, 'my-tools/SingletonLock'))
    expect(adoptFormerData(appData, projects)).toContain('Thử lại')
    expect(read('my-tools/my-tools.db')).toBe('db')
  })
})

import { powerMonitor, systemPreferences } from 'electron'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { z } from 'zod'
import { SettingsStore } from '../database/settings-store'
import type { Ipc } from '../ipc'
import { EMPTY_LOCK, LockService, lockSchema, sessionSchema, type LockData } from './service'

/** When the machine sleeps or the screen locks, sessions this many minutes or shorter get locked. */
const SENSITIVE_MINUTES = 5

/** Verifies the machine's owner: Touch ID, or the macOS admin password dialog if the machine has none. */
async function verifyOwner() {
  if (systemPreferences.canPromptTouchID()) return systemPreferences.promptTouchID('đặt lại mật khẩu khoá app')
  await promisify(execFile)('/usr/bin/osascript', ['-e', 'do shell script "true" with prompt "Our Globe muốn đặt lại mật khẩu khoá app." with administrator privileges'])
}

export async function createLock(ipc: Ipc, toolId: z.ZodType<string>, emit: (state: ReturnType<LockService['state']>) => void) {
  const store = new SettingsStore<LockData>('lock', lockSchema, EMPTY_LOCK)
  await store.load()
  const lock = new LockService(store)

  let last = JSON.stringify(lock.state())
  const publish = () => {
    const state = lock.state()
    const next = JSON.stringify(state)
    if (next === last) return
    last = next
    emit(state)
  }
  // Sessions expire on their own so they must be polled periodically.
  const timer = setInterval(publish, 1000)
  const done = async (work: Promise<void> | void) => {
    await work
    publish()
    return lock.state()
  }

  const password = z.string().max(200)
  const options = z.object({ session: sessionSchema }).strict()
  ipc.handle('core:lock:state', [], () => lock.state())
  ipc.handle('core:lock:set', [toolId, password, options], (id, value, o) => done(lock.set(id, value, o)))
  ipc.handle('core:lock:remove', [toolId, password], (id, value) => done(lock.remove(id, value)))
  ipc.handle('core:lock:unlock', [toolId, password], (id, value) => done(lock.unlock(id, value)))
  ipc.handle('core:lock:touch', [toolId], (id) => lock.touch(id))
  ipc.handle('core:lock:leave', [toolId], (id) => done(lock.lock((other, session) => other === id && session === 0)))
  ipc.handle('core:lock:now', [toolId], (id) => done(lock.lock((other) => other === id)))
  ipc.handle('core:lock:reset', [password], async (next) => {
    await verifyOwner().catch(() => {
      throw new Error('Chưa xác minh được chủ máy nên mật khẩu giữ nguyên, hãy thử lại')
    })
    return done(lock.reset(next))
  })

  const sleep = () => void done(lock.lock((_, session) => session >= 0 && session <= SENSITIVE_MINUTES))
  powerMonitor.on('lock-screen', sleep)
  powerMonitor.on('suspend', sleep)

  return {
    isLocked: (id: string) => lock.isLocked(id),
    /** A hidden window also counts as leaving the tool. */
    hidden: () => void done(lock.lock((_, session) => session === 0)),
    dispose: () => clearInterval(timer)
  }
}

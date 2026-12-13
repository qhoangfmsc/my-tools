import { powerMonitor, systemPreferences } from 'electron'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { z } from 'zod'
import { SettingsStore } from '../database/settings-store'
import { APP_LOCK } from '../../shared/lock'
import type { Ipc } from '../ipc'
import { closedBySleep, EMPTY_LOCK, LockService, lockSchema, sessionSchema, type LockData } from './service'

/** Verifies the machine's owner: Touch ID, or the macOS admin password dialog if the machine has none. */
async function verifyOwner() {
  if (systemPreferences.canPromptTouchID()) return systemPreferences.promptTouchID('đặt lại mật khẩu khoá app')
  await promisify(execFile)('/usr/bin/osascript', ['-e', 'do shell script "true" with prompt "Our World muốn đặt lại mật khẩu khoá app." with administrator privileges'])
}

export async function createLock(
  ipc: Ipc,
  toolId: z.ZodType<string>,
  emit: (state: ReturnType<LockService['state']>) => void,
  /** Tools doing work right now (a recording, an answer being written). */
  working: () => string[]
) {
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
  const timer = setInterval(() => {
    // Work in progress counts as use: nothing locks under the user's hands.
    const busy = working()
    busy.forEach((id) => lock.touch(id))
    if (busy.length) lock.touch(APP_LOCK)
    publish()
  }, 1000)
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
  // Behind the app's lock screen, key presses must not keep tool sessions alive.
  ipc.handle('core:lock:touch', [toolId], (id) => {
    if (!lock.isLocked(APP_LOCK)) lock.touch(id)
  })
  ipc.handle('core:lock:leave', [toolId], (id) => done(lock.lock((other, session) => other === id && session === 0)))
  ipc.handle('core:lock:now', [toolId], (id) => done(lock.lock((other) => other === id)))
  ipc.handle('core:lock:reset', [password], async (next) => {
    await verifyOwner().catch(() => {
      throw new Error('Chưa xác minh được chủ máy nên mật khẩu giữ nguyên, hãy thử lại')
    })
    return done(lock.reset(next))
  })

  const sleep = () => void done(lock.lock(closedBySleep))
  powerMonitor.on('lock-screen', sleep)
  powerMonitor.on('suspend', sleep)

  return {
    /** Closed by its own lock, or because the whole app is locked. */
    isLocked: (id: string) => lock.isLocked(APP_LOCK) || lock.isLocked(id),
    /** A hidden window also counts as leaving the tool. */
    hidden: () => void done(lock.lock((_, session) => session === 0)),
    dispose: () => clearInterval(timer)
  }
}

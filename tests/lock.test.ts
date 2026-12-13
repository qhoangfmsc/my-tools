import { describe, expect, it } from 'vitest'
import { APP_LOCK } from '../src/core/shared/lock'
import { closedBySleep, EMPTY_LOCK, LockService, lockSchema, type LockData, type LockStorage } from '../src/core/main/lock/service'

function setup(data: LockData = EMPTY_LOCK) {
  const clock = { now: 1_000_000 }
  const store: LockStorage = {
    current: structuredClone(data),
    async update(patch) {
      this.current = lockSchema.parse({ ...this.current, ...patch })
    }
  }
  const make = () => new LockService(store, () => clock.now)
  return { clock, store, make, lock: make() }
}
const minutes = (n: number) => n * 60_000

describe('tool lock', () => {
  it('sets a lock, stores only the hash, opens with the right password', async () => {
    const { lock, store } = setup()
    await expect(lock.set('a', '12345', { session: 5 })).rejects.toThrow('ít nhất')
    await lock.set('a', 'mat-khau', { session: 5 })
    expect(JSON.stringify(store.current)).not.toContain('mat-khau')
    expect(lock.isLocked('a')).toBe(true)
    expect(lock.isLocked('b')).toBe(false)
    await expect(lock.unlock('a', 'sai')).rejects.toThrow('Sai mật khẩu')
    await lock.unlock('a', 'mat-khau')
    expect(lock.isLocked('a')).toBe(false)
    // With a shared password already set, locking another tool or unlocking both must enter the correct one.
    await expect(lock.set('b', 'khac-han', { session: 5 })).rejects.toThrow('Sai')
    await expect(lock.remove('a', 'khac-han')).rejects.toThrow('Sai')
    await lock.remove('a', 'mat-khau')
    expect(lock.state().tools).toEqual({})
  })

  it('the session counts from when use stops', async () => {
    const { lock, clock } = setup()
    await lock.set('a', 'mat-khau', { session: 5 })
    await lock.unlock('a', 'mat-khau')
    clock.now += minutes(4)
    lock.touch('a')
    clock.now += minutes(4)
    expect(lock.isLocked('a')).toBe(false)
    clock.now += minutes(1)
    expect(lock.isLocked('a')).toBe(true)
    lock.touch('a')
    expect(lock.isLocked('a')).toBe(true)
  })

  it('quitting the app locks again, even a 24-hour session', async () => {
    const { lock, make } = setup()
    await lock.set('a', 'mat-khau', { session: 1440 })
    await lock.unlock('a', 'mat-khau')
    expect(lock.isLocked('a')).toBe(false)
    expect(make().isLocked('a')).toBe(true)
  })

  it('locking now closes an open session', async () => {
    const { lock } = setup()
    await lock.set('a', 'mat-khau', { session: -1 })
    await lock.unlock('a', 'mat-khau')
    lock.lock()
    expect(lock.isLocked('a')).toBe(true)
  })

  it('many wrong attempts must wait, even after reopening the app', async () => {
    const { lock, clock, make } = setup()
    await lock.set('a', 'mat-khau', { session: 5 })
    for (let i = 0; i < 5; i++) await expect(lock.unlock('a', 'sai')).rejects.toThrow('Sai')
    await expect(make().unlock('a', 'mat-khau')).rejects.toThrow('thử lại sau 30 giây')
    clock.now += 31_000
    await make().unlock('a', 'mat-khau')
  })

  it('resetting the password locks everything', async () => {
    const { lock } = setup()
    await lock.set('a', 'mat-khau', { session: 5 })
    await lock.unlock('a', 'mat-khau')
    await lock.reset('dat-lai')
    expect(lock.isLocked('a')).toBe(true)
    await lock.unlock('a', 'dat-lai')
  })

  it('setting the lock on the whole app keeps the person in, until the next start', async () => {
    const { lock, make } = setup()
    await lock.set(APP_LOCK, 'mat-khau', { session: 5 })
    expect(lock.isLocked(APP_LOCK)).toBe(false)
    expect(make().isLocked(APP_LOCK)).toBe(true)
  })

  it('sleep closes the whole app whatever its session, and only short tool sessions', async () => {
    const { lock } = setup()
    await lock.set(APP_LOCK, 'mat-khau', { session: 1440 })
    await lock.set('a', 'mat-khau', { session: 60 })
    await lock.unlock('a', 'mat-khau')
    lock.lock(closedBySleep)
    expect(lock.isLocked(APP_LOCK)).toBe(true)
    expect(lock.isLocked('a')).toBe(false)
  })
})

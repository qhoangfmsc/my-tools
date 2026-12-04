import { describe, expect, it } from 'vitest'
import { EMPTY_LOCK, LockService, lockSchema, type LockData, type LockStorage } from '../src/core/main/lock/service'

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

describe('khoá tool', () => {
  it('đặt khoá, chỉ lưu bản băm, mở bằng đúng mật khẩu', async () => {
    const { lock, store } = setup()
    await expect(lock.set('a', '12345', { session: 5 })).rejects.toThrow('ít nhất')
    await lock.set('a', 'mat-khau', { session: 5 })
    expect(JSON.stringify(store.current)).not.toContain('mat-khau')
    expect(lock.isLocked('a')).toBe(true)
    expect(lock.isLocked('b')).toBe(false)
    await expect(lock.unlock('a', 'sai')).rejects.toThrow('Sai mật khẩu')
    await lock.unlock('a', 'mat-khau')
    expect(lock.isLocked('a')).toBe(false)
    // Đã có mật khẩu chung thì khoá thêm hay bỏ khoá đều phải nhập đúng.
    await expect(lock.set('b', 'khac-han', { session: 5 })).rejects.toThrow('Sai')
    await expect(lock.remove('a', 'khac-han')).rejects.toThrow('Sai')
    await lock.remove('a', 'mat-khau')
    expect(lock.state().tools).toEqual({})
  })

  it('phiên tính từ lúc ngừng dùng', async () => {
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

  it('tắt app là khoá lại, kể cả phiên 24 giờ', async () => {
    const { lock, make } = setup()
    await lock.set('a', 'mat-khau', { session: 1440 })
    await lock.unlock('a', 'mat-khau')
    expect(lock.isLocked('a')).toBe(false)
    expect(make().isLocked('a')).toBe(true)
  })

  it('khoá ngay đóng phiên đang mở', async () => {
    const { lock } = setup()
    await lock.set('a', 'mat-khau', { session: -1 })
    await lock.unlock('a', 'mat-khau')
    lock.lock()
    expect(lock.isLocked('a')).toBe(true)
  })

  it('sai nhiều lần phải chờ, kể cả sau khi mở lại app', async () => {
    const { lock, clock, make } = setup()
    await lock.set('a', 'mat-khau', { session: 5 })
    for (let i = 0; i < 5; i++) await expect(lock.unlock('a', 'sai')).rejects.toThrow('Sai')
    await expect(make().unlock('a', 'mat-khau')).rejects.toThrow('thử lại sau 30 giây')
    clock.now += 31_000
    await make().unlock('a', 'mat-khau')
  })

  it('đổi mật khẩu cần mật khẩu cũ; đặt lại thì khoá hết', async () => {
    const { lock } = setup()
    await lock.set('a', 'mat-khau', { session: 5 })
    await expect(lock.changePassword('sai', 'moi-tinh')).rejects.toThrow('Sai')
    await lock.changePassword('mat-khau', 'moi-tinh')
    await lock.unlock('a', 'moi-tinh')
    await lock.reset('dat-lai')
    expect(lock.isLocked('a')).toBe(true)
    await lock.unlock('a', 'dat-lai')
  })
})

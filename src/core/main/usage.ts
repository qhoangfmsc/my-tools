import { app } from 'electron'
import { execFile } from 'node:child_process'
import { cpus } from 'node:os'
import { parseFootprint, type Share, type Usage } from '../shared/usage'

/** Hai lần đo cách nhau quá lâu thì trung bình không còn là "hiện tại". */
const STALE_MS = 10_000

const previous = new Map<number, number>()
let at = 0

const part = (type: string): keyof Omit<Share, 'total'> => (type === 'Tab' ? 'ui' : type === 'GPU' ? 'graphics' : 'background')

const rounded = (share: Share): Share => ({
  ui: Math.round(share.ui), graphics: Math.round(share.graphics), background: Math.round(share.background), total: Math.round(share.total)
})

/** `Device Utilization %` mà macOS công bố cho card đồ hoạ; không cần quyền quản trị. */
export const gpuBusy = () => new Promise<number | null>((resolve) => {
  if (process.platform !== 'darwin') return resolve(null)
  execFile('/usr/sbin/ioreg', ['-r', '-d', '1', '-w', '0', '-c', 'IOAccelerator'], { timeout: 2000 }, (error, out) => {
    const found = !error && /"Device Utilization %"=(\d+)/.exec(out)
    resolve(found ? Number(found[1]) : null)
  })
})

/** Đo bộ nhớ tốn công hơn đo CPU nên nhớ tạm. */
const MEMORY_MS = 8000
let sizes = new Map<number, number>()
let sizedAt = -MEMORY_MS

/**
 * Cộng bộ nhớ "đang nằm trong RAM" của từng tiến trình thì phần dùng chung bị đếm nhiều lần.
 * macOS có con số riêng của mỗi tiến trình; không đọc được thì đành dùng cách cộng thô.
 */
async function footprints(pids: number[]): Promise<Map<number, number>> {
  if (process.platform !== 'darwin' || performance.now() - sizedAt < MEMORY_MS) return sizes
  sizedAt = performance.now()
  sizes = await new Promise((resolve) => {
    execFile('/usr/bin/footprint', pids.map(String), { timeout: 3000 }, (_, out) => resolve(parseFootprint(out ?? '')))
  })
  return sizes
}

export async function readUsage(): Promise<Usage> {
  const now = performance.now()
  const seconds = (now - at) / 1000
  const fresh = at > 0 && now - at < STALE_MS
  at = now
  const cpu: Share = { ui: 0, graphics: 0, background: 0, total: 0 }
  const memory: Share = { ui: 0, graphics: 0, background: 0, total: 0 }
  const metrics = app.getAppMetrics()
  // Lấy số CPU trước rồi mới chờ đo bộ nhớ, để khoảng đo CPU không bị xê dịch.
  for (const process of metrics) {
    const name = part(process.type)
    const used = process.cpu.cumulativeCPUUsage
    const before = previous.get(process.pid)
    // Thiếu số cộng dồn thì dùng số phần trăm của Electron (đã chia cho số nhân).
    const percent = used === undefined ? process.cpu.percentCPUUsage * cpus().length : before === undefined ? 0 : ((used - before) / seconds) * 100
    if (used !== undefined) previous.set(process.pid, used)
    cpu[name] += percent
    cpu.total += percent
  }
  const measured = await footprints(metrics.map((m) => m.pid))
  for (const { pid, type, memory: raw } of metrics) {
    const size = measured.get(pid) ?? raw.workingSetSize / 1024
    memory[part(type)] += size
    memory.total += size
  }
  return { cpu: fresh ? rounded(cpu) : null, memory: rounded(memory), gpu: await gpuBusy() }
}

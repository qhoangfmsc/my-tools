import { execFile } from 'node:child_process'
import { parseSpeedLimit } from '../shared/format'

/** % tốc độ CPU còn lại khi hệ thống hạ vì nóng (100 = bình thường); null ngoài macOS hoặc khi không đọc được. */
export const speedLimit = () => new Promise<number | null>((resolve) => {
  if (process.platform !== 'darwin') return resolve(null)
  execFile('/usr/bin/pmset', ['-g', 'therm'], { timeout: 2000 }, (error, out) => resolve(error ? null : parseSpeedLimit(out)))
})

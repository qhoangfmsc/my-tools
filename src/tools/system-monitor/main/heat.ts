import { execFile } from 'node:child_process'
import { parseSpeedLimit } from '../shared/format'

/** % of CPU speed left when the system throttles for heat (100 = normal); null outside macOS or when unreadable. */
export const speedLimit = () => new Promise<number | null>((resolve) => {
  if (process.platform !== 'darwin') return resolve(null)
  execFile('/usr/bin/pmset', ['-g', 'therm'], { timeout: 2000 }, (error, out) => resolve(error ? null : parseSpeedLimit(out)))
})

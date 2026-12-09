import { statfs } from 'node:fs/promises'
import { homedir } from 'node:os'
import { z } from 'zod'
import { startReminder } from '../../../core/main/reminder'
import type { BackgroundContext, ToolInstance } from '../../../core/main/tools/types'
import { systemMonitor } from '../info'
import { dueAlert, NONE, type Sent } from '../shared/alerts'
import { percent } from '../shared/format'
import { speedLimit } from './heat'

/** Alerts when the machine is hot enough to be throttled, or the main disk is nearly full. Checks every 5 minutes, very light. */
export function startAlerts(context: BackgroundContext): ToolInstance {
  return startReminder<Sent>(context, {
    key: `${systemMonitor.id}-remind`,
    schema: z.object({ heat: z.number(), disk: z.string() }),
    empty: NONE,
    every: 5 * 60_000,
    async due(sent, now) {
      const disk = await statfs(homedir()).catch(() => null)
      const diskUsed = disk ? percent(disk.blocks - disk.bavail, disk.blocks) : 0
      return dueAlert({ speedLimit: await speedLimit(), diskUsed }, sent, now)
    }
  })
}

import { statfs } from 'node:fs/promises'
import { homedir } from 'node:os'
import { z } from 'zod'
import { startReminder } from '../../../core/main/reminder'
import type { BackgroundContext, ToolInstance } from '../../../core/main/tools/types'
import { mayTinh } from '../info'
import { dueAlert, NONE, type Sent } from '../shared/alerts'
import { percent } from '../shared/format'
import { speedLimit } from './heat'

/** Báo khi máy nóng tới mức bị hạ tốc độ, hoặc ổ chính gần đầy. Kiểm mỗi 5 phút, rất nhẹ. */
export function startAlerts(context: BackgroundContext): ToolInstance {
  return startReminder<Sent>(context, {
    key: `${mayTinh.id}-remind`,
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

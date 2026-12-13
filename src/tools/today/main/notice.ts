/** Once a day, while the app is running: reads the news and says how much is new, so it is known without opening the app. */
import { z } from 'zod'
import { startReminder } from '../../../core/main/reminder'
import type { BackgroundContext, ToolInstance } from '../../../core/main/tools/types'
import { dateKey, within } from '../../../core/shared/date'
import { today } from '../info'
import { readNews } from './news'

const RETRY_MS = 30 * 60_000

export function startNewsNotice(context: BackgroundContext): ToolInstance {
  let triedAt = 0
  return startReminder<{ last: string }>(context, {
    key: `${today.id}-remind`,
    schema: z.object({ last: z.string() }),
    empty: { last: '' },
    async due(sent, now) {
      const day = dateKey(now)
      if (sent.last === day || !within(now, 8, 22) || now.getTime() - triedAt < RETRY_MS) return null
      triedAt = now.getTime()
      const fresh = (await readNews(fetch, now)).articles.filter((a) => a.isNew)
      const headline = fresh.find((a) => a.topic === 'security') ?? fresh[0]
      if (!headline) return null
      return { title: 'Bản tin hôm nay', body: `${fresh.length} tin mới so với hôm qua: ${headline.title}`, sent: { last: day } }
    }
  })
}

import type { Brief } from '../../shared/brief'
import { gather } from './gather'
import type { MainTool } from './types'

/** Gathers what every mini app declares as new today (`MainTool.brief`). */
export const createBrief = (tools: MainTool[], isLocked: (id: string) => boolean) => async (now = new Date()): Promise<Brief> => {
  const { found, hidden } = await gather(tools, isLocked, ({ brief }) => brief && (() => brief.today(now)), 'news of today')
  return { sections: found.map(({ id, value }) => ({ ...value, id })), hidden }
}

import type { Brief } from '../../../core/shared/brief'
import type { News } from './types'

export interface TodayApi {
  /** The kept news, read again from the sources when old or when one of them could not be read. */
  news(): Promise<News>
  /** What the other mini apps have that is new today. */
  brief(): Promise<Brief>
  /** False after "do not show again today". */
  due(): Promise<boolean>
  hideToday(): Promise<void>
}

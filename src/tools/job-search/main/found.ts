import type { SiteId, SourceId } from '../shared/posts'

/** One job as a site describes it, before it is stored. */
export interface Found {
  key: string
  source: SourceId | SiteId
  url: string
  title: string
  company: string
  location: string
  salary: string
  /** Empty when only a list entry was seen. */
  jd: string
  postedAt: string
}

export const TOPICS = [
  { id: 'hot', label: 'Tin nóng' },
  { id: 'tech', label: 'Công nghệ' },
  { id: 'security', label: 'Bảo mật' }
] as const
export type TopicId = (typeof TOPICS)[number]['id']

export interface Article {
  topic: TopicId
  source: string
  title: string
  summary: string
  url: string
  /** ISO time it was published. */
  at: string
  /** Not there the last day the news was read. */
  isNew: boolean
}

export interface News {
  articles: Article[]
  /** ISO time of the last read that reached a source, empty before the first. */
  fetchedAt: string
  /** Sources that could not be read at the last try. */
  failed: string[]
}

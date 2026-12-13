/** The day's news: a few public RSS feeds, kept so that what is new since the day before can be marked. */
import { z } from 'zod'
import { SettingsStore } from '../../../core/main/database/settings-store'
import { dateKey } from '../../../core/shared/date'
import { today } from '../info'
import { parseFeed } from '../shared/feed'
import { TOPICS, type Article, type News, type TopicId } from '../shared/types'

const FEEDS: { topic: TopicId; source: string; url: string }[] = [
  { topic: 'hot', source: 'VnExpress', url: 'https://vnexpress.net/rss/tin-noi-bat.rss' },
  { topic: 'tech', source: 'VnExpress Số hóa', url: 'https://vnexpress.net/rss/so-hoa.rss' },
  { topic: 'tech', source: 'Tuổi Trẻ', url: 'https://tuoitre.vn/rss/nhip-song-so.rss' },
  { topic: 'security', source: 'The Hacker News', url: 'https://feeds.feedburner.com/TheHackersNews' },
  { topic: 'security', source: 'BleepingComputer', url: 'https://www.bleepingcomputer.com/feed/' }
]
const PER_FEED = 15
const MAX_CHARS = 1_500_000
const TIMEOUT_MS = 10_000
const STALE_MS = 2 * 3600_000
/** While a source could not be read, it is tried again this soon rather than when the news grows old. */
const RETRY_MS = 30_000

const article = z.object({
  topic: z.enum(TOPICS.map((t) => t.id) as [TopicId, ...TopicId[]]),
  source: z.string(), title: z.string(), summary: z.string(), url: z.string(), at: z.string(), isNew: z.boolean()
})
const schema = z.object({
  articles: z.array(article),
  fetchedAt: z.string(),
  failed: z.array(z.string()),
  /** Addresses that were there the last earlier day. */
  before: z.array(z.string()),
  /** The day "do not show again today" was chosen. */
  hiddenDay: z.string()
})
type Saved = z.infer<typeof schema>

const store = new SettingsStore<Saved>(today.id, schema, { articles: [], fetchedAt: '', failed: [], before: [], hiddenDay: '' })

async function readFeed(feed: (typeof FEEDS)[number], get: typeof fetch, now: Date) {
  const response = await get(feed.url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { 'user-agent': 'Mozilla/5.0 (compatible; FeedReader)' } })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const xml = await response.text()
  if (xml.length > MAX_CHARS) throw new Error('Feed too large')
  const items = parseFeed(xml, now).slice(0, PER_FEED)
  if (!items.length) throw new Error('No items in the feed')
  return items.map((item) => ({ ...item, topic: feed.topic, source: feed.source }))
}

const view = ({ articles, fetchedAt, failed }: Saved): News => ({ articles, fetchedAt, failed })

async function refresh(get: typeof fetch, now: Date): Promise<News> {
  const saved = await store.load()
  const newDay = !saved.fetchedAt || dateKey(new Date(saved.fetchedAt)) !== dateKey(now)
  const before = newDay ? saved.articles.map((a) => a.url) : saved.before
  const seen = new Set(before)
  const failed: string[] = []
  let reached = false
  const lists = await Promise.all(FEEDS.map(async (feed) => {
    try {
      const items = await readFeed(feed, get, now)
      reached = true
      return items.map<Article>((item) => ({ ...item, isNew: seen.size ? !seen.has(item.url) : dateKey(new Date(item.at)) === dateKey(now) }))
    } catch (error) {
      console.error(`Could not read the news of ${feed.source}`, error)
      failed.push(feed.source)
      // What was read before stays rather than vanishing.
      return saved.articles.filter((a) => a.source === feed.source).map((a) => ({ ...a, isNew: a.isNew && !newDay }))
    }
  }))
  // With no source reached the old news and its date stay, so the next look tries again.
  if (!reached) return view(await store.update({ failed }))
  const articles = lists.flat().sort((a, b) => b.at.localeCompare(a.at))
  return view(await store.update({ articles, before, failed, fetchedAt: now.toISOString() }))
}

let running: Promise<News> | null = null
let triedAt = 0

export async function readNews(get: typeof fetch = fetch, now = new Date()): Promise<News> {
  const saved = await store.load()
  if (running) return running
  const age = now.getTime() - Date.parse(saved.fetchedAt)
  const fresh = saved.fetchedAt && age < STALE_MS && dateKey(new Date(saved.fetchedAt)) === dateKey(now)
  if (saved.failed.length ? Math.abs(now.getTime() - triedAt) < RETRY_MS : fresh) return view(saved)
  triedAt = now.getTime()
  running = refresh(get, now).finally(() => (running = null))
  return running
}

export const isDue = async (now: Date) => (await store.load()).hiddenDay !== dateKey(now)

export async function hideToday(now: Date) {
  await store.load()
  await store.update({ hiddenDay: dateKey(now) })
}

/** Searches the chosen sites and reads the job-alert emails: on demand from the screen, and once a day while the app is running. */
import { z } from 'zod'
import { SettingsStore } from '../../../core/main/database/settings-store'
import { startReminder } from '../../../core/main/reminder'
import type { BackgroundContext, ToolInstance } from '../../../core/main/tools/types'
import { dateKey } from '../../../core/shared/date'
import { jobSearch } from '../info'
import { fold } from '../../../core/shared/text'
import { LOCATIONS, SOURCES, type LocationId, type SourceId } from '../shared/posts'
import { DEFAULT_SEARCH, LIMITS, type SearchResult, type SearchSettings } from '../shared/types'
import { mailState, readMailJobs } from './mail'
import { posts } from './repositories'
import { SEARCHERS } from './sources'

const schema = z.object({
  keywords: z.array(z.string()),
  skills: z.array(z.string()),
  places: z.array(z.enum(LOCATIONS.map((l) => l.id) as [LocationId, ...LocationId[]])),
  minSalary: z.number(),
  excluded: z.array(z.string()),
  sources: z.array(z.enum(SOURCES.map((s) => s.id) as [SourceId, ...SourceId[]])),
  daily: z.boolean(),
  lastRunAt: z.string()
})

/** The first version kept one place only, under `location`. */
function upgrade(stored: unknown) {
  const old = stored as { location?: string; places?: string[] } | undefined
  return old?.location && !old.places ? { ...old, places: [old.location] } : old
}

/** One store for the screen and the daily search; load before reading or writing. */
export const searchSettings = new SettingsStore<SearchSettings>(`${jobSearch.id}-search`, schema, DEFAULT_SEARCH, upgrade)

/** The daily search waits for this hour, so its notification never comes at night. */
const DAILY_HOUR = 8
/** How long the scheduled search waits before trying again when no site answered (offline, for example). */
const RETRY_MS = 30 * 60_000

/** What the sites are asked for: the positions first, then the skills, each once. */
function queriesOf({ keywords, skills }: SearchSettings): string[] {
  const unique = new Map([...keywords, ...skills].map((q) => [fold(q), q]))
  return [...unique.values()].slice(0, LIMITS.queries)
}

async function search(get: typeof fetch, now: Date, readMail: typeof readMailJobs): Promise<SearchResult> {
  const settings = await searchSettings.load()
  const { sources } = settings
  const queries = queriesOf(settings)
  const { address } = await mailState()
  const searching = queries.length > 0 && sources.length > 0
  if (!searching && !address) throw new Error('Chưa có gì để tìm: hãy điền vị trí muốn tìm trong "Tiêu chí", hoặc kết nối Gmail')
  const failed = new Set<SourceId | 'gmail'>()
  let reached = false
  let added = 0
  if (address) {
    try {
      const found = await readMail(now)
      reached = true
      added += (await posts.merge(found.map((job) => ({ ...job, keyword: '' })))).added
    } catch (error) {
      console.error('Could not read job emails', error)
      failed.add('gmail')
    }
  }
  // Jobs are stored wherever they are: the chosen places filter the list, so changing them brings jobs back.
  const results = await Promise.all((searching ? sources : []).map(async (source) => {
    try {
      const found = await SEARCHERS[source](queries, get)
      reached = true
      return found
    } catch (error) {
      console.error(`Job search failed on ${source}`, error)
      failed.add(source)
      return []
    }
  }))
  added += await posts.addFound(results.flat().map((found) => ({ ...found, keyword: '' })))
  if (reached) await searchSettings.update({ lastRunAt: now.toISOString() })
  return { added, failed: [{ id: 'gmail' as const, label: 'Gmail' }, ...SOURCES].filter((s) => failed.has(s.id)).map((s) => s.label) }
}

let running: Promise<SearchResult> | null = null

/** A second request while one is running waits for it instead of asking the sites twice. */
export function runSearch(get: typeof fetch = fetch, now = new Date(), readMail = readMailJobs): Promise<SearchResult> {
  running ??= search(get, now, readMail).finally(() => (running = null))
  return running
}

/** Due once per calendar day; a search the user ran that day counts. A day the app was closed is made up on opening it. */
export function dueSearch(settings: SearchSettings, now: Date, mail = false): boolean {
  const { daily, sources, lastRunAt } = settings
  if (!daily || now.getHours() < DAILY_HOUR || !(mail || (queriesOf(settings).length && sources.length))) return false
  return !lastRunAt || dateKey(new Date(lastRunAt)) !== dateKey(now)
}

/** The postings that came in today, newest first; the ones typed in by hand or dismissed are not news. */
export async function foundToday(now: Date) {
  const today = dateKey(now)
  return (await posts.list()).filter((p) => dateKey(new Date(p.foundAt)) === today && p.source !== 'manual' && p.stage !== 'hidden')
}

export function startDailySearch(context: BackgroundContext): ToolInstance {
  let triedAt = 0
  return startReminder<{ last: string }>(context, {
    key: `${jobSearch.id}-remind`,
    schema: z.object({ last: z.string() }),
    empty: { last: '' },
    async due(_, now) {
      if (now.getTime() - triedAt < RETRY_MS || !dueSearch(await searchSettings.load(), now, !!(await mailState()).address)) return null
      triedAt = now.getTime()
      const { added } = await runSearch(fetch, now)
      if (!added) return null
      const first = (await foundToday(now)).slice(0, 2).map((p) => [p.title, p.company].filter(Boolean).join(' - '))
      return { title: 'Tìm việc', body: [`Hôm nay có ${added} job mới`, first.join('; ')].filter(Boolean).join(': '), sent: { last: dateKey(now) } }
    }
  })
}

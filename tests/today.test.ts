import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { createBrief } from '../src/core/main/tools/brief'
import type { MainTool } from '../src/core/main/tools/types'
import { jobBrief } from '../src/tools/job-search/main/brief'
import { posts } from '../src/tools/job-search/main/repositories'
import { hideToday, isDue, readNews } from '../src/tools/today/main/news'
import { parseFeed } from '../src/tools/today/shared/feed'

const dir = mkdtempSync(join(tmpdir(), 'today '))
vi.mock('electron', () => ({ app: { getPath: () => dir }, safeStorage: {}, shell: {} }))

const item = (title: string, link: string, date = 'Sun, 13 Dec 2026 07:00:00 +0700') =>
  `<item><title><![CDATA[${title}]]></title><link>${link}</link><pubDate>${date}</pubDate><description><![CDATA[<a href="x"><img src="y"></a>Body &amp; more]]></description></item>`

/** Every source answers with these links; `down` names hosts that fail. */
const sources = (links: string[], down: string[] = []) => ((url: string) => {
  const host = new URL(url).hostname
  if (down.includes(host)) return Promise.reject(new Error('offline'))
  return Promise.resolve(new Response(`<rss><channel>${links.map((l) => item(`News ${l}`, `https://${host}/${l}`)).join('')}</channel></rss>`))
}) as typeof fetch

describe('reading a feed', () => {
  it('keeps plain text and https addresses only', () => {
    const now = new Date('2026-12-13T08:00:00+07:00')
    const xml = item('A &lt;b&gt; &#8220;title&#8221;', 'https://a.com/1') + item('Script', 'javascript:alert(1)') + item('Old web', 'http://a.com/2')
      + item('No date', 'https://a.com/3', 'soon') + item('Narrow space', 'https://a.com/4', '12/12/2026 5:37:00 PM')
    const found = parseFeed(xml, now)
    expect(found.map((f) => f.url)).toEqual(['https://a.com/1', 'https://a.com/3', 'https://a.com/4'])
    expect(found[0]).toMatchObject({ title: 'A <b> “title”', summary: 'Body & more' })
    expect(found[1]!.at).toBe(now.toISOString())
    expect(new Date(found[2]!.at).getHours()).toBe(17)
  })
})

describe('the day’s notice', () => {
  beforeAll(() => {
    execFileSync('bash', [resolve(__dirname, '../scripts/migrate.sh')], { env: { ...process.env, APP_USER_DATA: dir }, stdio: 'pipe' })
  }, 60_000)
  afterAll(async () => {
    await (await import('../src/core/main/database/client')).disconnect()
    rmSync(dir, { recursive: true, force: true })
  })

  it('marks what was not there the day before, and keeps the news of a source that is down', async () => {
    const monday = new Date(2026, 11, 14, 9)
    await readNews(sources(['one']), monday)
    const tuesday = new Date(2026, 11, 15, 9)
    const next = await readNews(sources(['one', 'two'], ['tuoitre.vn']), tuesday)
    expect(next.failed).toEqual(['Tuổi Trẻ'])
    const vnexpress = next.articles.filter((a) => a.source === 'VnExpress')
    expect(vnexpress.map((a) => [a.url.split('/').at(-1), a.isNew]).sort()).toEqual([['one', false], ['two', true]])
    expect(next.articles.filter((a) => a.source === 'Tuổi Trẻ')).toHaveLength(1)
    // A source that was down is tried again shortly after, long before the news grows old.
    const retried = await readNews(sources(['one', 'two']), new Date(2026, 11, 15, 9, 1))
    expect(retried.failed).toEqual([])
    // Fresh enough: not read again, and a later read the same day keeps yesterday as the comparison.
    const same = await readNews(sources(['three']), new Date(2026, 11, 15, 9, 30))
    expect(same.articles).toEqual(retried.articles)
    const later = await readNews(sources(['two']), new Date(2026, 11, 15, 15))
    expect(later.articles.every((a) => a.isNew)).toBe(true)
  })

  it('stays away for the rest of the day once dismissed', async () => {
    const day = new Date(2026, 11, 16, 9)
    expect(await isDue(day)).toBe(true)
    await hideToday(day)
    expect(await isDue(new Date(2026, 11, 16, 23))).toBe(false)
    expect(await isDue(new Date(2026, 11, 17, 0, 1))).toBe(true)
  })

  it('lists the jobs that came in today and hides a locked app', async () => {
    const found = { key: 'topdev:1', source: 'topdev' as const, url: 'https://topdev.vn/1', title: 'React', company: 'ABC', location: '', salary: '', jd: '', postedAt: '', keyword: '' }
    await posts.addFound([found])
    const jobs = await jobBrief.today(new Date())
    expect(jobs.items).toMatchObject([{ title: 'React', detail: 'ABC', tag: 'TopDev', url: 'https://topdev.vn/1' }])
    expect((await jobBrief.today(new Date(Date.now() + 86_400_000))).items).toEqual([])

    const tool = { info: { id: 'job-search', name: 'Tìm việc', description: '' }, brief: jobBrief } as unknown as MainTool
    expect((await createBrief([tool], () => false)()).sections[0]!.id).toBe('job-search')
    expect(await createBrief([tool], () => true)()).toEqual({ sections: [], hidden: [{ id: 'job-search', name: 'Tìm việc', failed: false }] })
  })
})

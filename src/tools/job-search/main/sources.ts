/**
 * Job sites that answer plain requests. Each one turns its own response into `Found`. None of these endpoints is a contract:
 * fields are read loosely and a site that changes only drops out of the results.
 */
import { z } from 'zod'
import { htmlToText, matchesKeyword, type SourceId } from '../shared/posts'
import { LIMITS } from '../shared/types'
import type { Found } from './found'

type Fetch = typeof fetch

const PAGE_SIZE = 50
/** Result pages read for each query. */
const PAGES = 2
const TIMEOUT_MS = 20_000

/** One silent retry: most failures here are a slow or dropped connection. */
async function getJson(get: Fetch, url: string, init: RequestInit = {}): Promise<unknown> {
  const attempt = async () => {
    const response = await get(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) })
    if (!response.ok) throw new Error(`Trang tuyển dụng trả lỗi ${response.status}, hãy thử lại sau`)
    return (await response.json()) as unknown
  }
  return attempt().catch(attempt)
}

/** One request per query; the site counts as failed only when none of them answered. */
async function perQuery(queries: string[], run: (query: string) => Promise<Found[]>): Promise<Found[]> {
  const found: Found[] = []
  let failure: unknown
  let answered = false
  for (const query of queries) {
    try {
      found.push(...(await run(query)))
      answered = true
    } catch (error) {
      failure = error
    }
  }
  if (!answered && failure) throw failure instanceof Error ? failure : new Error('Không đọc được trang tuyển dụng, hãy thử lại sau', { cause: failure })
  return found
}

const text = z.string().catch('')
const idText = z.union([z.string(), z.number()]).transform(String)
/** Entries that do not fit are skipped one by one instead of losing the whole page. */
const each = <S extends z.ZodType>(list: unknown[], schema: S): z.infer<S>[] =>
  list.flatMap((item) => {
    const parsed = schema.safeParse(item)
    return parsed.success ? [parsed.data] : []
  })
const isoDate = (value: string) => {
  const time = Date.parse(value)
  return Number.isNaN(time) ? '' : new Date(time).toISOString()
}
const describe = (parts: [string, string][]) =>
  parts.map(([title, html]) => [title, htmlToText(html)] as const).filter(([, body]) => body)
    .map(([title, body]) => `${title}\n${body}`).join('\n\n').slice(0, LIMITS.text)

const vietnamWorksJob = z.object({
  jobId: idText, jobTitle: z.string().min(1), jobUrl: z.url(), companyName: text, prettySalary: text, approvedOn: text,
  jobDescription: text, jobRequirement: text,
  workingLocations: z.array(z.object({ cityName: text })).catch([])
})

async function vietnamWorks(keyword: string, get: Fetch): Promise<Found[]> {
  const found: Found[] = []
  for (let page = 0; page < PAGES; page++) {
    const body = await getJson(get, 'https://ms.vietnamworks.com/job-search/v1.0/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: 0, query: keyword, filter: [], ranges: [], order: [], hitsPerPage: PAGE_SIZE, page })
    })
    const { data, meta } = z.object({ data: z.array(z.unknown()), meta: z.object({ nbPages: z.number().optional() }).catch({}) }).parse(body)
    found.push(...each(data, vietnamWorksJob).map((j): Found => ({
      key: `vietnamworks:${j.jobId}`, source: 'vietnamworks', url: j.jobUrl, title: j.jobTitle.trim(), company: j.companyName,
      location: [...new Set(j.workingLocations.map((l) => l.cityName).filter(Boolean))].join(', '), salary: j.prettySalary,
      jd: describe([['Mô tả công việc', j.jobDescription], ['Yêu cầu', j.jobRequirement]]), postedAt: isoDate(j.approvedOn)
    })))
    if (page + 1 >= (meta.nbPages ?? 1)) break
  }
  return found
}

const topDevJob = z.object({
  id: idText, title: z.string().min(1), detail_url: z.url(), content: text, responsibilities: text, requirements: text,
  skills_str: text,
  company: z.object({ display_name: text }).catch({ display_name: '' }),
  addresses: z.object({ address_region_array: z.array(z.string()) }).catch({ address_region_array: [] }),
  salary: z.object({ value: text }).catch({ value: '' }),
  published: z.object({ datetime: text }).catch({ datetime: '' })
})

/** TopDev writes "00:00:00 01-12-2026" (day first). */
const topDevDate = (value: string) => {
  const found = /(\d{2})-(\d{2})-(\d{4})/.exec(value)
  return found ? isoDate(`${found[3]}-${found[2]}-${found[1]}T12:00:00`) : ''
}

async function topDev(keyword: string, get: Fetch): Promise<Found[]> {
  const found: Found[] = []
  for (let page = 1; page <= PAGES; page++) {
    const url = new URL('https://api.topdev.vn/td/v2/jobs')
    url.search = new URLSearchParams({
      keyword, page: String(page), page_size: String(PAGE_SIZE),
      'fields[job]': 'id,title,detail_url,content,requirements,responsibilities,salary,skills_str,addresses,published,company',
      'fields[company]': 'display_name'
    }).toString()
    const { data, meta } = z.object({ data: z.array(z.unknown()), meta: z.object({ last_page: z.number().optional() }).catch({}) })
      .parse(await getJson(get, url.href))
    found.push(...each(data, topDevJob).map((j): Found => ({
      key: `topdev:${j.id}`, source: 'topdev', url: j.detail_url, title: j.title.trim(), company: j.company.display_name,
      location: j.addresses.address_region_array.join(', '),
      // A hidden salary comes back masked with asterisks.
      salary: j.salary.value.includes('*') ? '' : j.salary.value,
      jd: describe([['Kỹ năng', j.skills_str], ['Giới thiệu', j.content], ['Công việc', j.responsibilities], ['Yêu cầu', j.requirements]]),
      postedAt: topDevDate(j.published.datetime)
    })))
    if (page >= (meta.last_page ?? 1)) break
  }
  return found
}

const remotiveJob = z.object({
  id: idText, url: z.url(), title: z.string().min(1), company_name: text, candidate_required_location: text, salary: text,
  publication_date: text, description: text, tags: z.array(z.string()).catch([])
})

/**
 * Remotive asks for a link back and its name shown, which every post here does, and for few requests: the whole list is
 * fetched once and filtered here.
 */
async function remotive(queries: string[], get: Fetch): Promise<Found[]> {
  const { jobs } = z.object({ jobs: z.array(z.unknown()) }).parse(await getJson(get, 'https://remotive.com/api/remote-jobs'))
  return each(jobs, remotiveJob)
    .filter((j) => queries.some((query) => matchesKeyword(`${j.title} ${j.tags.join(' ')}`, query)))
    .map((j) => ({
      key: `remotive:${j.id}`, source: 'remotive', url: j.url, title: j.title.trim(), company: j.company_name,
      location: `Remote · ${j.candidate_required_location}`, salary: j.salary,
      jd: describe([['Job description', j.description]]), postedAt: isoDate(j.publication_date)
    }))
}

export const SEARCHERS: Record<SourceId, (queries: string[], get: Fetch) => Promise<Found[]>> = {
  vietnamworks: (queries, get) => perQuery(queries, (query) => vietnamWorks(query, get)),
  topdev: (queries, get) => perQuery(queries, (query) => topDev(query, get)),
  remotive
}

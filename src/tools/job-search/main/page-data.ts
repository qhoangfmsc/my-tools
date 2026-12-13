/** Turns what `page-script.ts` read off a page into jobs. The page is someone else's: every field is checked and trimmed. */
import { z } from 'zod'
import { htmlToText, type SiteId } from '../shared/posts'
import { LIMITS } from '../shared/types'
import type { Found } from './found'

const short = z.string().catch('').transform((s) => s.replace(/\s+/g, ' ').trim().slice(0, 200))
const long = z.string().catch('').transform((s) => s.slice(0, LIMITS.text))
const card = z.object({ id: z.string().min(1).max(200), url: z.url(), title: short, company: short, salary: short, location: short })
const posting = z.object({
  title: short,
  description: long,
  datePosted: short,
  hiringOrganization: z.object({ name: short }).catch({ name: '' }),
  jobLocation: z.unknown(),
  baseSalary: z.object({
    currency: short,
    value: z.object({ minValue: z.unknown(), maxValue: z.unknown(), value: z.unknown() }).partial()
  }).partial().catch({})
  // Any of these may be missing from a site's data.
}).partial()
const page = z.object({
  cards: z.array(z.unknown()).catch([]),
  detail: card.extend({ data: z.unknown(), body: long }).nullable().catch(null)
})

/** "Senior Developer Senior Developer with verification" (a copy kept for screen readers) reads once. */
const once = (title: string) => title.replace(/ with verification$/i, '').replace(/^(.{4,}?)\s*\1$/, '$1')
/** "Sign in to view salary" is not a salary. */
const money = (value: string) => (/sign in|log in|login|đăng nhập/i.test(value) ? '' : value)

const plain = (html: string) => {
  const text = htmlToText(html)
  // Some sites store the description as escaped HTML, which reads as tags after one pass.
  return /<\/?[a-z][^>]*>/i.test(text) ? htmlToText(text) : text
}

function salaryOf({ currency = '', value = {} }: NonNullable<z.infer<typeof posting>['baseSalary']> = {}): string {
  const amount = (n: unknown) => (typeof n === 'number' && n > 0 ? n.toLocaleString('vi-VN') : typeof n === 'string' ? n.trim() : '')
  const range = [amount(value.minValue), amount(value.maxValue)].filter(Boolean).join(' - ') || amount(value.value)
  return money(/\d/.test(range) ? `${range} ${currency}`.trim() : range).slice(0, 200)
}

function placeOf(jobLocation: unknown): string {
  const places = [jobLocation].flat().map((item) => {
    const address = (item as { address?: { addressLocality?: unknown; addressRegion?: unknown } } | null)?.address
    return address?.addressRegion ?? address?.addressLocality
  })
  return [...new Set(places.filter((p): p is string => typeof p === 'string' && !!p))].join(', ').slice(0, 200)
}

const clean = (site: SiteId, c: z.infer<typeof card>): Found => ({
  key: `${site}:${c.id}`, source: site,
  // Tracking parameters differ on every visit.
  url: c.url.split(/[?#]/)[0]!,
  title: once(c.title), company: c.company, location: c.location, salary: money(c.salary), jd: '', postedAt: ''
})

export function jobsOnPage(site: SiteId, raw: unknown): Found[] {
  const { cards, detail } = page.parse(raw)
  const jobs = new Map<string, Found>()
  for (const item of cards) {
    const parsed = card.safeParse(item)
    if (parsed.success) jobs.set(parsed.data.id, clean(site, parsed.data))
  }
  if (detail) {
    const listed = jobs.get(detail.id)
    const own = clean(site, detail)
    const data = posting.safeParse(detail.data).data
    const posted = Date.parse(data?.datePosted ?? '')
    jobs.set(detail.id, {
      ...own,
      title: data?.title || own.title || listed?.title || '',
      company: data?.hiringOrganization?.name || listed?.company || own.company,
      location: (data && placeOf(data.jobLocation)) || listed?.location || '',
      salary: listed?.salary || own.salary || (data ? salaryOf(data.baseSalary) : ''),
      jd: plain(data?.description || detail.body.replace(/\n/g, '<br>')),
      postedAt: Number.isNaN(posted) ? '' : new Date(posted).toISOString()
    })
  }
  return [...jobs.values()].filter((job) => job.title)
}

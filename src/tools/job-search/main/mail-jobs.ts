/**
 * Finds the jobs inside a job-alert email. Pure: the email is someone else's text, and none of its links is ever opened
 * (an alert also holds "unsubscribe" links). A link counts only when a job address can be read out of it.
 */
import { fold } from '../../../core/shared/text'
import { htmlToText, LOCATIONS, matchesLocation, SITES, type Site } from '../shared/posts'
import type { Found } from './found'

/** The site that sent a message, checked on the sender's real domain. */
export function siteOfSender(address: string): Site | undefined {
  const domain = address.toLowerCase().split('@')[1] ?? ''
  return SITES.find((s) => domain === s.host || domain.endsWith(`.${s.host}`))
}

/** The job a link leads to: its own address, or one carried in a parameter of a click-counting address. */
function jobAt(site: Site, href: string): { id: string; url: string } | undefined {
  const link = href.replace(/&amp;/g, '&')
  let parameters: string[]
  try {
    parameters = [...new URL(link).searchParams.values()]
  } catch {
    return undefined
  }
  const pattern = new RegExp(site.job)
  for (const candidate of [link, ...parameters]) {
    // LinkedIn marks links inside its emails with "/comm".
    const clean = candidate.split(/[?#]/)[0]!.replace('/comm/jobs/', '/jobs/').replace(/\/$/, '')
    const id = pattern.exec(clean)?.[1]
    if (id) return { id, url: clean }
  }
  return undefined
}

const lines = (html: string) =>
  htmlToText(html.replace(/\s+/g, ' ').replace(/<\/(td|tr|th|table)>/gi, '<br>')).split('\n').map((l) => l.trim()).filter(Boolean)

const BUTTON = /^(view|apply|see |easy apply|xem|ứng tuyển|chi tiết|·|-$)/i
const MONEY = /(\d[\d.,]*\s*(-\s*\$?\s*\d[\d.,]*\s*)?(triệu|tr\b|usd|vnd|vnđ)|\$\s?\d|thoả thuận|thỏa thuận)/i
/** Lines after a job's title that can still be about it. */
const NEAR = 5

const isPlace = (line: string) => line.length < 80 && LOCATIONS.some((l) => matchesLocation(line, [l.id]))
/** Lines alert emails add around a job that are neither its company nor its place. */
const NOISE = /alumni|connections?\b|applicants?|actively|be an early|promoted|easy apply|\bago\b|recruiting|ứng viên|kết nối|tuyển gấp|đang tuyển|^(new|mới|hot|super hot)$/i
/** Links in a message's frame, never a job. */
const FRAME = /unsubscribe|huỷ|hủy|đăng ký|xem tất cả|xem thêm|view all|see more|privacy|chính sách|tải app|download|facebook|linkedin|youtube|cài đặt|tại đây|here/i
const SALARY_HINT = /sign in to view salary|đăng nhập để xem/i

/**
 * The sender line of an email can be forged. Gmail records at the top of each message whether the domain really sent it;
 * only the first such record is Gmail's own, any below came with the message.
 */
export function sentBySite(site: Site, headers: readonly { key: string; value: string }[]): boolean {
  const verdict = headers.find((h) => h.key === 'authentication-results')?.value ?? ''
  // Quoted text is the sender's own (an address may say anything), and each result must open its own part of the record.
  const [server = '', ...results] = verdict.replace(/"[^"]*"/g, '""').split(';').map((part) => part.trim())
  if (!/^mx\.google\.com\b/i.test(server)) return false
  return results.some((result) => {
    const proven = /^dmarc=pass\b.*?\bheader\.from=([a-z0-9.-]+)/i.exec(result) ?? /^dkim=pass\b.*?\bheader\.(?:d=|i=[^\s@]*@)([a-z0-9.-]+)/i.exec(result)
    const domain = proven?.[1]!.toLowerCase()
    return !!domain && (domain === site.host || domain.endsWith(`.${site.host}`))
  })
}

const ANCHOR = /<a\b[^>]*?\shref\s*=\s*(["'])(.*?)\1[^>]*>([\s\S]*?)<\/a>/gi

/** Company, place and salary from the lines that follow a title. */
function details(around: string[]) {
  const [company = '', place = ''] = (around.find((line) => !MONEY.test(line) && !SALARY_HINT.test(line)) ?? '').split(' · ')
  return {
    company: company.slice(0, 200),
    location: (place || around.find((line) => line !== company && isPlace(line)) || '').slice(0, 200),
    salary: (around.find((line) => MONEY.test(line)) ?? '').slice(0, 200)
  }
}

const near = (lineList: string[], title: string) => lineList.filter((line) => !BUTTON.test(line) && !NOISE.test(line) && line !== title).slice(0, NEAR)

export function jobsInEmail(sender: string, html: string): Found[] {
  const site = siteOfSender(sender)
  if (!site) return []
  const links = [...html.matchAll(ANCHOR)].map((m) => ({ href: m[2]!, start: m.index, end: m.index + m[0].length, text: lines(m[3]!) }))
  const anchors = links.flatMap((link) => {
    const job = jobAt(site, link.href)
    return job ? [{ ...link, ...job }] : []
  })
  const jobs = new Map<string, Found>()
  for (const [index, anchor] of anchors.entries()) {
    const [title = '', ...inside] = anchor.text
    // A logo or a "View job" button links to the same job but names nothing.
    if (jobs.has(anchor.id) || title.length < 4 || BUTTON.test(title)) continue
    const next = anchors.slice(index + 1).find((a) => a.id !== anchor.id)
    const around = near([...inside, ...lines(html.slice(anchor.end, next?.start ?? anchor.end + 2000))], title)
    jobs.set(anchor.id, {
      key: `${site.id}:${anchor.id}`, source: site.id, url: anchor.url, title: title.slice(0, 200), ...details(around), jd: '', postedAt: ''
    })
  }
  // LinkedIn always shows the job's number; the Vietnamese sites may hide the address behind a click counter.
  return jobs.size || site.id === 'linkedin' ? [...jobs.values()] : countedJobs(site, links)
    .map((job) => ({ ...job, ...details(near(job.around, job.title)) }))
    .map(({ around: _, ...job }) => job)

  /** Without a readable address, a link is a job only when a salary follows it. The link is kept for the user to click. */
  function countedJobs(from: Site, all: typeof links) {
    const found: (Found & { around: string[] })[] = []
    for (const link of all) {
      const [title = '', ...inside] = link.text
      if (!link.href.startsWith('https://') || title.length < 8 || title.length > 150) continue
      if (BUTTON.test(title) || FRAME.test(title) || MONEY.test(title) || found.some((job) => job.around.includes(title) || job.title === title)) continue
      const next = all.find((other) => other.start > link.end && other.text.join('').length >= 8)
      const around = near([...inside, ...lines(html.slice(link.end, Math.max(next?.start ?? 0, link.end + 600)))], title)
      if (!around.some((line) => MONEY.test(line) || SALARY_HINT.test(line))) continue
      found.push({
        key: `${from.id}:mail:${fold(`${title}|${around[0] ?? ''}`)}`, source: from.id, url: link.href.replace(/&amp;/g, '&'),
        title, company: '', location: '', salary: '', jd: '', postedAt: '', around
      })
    }
    return found
  }
}

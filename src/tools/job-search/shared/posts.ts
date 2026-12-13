/** Pure rules of the job finder: sources, locations, application stages and cleaning what job sites return. */
import { fold } from '../../../core/shared/text'

export const SOURCES = [
  { id: 'vietnamworks', label: 'VietnamWorks' },
  { id: 'topdev', label: 'TopDev' },
  { id: 'remotive', label: 'Remotive (remote)' }
] as const
export type SourceId = (typeof SOURCES)[number]['id']

/** The places the user can choose; `match` is how a site may spell one once accents are removed. */
export const LOCATIONS = [
  { id: 'ho-chi-minh', label: 'TP. Hồ Chí Minh', match: ['ho chi minh', 'hcm'] },
  { id: 'hanoi', label: 'Hà Nội', match: ['ha noi', 'hanoi'] },
  { id: 'da-nang', label: 'Đà Nẵng', match: ['da nang', 'danang'] },
  { id: 'remote', label: 'Remote', match: ['remote', 'tu xa'] }
] as const
export type LocationId = (typeof LOCATIONS)[number]['id']

export const STAGES = [
  { id: 'saved', label: 'Đang cân nhắc' },
  { id: 'applied', label: 'Đã nộp' },
  { id: 'interview', label: 'Phỏng vấn' },
  { id: 'offer', label: 'Thành công' },
  { id: 'failed', label: 'Trượt' }
] as const
export type TrackedStage = (typeof STAGES)[number]['id']
/** `found`: a search result not acted on yet; `hidden`: dismissed, kept so a later search does not add it again. */
export type Stage = TrackedStage | 'found' | 'hidden'

/**
 * The sites the user browses in the app's own window: they refuse automated reading, so the app only reads the page on screen.
 * `job` matches the address of one posting and captures its id.
 */
export const SITES = [
  {
    id: 'itviec', label: 'ITviec', host: 'itviec.com',
    job: '^https://itviec\\.com/it-jobs/([a-z0-9-]+-\\d{4,})(?=[/?#]|$)',
    search: (keyword: string, place?: LocationId) => `https://itviec.com/it-jobs/${slug(keyword)}${(place && ITVIEC_PLACES[place]) ?? ''}`
  },
  {
    id: 'topcv', label: 'TopCV', host: 'topcv.vn',
    job: '^https://(?:www\\.)?topcv\\.vn/(?:viec-lam/[^/]+/|brand/[^/]+/tuyen-dung/[^/?#]+-j)(\\d+)\\.html',
    search: (keyword: string) => `https://www.topcv.vn/tim-viec-lam-${slug(keyword)}`
  },
  {
    id: 'linkedin', label: 'LinkedIn', host: 'linkedin.com',
    job: '^https://[a-z]+\\.linkedin\\.com/jobs/view/(?:[^/?#]*-)?(\\d+)(?=[/?#]|$)',
    search: (keyword: string, place?: LocationId) =>
      `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(keyword)}&location=${encodeURIComponent((place && LINKEDIN_PLACES[place]) ?? 'Vietnam')}`
  }
] as const
export type Site = (typeof SITES)[number]
export type SiteId = Site['id']

const ITVIEC_PLACES: Partial<Record<LocationId, string>> = { 'ho-chi-minh': '/ho-chi-minh-hcm', hanoi: '/ha-noi', 'da-nang': '/da-nang' }
const LINKEDIN_PLACES: Partial<Record<LocationId, string>> = { 'ho-chi-minh': 'Ho Chi Minh City, Vietnam', hanoi: 'Hanoi, Vietnam', 'da-nang': 'Da Nang, Vietnam' }

const slug = (text: string) => fold(text).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** The browsable site an address belongs to. */
export function siteOf(url: string): Site | undefined {
  try {
    const { protocol, hostname } = new URL(url)
    return protocol === 'https:' ? SITES.find((s) => hostname === s.host || hostname.endsWith(`.${s.host}`)) : undefined
  } catch {
    return undefined
  }
}

export const sourceLabel = (source: string) => [...SOURCES, ...SITES].find((s) => s.id === source)?.label ?? (source === 'manual' ? 'Tự thêm' : source)

/** True when no place was chosen or the site gave none: an unknown place is not a reason to hide a job. */
export function matchesLocation(location: string, wanted: readonly LocationId[]): boolean {
  const text = fold(location)
  return !wanted.length || !text || LOCATIONS.some((l) => wanted.includes(l.id) && l.match.some((name) => text.includes(name)))
}

/**
 * Words as compared: "Front-end", "Front end" and "Frontend" are one word, so are "ReactJS", "React.js" and "React", and a
 * developer is also an engineer, a "dev" or the Vietnamese for programmer.
 */
const words = (value: string) =>
  fold(value)
    .replace(/\b(front|back|full)[ -](end|stack)\b/g, '$1$2')
    .replace(/\.js\b/g, 'js')
    .replace(/\b(engineer|dev|lap trinh vien)\b/g, 'developer')
    .split(/[^a-z0-9+#]+/)
    .filter(Boolean)
    .map((word) => (word.length > 4 ? word.replace(/js$/, '') : word))

/** Prepares a text once to be asked about many keywords: a job description is long. */
export function keywordsIn(text: string): (keyword: string) => boolean {
  const have = new Set(words(text))
  return (keyword) => words(keyword).every((word) => have.has(word))
}

/** Every word of the keyword appears as a whole word: "react" does not match "reaction". */
export const matchesKeyword = (text: string, keyword: string) => keywordsIn(text)(keyword)

const NAMED: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', bull: '•',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', middot: '·', deg: '°'
}
const ACCENTS: Record<string, string> = { grave: '̀', acute: '́', circ: '̂', tilde: '̃', uml: '̈' }

function decode(entity: string, name: string): string {
  if (name.startsWith('#')) {
    const code = name[1]?.toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : Number(name.slice(1))
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : entity
  }
  const accented = /^([a-z])(grave|acute|circ|tilde|uml)$/i.exec(name)
  if (accented) return (accented[1]! + ACCENTS[accented[2]!.toLowerCase()]!).normalize('NFC')
  return NAMED[name] ?? entity
}

/** Plain readable text from the HTML of a job description; nothing of the page's markup reaches the UI. */
export function htmlToText(html: string): string {
  return html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/<li\b[^>]*>\s*/gi, '\n- ')
    .replace(/<(br|\/p|\/div|\/h\d|\/ul|\/ol)\b[^>]*>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&(#?\w+);/g, decode)
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

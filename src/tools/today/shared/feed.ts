/** Reads an RSS feed into plain text. Everything in it comes from outside: nothing of its markup is kept. */

export interface FeedItem {
  title: string
  summary: string
  url: string
  at: string
}

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

const decode = (text: string) =>
  text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] !== '#') return NAMED[code.toLowerCase()] ?? whole
    const point = code[1]?.toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1))
    return point <= 0x10ffff ? String.fromCodePoint(point) : whole
  })

const plain = (xml: string) => decode(xml.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim()

const field = (item: string, name: string) => plain(item.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`))?.[1] ?? '')

const clip = (text: string, length: number) => (text.length > length ? `${text.slice(0, length).trimEnd()}…` : text)

function secureAddress(value: string): string {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' ? url.href : ''
  } catch {
    return ''
  }
}

/** Items with a title and an https address; `now` stands in for a missing or unreadable date. */
export function parseFeed(xml: string, now: Date): FeedItem[] {
  return (xml.match(/<item[\s>][\s\S]*?<\/item>/g) ?? []).flatMap((item) => {
    const title = clip(field(item, 'title'), 200)
    const url = secureAddress(field(item, 'link'))
    if (!title || !url) return []
    // Some sites put a narrow space before AM/PM.
    const stamp = new Date(field(item, 'pubDate').replace(/\u202f/g, ' '))
    const at = Number.isNaN(stamp.getTime()) || stamp > now ? now : stamp
    return [{ title, url, summary: clip(field(item, 'description'), 220), at: at.toISOString() }]
  })
}

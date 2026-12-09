export interface Reply {
  say: string
  vi: string
}

/** Reads <say>/<vi> even while still streaming. A message without tags is kept as is. */
export function parseReply(content: string): Reply {
  if (!content.includes('<say>')) {
    // Still streaming, in the middle of the first opening tag.
    return { say: '<say>'.startsWith(content.trim()) ? '' : content.trim(), vi: '' }
  }
  const part = (tag: string) => {
    const start = content.indexOf(`<${tag}>`)
    if (start < 0) return ''
    const body = content.slice(start + tag.length + 2)
    const end = body.indexOf(`</${tag}>`)
    return (end >= 0 ? body.slice(0, end) : body.replace(/<\/?[a-z]*>?$/, '')).trim()
  }
  return { say: part('say'), vi: part('vi') }
}

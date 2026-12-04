export interface Reply {
  say: string
  vi: string
}

/** Đọc <say>/<vi> kể cả khi đang stream dở. Tin nhắn không có thẻ thì giữ nguyên. */
export function parseReply(content: string): Reply {
  if (!content.includes('<say>')) {
    // Đang stream dở thẻ mở đầu tiên.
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

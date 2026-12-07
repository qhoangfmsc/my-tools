import { stripChords } from './chords'

const ENTITIES: Record<string, string> = { '&nbsp;': ' ', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&amp;': '&' }

/**
 * Chữ thuần của nội dung đã soạn: dùng cho tìm kiếm và xem trước. Mỗi dòng/khối thành một dòng.
 * Chrome để dòng đầu là chữ trần và chỉ bọc các dòng sau trong <div>, nên phải ngắt dòng ở cả thẻ mở lẫn thẻ đóng.
 */
export function htmlToText(html: string): string {
  return html
    // Dòng trống (<div><br></div>) là một dòng thật; đánh dấu riêng để không bị gộp với ranh giới khối.
    .replace(/<(div|p|li|h[1-6]|blockquote)[^>]*>\s*<br\s*\/?>\s*<\/\1>/gi, '\u0001\u0002\u0001')
    .replace(/<\/?(?:div|p|li|h[1-6]|blockquote|ul|ol)[^>]*>/gi, '\u0001')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&(?:nbsp|lt|gt|quot|#39|amp);/g, (e) => ENTITIES[e] ?? e)
    .replace(/\u0001+/g, '\n')
    .replace(/\u0002/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** Tên hiển thị của bài: tên đã đặt, hoặc dòng đầu của lời, hoặc "Chưa đặt tên". */
export function songName(song: { title: string; content: string }): string {
  return song.title.trim() || stripChords(htmlToText(song.content)).split('\n')[0]?.trim().slice(0, 60) || 'Chưa đặt tên'
}

/** Tên mặc định của bài mới: "Sáng tác 07/12/2026 13:38:05". */
export function defaultTitle(now = new Date()): string {
  return `Sáng tác ${formatStamp(now)}`
}

/** Ngày giờ đầy đủ: "07/12/2026 13:38:05". */
export function formatStamp(date: Date): string {
  const two = (n: number) => String(n).padStart(2, '0')
  return `${two(date.getDate())}/${two(date.getMonth() + 1)}/${date.getFullYear()} ${two(date.getHours())}:${two(date.getMinutes())}:${two(date.getSeconds())}`
}

export const formatTime = (seconds: number) => {
  const s = Math.max(0, Math.round(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** Số nửa cung → chữ hiển thị: "+2", "−3", "Gốc". */
export const semitoneLabel = (n: number) => (n === 0 ? 'Gốc' : `${n > 0 ? '+' : '−'}${Math.abs(n)}`)

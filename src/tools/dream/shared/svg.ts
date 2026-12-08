/**
 * Hình do AI vẽ được chèn thẳng vào trang, nên dựng lại từ đầu: chỉ giữ thẻ và thuộc tính vẽ hình,
 * không script, không style, không liên kết ra ngoài.
 */
const TAGS = new Set(['g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'defs', 'linearGradient', 'radialGradient', 'stop', 'text', 'tspan', 'clipPath'])
const ATTRS = new Set([
  'd', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'width', 'height', 'points', 'transform', 'id', 'offset',
  'fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'stroke-opacity', 'opacity',
  'stop-color', 'stop-opacity', 'gradientUnits', 'gradientTransform', 'clip-path', 'font-size', 'font-weight', 'text-anchor', 'dx', 'dy'
])
/** Lớp chuyển động AI được dùng cho đồ vật (định nghĩa trong dream.css). */
export const MOTIONS = ['bay', 'troi', 'nhap', 'quay', 'lac']

const escape = (value: string) => value.replace(/&(?!(amp|lt|gt|quot|#\d+);)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** `prefix` giữ id của từng khung không đụng nhau trong cùng trang. */
export function cleanSvg(source: string, prefix: string): string {
  const out: string[] = []
  /** Thẻ đang mở, kèm đoạn đóng của nó. */
  const open: { tag: string; close: string }[] = []
  const token = /<(\/?)([a-zA-Z][\w:-]*)((?:\s+[\w:-]+\s*=\s*(?:'[^']*'|"[^"]*"))*)\s*(\/?)>|([^<]+)/g
  for (const [, closing, tag, attrs = '', self, text] of source.matchAll(token)) {
    if (text !== undefined) {
      const inside = open.at(-1)?.tag
      if (inside === 'text' || inside === 'tspan') out.push(escape(text))
      continue
    }
    if (!TAGS.has(tag!)) continue
    if (closing) {
      const at = open.map((o) => o.tag).lastIndexOf(tag!)
      if (at >= 0) for (const item of open.splice(at).reverse()) out.push(item.close)
      continue
    }
    let motion = ''
    let kept = ''
    for (const [, name, single, double] of attrs.matchAll(/([\w:-]+)\s*=\s*(?:'([^']*)'|"([^"]*)")/g)) {
      let value = single ?? double ?? ''
      if (name === 'class') {
        motion = value.split(/\s+/).find((c) => MOTIONS.includes(c)) ?? ''
        continue
      }
      if (!ATTRS.has(name!)) continue
      if (/url\s*\(|\\/i.test(value)) {
        const local = /^url\(#([\w-]+)\)$/.exec(value.trim())
        if (!local) continue
        value = `url(#${prefix}${local[1]})`
      } else if (name === 'id') value = prefix + value.replace(/[^\w-]/g, '')
      kept += ` ${name}="${escape(value)}"`
    }
    // Chuyển động bằng CSS sẽ đè mất transform của hình, nên đặt lên nhóm bọc ngoài.
    if (motion) out.push(`<g class="dm-${motion}">`)
    const close = `</${tag}>${motion ? '</g>' : ''}`
    out.push(`<${tag}${kept}>`)
    if (self) out.push(close)
    else open.push({ tag: tag!, close })
  }
  for (const item of open.reverse()) out.push(item.close)
  return out.join('')
}

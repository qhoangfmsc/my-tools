/**
 * Pictures drawn by AI are inserted straight into the page, so they are rebuilt from scratch: only drawing tags and attributes are kept,
 * no script, no style, no external links.
 */
const TAGS = new Set(['g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'defs', 'linearGradient', 'radialGradient', 'stop', 'text', 'tspan', 'clipPath'])
const ATTRS = new Set([
  'd', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'width', 'height', 'points', 'transform', 'id', 'offset',
  'fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'stroke-opacity', 'opacity',
  'stop-color', 'stop-opacity', 'gradientUnits', 'gradientTransform', 'clip-path', 'font-size', 'font-weight', 'text-anchor', 'dx', 'dy'
])
/** Motion classes the AI may use for objects (defined in dream.css). */
export const MOTIONS = ['float', 'drift', 'pulse', 'spin', 'sway']

const escape = (value: string) => value.replace(/&(?!(amp|lt|gt|quot|#\d+);)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** `prefix` keeps each frame's ids from colliding within the same page. */
export function cleanSvg(source: string, prefix: string): string {
  const out: string[] = []
  /** An open tag, together with its closing part. */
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
    // CSS motion would override the shape's transform, so put it on the wrapping group.
    if (motion) out.push(`<g class="dm-${motion}">`)
    const close = `</${tag}>${motion ? '</g>' : ''}`
    out.push(`<${tag}${kept}>`)
    if (self) out.push(close)
    else open.push({ tag: tag!, close })
  }
  for (const item of open.reverse()) out.push(item.close)
  return out.join('')
}

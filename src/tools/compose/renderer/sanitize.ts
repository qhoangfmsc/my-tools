/** Tags that are kept (after normalising names); every attribute, style, colour pasted from elsewhere is dropped. */
const KEEP: Record<string, string> = {
  B: 'b', STRONG: 'b', I: 'i', EM: 'i', U: 'u', S: 's', STRIKE: 's', DEL: 's',
  H1: 'h3', H2: 'h3', H3: 'h3', UL: 'ul', OL: 'ol', LI: 'li', DIV: 'div', P: 'div', BR: 'br', BLOCKQUOTE: 'blockquote'
}
/** Drops the contents too, keeping no text inside. */
const DROP = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE', 'NOSCRIPT', 'SVG', 'HEAD', 'TITLE'])

/** Rebuilds HTML from only the allowed formatting tags. Unknown tags are removed but their text is kept. */
export function cleanHtml(html: string): string {
  const source = new DOMParser().parseFromString(html, 'text/html').body
  const out = document.createElement('div')
  const copy = (from: Node, to: Node) => {
    for (const node of from.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) to.appendChild(document.createTextNode(node.textContent ?? ''))
      else if (node instanceof Element && !DROP.has(node.tagName.toUpperCase())) {
        const tag = KEEP[node.tagName.toUpperCase()]
        if (!tag) copy(node, to)
        else {
          const el = document.createElement(tag)
          if (tag !== 'br') copy(node, el)
          to.appendChild(el)
        }
      }
    }
  }
  copy(source, out)
  return out.innerHTML
}

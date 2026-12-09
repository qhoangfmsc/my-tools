/** How much to shift so the span [start, end] fits within [min, max]; if longer than the frame the start edge wins. */
export function shiftInside(start: number, end: number, min: number, max: number): number {
  if (start < min) return min - start
  if (end > max) return Math.max(max - end, min - start)
  return 0
}

const EDGE = 6

/** The area of an element that is really visible: the window, intersected with every parent frame clipping the content. */
function visibleArea(element: Element) {
  const area = { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight }
  for (let node = element.parentElement; node; node = node.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(node)
    if (overflowX === 'visible' && overflowY === 'visible') continue
    const r = node.getBoundingClientRect()
    if (overflowX !== 'visible') {
      area.left = Math.max(area.left, r.left)
      area.right = Math.min(area.right, r.right)
    }
    if (overflowY !== 'visible') {
      area.top = Math.max(area.top, r.top)
      area.bottom = Math.min(area.bottom, r.bottom)
    }
  }
  return area
}

/** Moves the tooltip inside the visible area; if there is no room above flip below the button, and vice versa. */
export function fitTooltip(host: HTMLElement, tip: HTMLElement): void {
  tip.style.transform = ''
  const area = visibleArea(host)
  const box = tip.getBoundingClientRect()
  const anchor = host.getBoundingClientRect()
  const x = shiftInside(box.left, box.right, area.left + EDGE, area.right - EDGE)
  let y = 0
  const gap = 8
  if (box.top < area.top + EDGE) y = anchor.bottom + gap - box.top
  else if (box.bottom > area.bottom - EDGE) y = anchor.top - gap - box.bottom
  if (x || y) tip.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`
}

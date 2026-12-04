/** Cần xê dịch bao nhiêu để đoạn [start, end] nằm trọn trong [min, max]; dài hơn khung thì ưu tiên mép đầu. */
export function shiftInside(start: number, end: number, min: number, max: number): number {
  if (start < min) return min - start
  if (end > max) return Math.max(max - end, min - start)
  return 0
}

const EDGE = 6

/** Vùng thật sự nhìn thấy của một phần tử: cửa sổ, giao với mọi khung cha đang cắt nội dung. */
function visibleArea(element: Element) {
  const area = { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight }
  for (let node = element.parentElement; node; node = node.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(node)
    if (overflowX === 'visible' && overflowY === 'visible') continue
    const r = node.getBoundingClientRect()
    if (overflowX !== 'visible') (area.left = Math.max(area.left, r.left)), (area.right = Math.min(area.right, r.right))
    if (overflowY !== 'visible') (area.top = Math.max(area.top, r.top)), (area.bottom = Math.min(area.bottom, r.bottom))
  }
  return area
}

/** Dời tooltip vào trong vùng nhìn thấy; thiếu chỗ phía trên thì lật xuống dưới nút, và ngược lại. */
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

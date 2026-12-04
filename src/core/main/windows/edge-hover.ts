import type { EdgeSide } from '../../shared/edge'

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

/** Con trỏ có đang ở trên tab không. Khi đang núp thì chỉ phần ló ra (phía trong màn hình) tính. */
export function isHovering(cursor: { x: number; y: number }, bounds: Rect, out: boolean, peek: number, side: EdgeSide): boolean {
  const hidden = out ? 0 : bounds.width - peek
  const from = side === 'right' ? bounds.x + hidden : bounds.x
  const to = side === 'right' ? bounds.x + bounds.width : bounds.x + bounds.width - hidden
  return cursor.x >= from && cursor.x <= to && cursor.y >= bounds.y && cursor.y <= bounds.y + bounds.height
}

/** Đặt tab sát mép trái hoặc phải của vùng màn hình, giữ độ cao nhưng không tràn ra ngoài. */
export function dock(area: Rect, side: EdgeSide, y: number, size: { width: number; height: number }): Rect {
  return {
    ...size,
    x: side === 'left' ? area.x : area.x + area.width - size.width,
    y: Math.round(Math.max(area.y, Math.min(y, area.y + area.height - size.height)))
  }
}

/** Thả tab ra thì nó về mép gần hơn. */
export const nearestSide = (area: Rect, bounds: Rect): EdgeSide =>
  bounds.x + bounds.width / 2 < area.x + area.width / 2 ? 'left' : 'right'

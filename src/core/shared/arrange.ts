/** Xếp tool để hiển thị: tool đánh sao trước, trong mỗi nhóm theo thứ tự đã chọn. */
export function arrange<T>(items: T[], id: (item: T) => string, order: string[], starred: string[]): T[] {
  const rank = (item: T) => {
    const index = order.indexOf(id(item))
    return index < 0 ? order.length : index
  }
  const star = (item: T) => (starred.includes(id(item)) ? 0 : 1)
  return [...items].sort((a, b) => star(a) - star(b) || rank(a) - rank(b))
}

/** Đưa một tool tới chỗ của tool khác. Có sao và không sao là hai nhóm riêng, không đổi chỗ chéo. */
export function moveWithinGroup(ids: string[], from: string, to: string, starred: string[]): string[] {
  const target = ids.indexOf(to)
  if (target < 0 || !ids.includes(from) || starred.includes(from) !== starred.includes(to)) return ids
  const next = ids.filter((id) => id !== from)
  next.splice(target, 0, from)
  return next
}

/** Which song comes next. Pure: `random` is passed in. */

/** The order songs are played in. Shuffled, the one starting stays first and every other song still comes exactly once. */
export function playOrder(ids: string[], first: string, shuffle: boolean, random: () => number = Math.random): string[] {
  if (!shuffle) return [...ids]
  const rest = ids.filter((id) => id !== first)
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[rest[i], rest[j]] = [rest[j]!, rest[i]!]
  }
  return ids.includes(first) ? [first, ...rest] : rest
}

/** The song one step away; null past either end unless the list wraps around. */
export function neighbour(order: string[], current: string, step: 1 | -1, wrap: boolean): string | null {
  if (!order.length) return null
  const at = order.indexOf(current)
  if (at < 0) return order[0]!
  const next = at + step
  if (next >= 0 && next < order.length) return order[next]!
  return wrap ? order[(next + order.length) % order.length]! : null
}

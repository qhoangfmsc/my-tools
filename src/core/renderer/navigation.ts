/**
 * What the back button returns to: the screens visited, and the tabs chosen on them, newest last. Pure, so the rules of
 * going back are testable; the store applies the result.
 */
export type Screen = { name: 'home' } | { name: 'settings' } | { name: 'tool'; id: string }

export interface TabStep {
  /** The tab to return to. */
  id: string
  select: (id: string) => void
}

/** Without `tab`: return to `screen`. With it: while on `screen`, return to that tab. */
export interface Step {
  screen: Screen
  tab?: TabStep
}

const KEPT = 50

const same = (a: Screen, b: Screen) => a.name === b.name && (a.name !== 'tool' || (b.name === 'tool' && a.id === b.id))

export const record = (trail: Step[], step: Step): Step[] => [...trail, step].slice(-KEPT)

/** Screen steps only matter when they lead somewhere else. */
export const visit = (trail: Step[], from: Screen, to: Screen): Step[] => (same(from, to) ? trail : record(trail, { screen: from }))

/**
 * One press of back from `here`, showing tab `current`. Steps that would change nothing are passed over, and so are the
 * tabs of a locked screen, which cannot be seen. With nothing left, anywhere but home goes home.
 */
export function stepBack(trail: Step[], here: Screen, current: string, locked: boolean): { trail: Step[]; screen?: Screen; tab?: TabStep } {
  const rest = [...trail]
  for (let step = rest.pop(); step; step = rest.pop()) {
    if (step.tab) {
      if (!locked && same(step.screen, here) && step.tab.id !== current) return { trail: rest, tab: step.tab }
    } else if (!same(step.screen, here)) return { trail: rest, screen: step.screen }
  }
  return { trail: rest, screen: here.name === 'home' ? undefined : { name: 'home' } }
}

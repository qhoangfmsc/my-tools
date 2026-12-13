import { describe, expect, it } from 'vitest'
import { record, stepBack, visit, type Screen, type Step } from '../src/core/renderer/navigation'

const home: Screen = { name: 'home' }
const settings: Screen = { name: 'settings' }
const tool = (id: string): Screen => ({ name: 'tool', id })
const select = () => {}

describe('back button', () => {
  it('returns through the screens visited, and ends at home', () => {
    let trail = visit(visit([], home, tool('a')), tool('a'), settings)
    expect(visit(trail, settings, settings)).toBe(trail)
    const first = stepBack(trail, settings, '', false)
    expect(first.screen).toEqual(tool('a'))
    trail = first.trail
    expect(stepBack(trail, tool('a'), '', false).screen).toEqual(home)
    expect(stepBack([], tool('a'), '', false).screen).toEqual(home)
    expect(stepBack([], home, '', false).screen).toBeUndefined()
  })

  it('returns to the tab chosen before, passing over one already on screen', () => {
    let trail: Step[] = visit([], home, tool('a'))
    trail = record(trail, { screen: tool('a'), tab: { id: 'one', select } })
    trail = record(trail, { screen: tool('a'), tab: { id: 'two', select } })
    expect(stepBack(trail, tool('a'), 'three', false).tab?.id).toBe('two')
    // The tool already went to "two" by itself: the next one that changes something is "one".
    expect(stepBack(trail, tool('a'), 'two', false).tab?.id).toBe('one')
  })

  it('leaves a locked screen instead of switching the tabs behind the lock', () => {
    const trail = record(visit([], settings, tool('a')), { screen: tool('a'), tab: { id: 'one', select } })
    expect(stepBack(trail, tool('a'), 'two', true)).toEqual({ trail: [], screen: settings })
  })
})

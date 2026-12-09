/**
 * Data for the macOS widget. The widget does not know the rules: here every moment in the next 24 hours is precomputed
 * (plant reaches a new stage, can be watered again, change of time of day, change of weather), each moment being a set of pictures to stack.
 */
import { speciesById } from './catalog'
import { growMs, isRipe, nextSeedAt, stageOf, waterCut, waterIn, type Garden } from './game'
import { periodOf, type Forecast, type Sky } from './weather'

interface WidgetEntry {
  /** From when (ms) this moment shows. */
  at: number
  /** Background: `<time-of-day>-<sky>`. */
  sky: string
  night: boolean
  /** Names of the pictures stacked from bottom up, exported ahead by widget-mac/art.tsx. */
  layers: string[]
  /** `new`: never entered the garden, invites opening the app. */
  state: 'growing' | 'ripe' | 'empty' | 'new'
  /** Must wait until this time to water; null means can water now. */
  waterAt: number | null
}

export interface WidgetSnapshot {
  /** With the app quit the button can do nothing: the widget switches to inviting opening the app. */
  running: boolean
  fertilizer: number
  /** Name of the seed to be sown next; null means an empty bag (sowing gets a common seed). */
  next: string | null
  entries: WidgetEntry[]
}

const HOUR = 3_600_000
/** Growth ratio at which each stage begins, matching `stageOf`. */
const STAGES = [0.1, 0.34, 0.67, 1]

const effects = (name: string, side: 'back' | 'front') => `fx-${name}-${side}`

function entryAt(state: Garden, forecast: Forecast | null, at: number): WidgetEntry {
  const date = new Date(at)
  const period = periodOf(date.getHours())
  // Hourly forecast; if absent use the current sky.
  const hour = forecast?.hours.findLast((h) => new Date(h.time).getTime() <= at)
  const sky: Sky = hour?.sky ?? forecast?.now.sky ?? 'clear'
  const { plant } = state
  const species = plant && speciesById.get(plant.species)
  const stage = plant ? stageOf(plant, at) : 0
  const pot = state.decor.pot
  const rare = species && species.rarity !== 'common' && species.rarity !== 'uncommon' ? `plant-${species.rarity}-${stage}` : null
  const wait = plant ? waterIn(plant, at, waterCut(state)) : 0
  return {
    at,
    sky: `${period}-${sky}`,
    night: period === 'night',
    // A picture name that is not exported (a pot with no effect) is skipped by the widget itself.
    layers: [
      effects(pot, 'back'), ...(rare ? [effects(rare, 'back')] : []), 'soil',
      ...(species ? [`${species.id}-${stage}`] : []), pot,
      effects(pot, 'front'), ...(rare ? [effects(rare, 'front')] : [])
    ],
    state: !state.started ? 'new' : !plant ? 'empty' : isRipe(plant, at) ? 'ripe' : 'growing',
    waterAt: wait ? at + wait : null
  }
}

export function widgetSnapshot(state: Garden, forecast: Forecast | null, now: number, running: boolean): WidgetSnapshot {
  const { plant } = state
  const moments = [now]
  for (let at = new Date(now).setMinutes(0, 0, 0) + HOUR; at <= now + 24 * HOUR; at += HOUR) moments.push(at)
  if (plant) {
    const start = plant.planted - plant.bonus
    moments.push(...STAGES.map((ratio) => Math.ceil(start + ratio * growMs(plant.species)) + 1))
    const wait = waterIn(plant, now, waterCut(state))
    if (wait) moments.push(now + wait)
  }
  const entries: WidgetEntry[] = []
  let last = ''
  for (const at of moments.filter((at) => at >= now).sort((a, b) => a - b)) {
    const entry = entryAt(state, forecast, at)
    const same = JSON.stringify({ ...entry, at: 0 })
    if (same !== last) entries.push(entry)
    last = same
  }
  const next = speciesById.get(state.bag[nextSeedAt(state)] ?? '')?.name ?? null
  return { running, fertilizer: state.fertilizer, next, entries }
}

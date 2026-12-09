/**
 * Helper watering via the share link: cooldown and log. Pure functions, the current time passed in from outside.
 * Each device has its own cooldown, equal to the owner's cooldown (same plant, same skills),
 * counted over every sign identifying the machine, so neither rejoining the room nor clearing browser data resets it.
 */
import type { LanShareChoices } from '../../../core/shared/lan'
import type { DecorKind } from './catalog'
import { waterCooldown, type Plant } from './game'

/** The latest helper watering of a device sign. */
interface HelpEntry {
  at: number
  /** The plant already watered (at sowing): with a new plant everyone may water again from the start. */
  planted: number
}

/** One log line: who watered on the owner's behalf, when, and how much it helped the plant grow. */
export interface HelpLog {
  at: number
  name: string
  address: string
  species: string
  gain: number
}

export interface ShareState {
  /** The key is a device sign (`deviceKeys`). */
  helps: Record<string, HelpEntry>
  log: HelpLog[]
}

export const EMPTY_SHARE: ShareState = { helps: {}, log: [] }
export const LOG_LIMIT = 100
/** Signs that are too old (the owner changed plants long ago) are dropped to stay compact. */
const KEEP_MS = 7 * 24 * 3_600_000

/** How long (ms) the device with signs `keys` must wait to help water again; 0 means it can. */
export function helpWait(state: ShareState, keys: string[], plant: Plant, cut: number, now: number): number {
  const cooldown = waterCooldown(plant, cut)
  const waits = keys.map((key) => {
    const entry = state.helps[key]
    if (!entry || entry.planted !== plant.planted) return 0
    // Upper bound: setting the machine clock back never makes you wait more than one interval.
    return Math.min(cooldown, Math.max(0, entry.at + cooldown - now))
  })
  return Math.max(0, ...waits)
}

/** Records one helper watering: resets the cooldown for every sign of the device and adds a log line. */
export function recordHelp(state: ShareState, keys: string[], who: { name: string; address: string }, plant: Plant, gain: number, now: number): ShareState {
  const helps: Record<string, HelpEntry> = {}
  for (const [key, entry] of Object.entries(state.helps)) if (now - entry.at < KEEP_MS) helps[key] = entry
  for (const key of keys) helps[key] = { at: now, planted: plant.planted }
  return { helps, log: [{ at: now, name: who.name, address: who.address, species: plant.species, gain }, ...state.log].slice(0, LOG_LIMIT) }
}

/** "42 seconds", "7 minutes", "1 hour 5 minutes": a message for a guest who has to wait. */
export function waitText(ms: number): string {
  const seconds = Math.max(1, Math.ceil(ms / 1000))
  if (seconds < 60) return `${seconds} giây`
  const minutes = Math.ceil(seconds / 60)
  return minutes < 60 ? `${minutes} phút` : minutes % 60 ? `${Math.floor(minutes / 60)} giờ ${minutes % 60} phút` : `${minutes / 60} giờ`
}

/** Data shown to a guest viewing the garden (computed separately for that device). */
export interface GardenShareView {
  plant: { species: string; stage: 0 | 1 | 2 | 3 | 4; progress: number; remainingMs: number; ripe: boolean } | null
  /** The pot in use, so the guest sees the owner's exact pot picture. */
  pot: string
  /** Room decor items, so the guest sees the owner's exact room. */
  decor: Record<DecorKind, string>
  /** How long this device must still wait to help water (ms); 0 means it can. */
  waitMs: number
  /** The full watering interval (ms), to draw the countdown ring. */
  cooldownMs: number
  /** Recent helper waterings, newest first. */
  recent: { at: number; name: string; gain: number }[]
}

/** A guest can only do one thing: water. */
export type GardenShareAction = { type: 'water' }

/** Info for the owner's "Share garden" window. */
export interface GardenShareInfo extends LanShareChoices {
  log: HelpLog[]
}

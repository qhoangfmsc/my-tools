import type { AvatarSettings, CharacterId } from './types'

/** Items each character keeps separately: voice levels, reactions and frame. Microphone and "always on top" are shared. */
const PROFILE_KEYS = ['sensitivity', 'auto', 'rules', 'linger', 'idleAfter', 'idleFace', 'background', 'scale'] as const
type Profile = Pick<AvatarSettings, (typeof PROFILE_KEYS)[number]>

/**
 * Saved form: the separate items at the outermost level are settings from before the split, serving as the starting point
 * for characters never adjusted; adjusted characters have their own entry in profiles.
 */
export type StoredSettings = AvatarSettings & { profiles: Partial<Record<CharacterId, Profile>> }

/** The settings currently in effect for the chosen character. */
export function effective({ profiles, ...settings }: StoredSettings): AvatarSettings {
  return { ...settings, ...profiles[settings.character] }
}

/** Changes settings: a separate item is written to the chosen character, a shared item is written at the outer level. Returns the part to save. */
export function toStored(stored: StoredSettings, patch: Record<string, unknown>): Record<string, unknown> {
  const isOwn = (key: string) => (PROFILE_KEYS as readonly string[]).includes(key)
  const own = Object.entries(patch).filter(([key]) => isOwn(key))
  const shared = Object.fromEntries(Object.entries(patch).filter(([key]) => !isOwn(key)))
  if (!own.length) return shared
  const character = (patch.character as CharacterId | undefined) ?? stored.character
  const now = effective({ ...stored, character })
  const profile = { ...Object.fromEntries(PROFILE_KEYS.map((key) => [key, now[key]])), ...Object.fromEntries(own) }
  return { ...shared, profiles: { ...stored.profiles, [character]: profile } }
}

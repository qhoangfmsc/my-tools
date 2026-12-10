import { z } from 'zod'
import { DEFAULT_CORE_SETTINGS, EFFECTS, type CoreSettings } from '../shared/types'
import { SettingsStore } from './database/settings-store'

export const accelerator = z.string().min(1).max(60)

const toolIds = z.array(z.string().max(60)).max(100)

const schema = z.object({
  windowMode: z.enum(['window', 'overlay']),
  shortcutToggle: accelerator,
  starredTools: toolIds,
  effect: z.enum(EFFECTS),
  deviceNotices: z.boolean(),
  sidePanel: z.string().regex(/^[a-z-]{1,40}$/).nullable(),
  folders: z.array(z.object({ id: z.string().min(1).max(40), name: z.string().trim().min(1).max(40) })).max(20),
  appPlaces: z.record(z.string().max(60), z.object({ folder: z.string().max(40), cell: z.number().int().min(0).max(299) }))
})

export const createCoreSettings = () => new SettingsStore<CoreSettings>('core', schema, DEFAULT_CORE_SETTINGS)

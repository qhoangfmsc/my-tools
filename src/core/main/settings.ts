import { z } from 'zod'
import { DEFAULT_CORE_SETTINGS, type CoreSettings } from '../shared/types'
import { SettingsStore } from './database/settings-store'

export const accelerator = z.string().min(1).max(60)

const toolIds = z.array(z.string().max(60)).max(100)

const schema = z.object({
  windowMode: z.enum(['window', 'overlay']),
  shortcutToggle: accelerator,
  toolOrder: toolIds,
  starredTools: toolIds
})

export const createCoreSettings = () => new SettingsStore<CoreSettings>('core', schema, DEFAULT_CORE_SETTINGS)

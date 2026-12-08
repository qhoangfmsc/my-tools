import { z } from 'zod'
import { SettingsStore } from '../../../core/main/database/settings-store'
import { garden } from '../info'
import { DEFAULT_OPTIONS, FPS_CHOICES, type Options } from '../shared/options'

export const optionsSchema = z.object({
  notify: z.boolean(),
  fps: z.literal(FPS_CHOICES),
  music: z.boolean(),
  track: z.string().max(200),
  volume: z.number().min(0).max(1)
})

export const createOptions = () => new SettingsStore<Options>(`${garden.id}-options`, optionsSchema, DEFAULT_OPTIONS)

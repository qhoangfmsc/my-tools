import { z } from 'zod'
import { SettingsStore } from '../../../core/main/database/settings-store'
import { accelerator } from '../../../core/main/settings'
import { voiceAssistant } from '../info'
import { AUTO_REPLY_DELAY } from '../shared/auto-reply'
import { DEFAULT_SETTINGS, type Settings } from '../shared/types'

export const settingsSchema = z.object({
  whisperModel: z.string().regex(/^ggml-[\w.-]+\.bin$/),
  language: z.string().regex(/^[a-z]{2}$/),
  outputLanguage: z.string().regex(/^[a-z]{2}$/),
  autoReply: z.boolean(),
  autoReplyDelay: z.number().min(AUTO_REPLY_DELAY.min).max(AUTO_REPLY_DELAY.max),
  useMicrophone: z.boolean(),
  useSystemAudio: z.boolean(),
  microphoneId: z.string().max(300),
  shortcutRecord: accelerator,
  shortcutSend: accelerator
}) satisfies z.ZodType<Settings>

export const createVoiceSettings = () => new SettingsStore<Settings>(voiceAssistant.id, settingsSchema, DEFAULT_SETTINGS)

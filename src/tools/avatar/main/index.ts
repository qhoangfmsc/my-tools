import { BrowserWindow } from 'electron'
import { join } from 'node:path'
import { z } from 'zod'
import { SettingsStore } from '../../../core/main/database/settings-store'
import type { MainTool, ToolContext, ToolInstance } from '../../../core/main/tools/types'
import { avatar } from '../info'
import { effective, toStored, type StoredSettings } from '../shared/profile'
import {
  AUTO_KEY, BACKGROUNDS, CHARACTERS, DEFAULT_SETTINGS, EFFECTS, EXPRESSIONS, faceKey, MAX_RULES,
  type AvatarState, type Background, type CharacterId, type Effect, type Expression
} from '../shared/types'

const expressionSchema = z.enum(EXPRESSIONS.map((e) => e.id) as [Expression, ...Expression[]])
const rule = z.object({
  id: z.string().min(1).max(40),
  at: z.number().min(0).max(100),
  face: expressionSchema,
  effect: z.enum(EFFECTS.map((e) => e.id) as [Effect, ...Effect[]])
}).strict()
const characterSchema = z.enum(CHARACTERS.map((c) => c.id) as [CharacterId, ...CharacterId[]])
const profileSchema = z.object({
  sensitivity: z.number().min(0).max(100),
  background: z.enum(BACKGROUNDS.map((b) => b.id) as [Background, ...Background[]]),
  scale: z.number().min(60).max(140),
  auto: z.boolean(),
  rules: z.array(rule).max(MAX_RULES),
  linger: z.number().min(200).max(6000),
  idleAfter: z.number().int().min(0).max(300),
  idleFace: expressionSchema
})
const settingsSchema = profileSchema.extend({
  character: characterSchema,
  deviceId: z.string().max(200),
  onTop: z.boolean(),
  profiles: z.partialRecord(characterSchema, profileSchema)
})

async function activate(tool: ToolContext): Promise<ToolInstance> {
  const settings = new SettingsStore<StoredSettings>(avatar.id, settingsSchema, { ...DEFAULT_SETTINGS, profiles: {} })
  await settings.load()
  const current = () => effective(settings.current)
  const change = (patch: Record<string, unknown>) => settings.update(toStored(settings.current, patch))
  let expression: Expression = 'normal'
  let stage: BrowserWindow | null = null
  let demo: number | null = null

  const state = (): AvatarState => ({ settings: current(), expression, open: !!stage, demo })
  const broadcast = () => {
    tool.emit(state())
    if (stage && !stage.isDestroyed()) stage.webContents.send('avatar:stage', state())
  }
  const express = (next: Expression) => {
    expression = next
    broadcast()
  }

  const closed = () => {
    stage = null
    tool.setShortcuts([])
    tool.setActivity('idle')
    broadcast()
  }

  const openStage = () => {
    if (stage) return stage.show()
    tool.assertNotUpdating()
    // A 16:9 frame matching the webcam ratio, no border, no rounded corners: OBS capturing it fills the frame.
    const window = new BrowserWindow({
      width: 960, height: 540, minWidth: 480, minHeight: 270,
      title: 'Avatar', frame: false, roundedCorners: false, hasShadow: false, fullscreenable: false,
      alwaysOnTop: settings.current.onTop,
      // The window is always transparent, the background colour is painted by the page: switching to "No background" does not need reopening the window.
      transparent: true, backgroundColor: '#00000000',
      webPreferences: {
        preload: join(import.meta.dirname, '../preload/avatar.cjs'),
        contextIsolation: true, nodeIntegration: false, sandbox: true,
        // Covered by another window it must still move, because viewers are watching through OBS.
        backgroundThrottling: false
      }
    })
    stage = window
    window.setAspectRatio(16 / 9)
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    window.webContents.on('will-navigate', (e) => e.preventDefault())
    window.webContents.on('did-finish-load', broadcast)
    window.on('closed', closed)
    const devUrl = process.env.ELECTRON_RENDERER_URL
    void (devUrl ? window.loadURL(`${devUrl}/avatar.html`) : window.loadFile(join(import.meta.dirname, '../renderer/avatar.html')))
    // Shortcuts are kept only when the character is off screen.
    tool.setShortcuts([
      ...EXPRESSIONS.map((e) => ({ action: e.id, accelerator: faceKey(e.id), run: () => express(e.id) })),
      { action: 'auto', accelerator: AUTO_KEY, run: () => void change({ auto: !current().auto }).then(broadcast) }
    ])
    // Do not let the app auto-update (restart) while it is being used as a webcam.
    tool.setActivity('processing')
    broadcast()
  }

  const { handle } = tool.ipc
  handle('get', [], () => state())
  handle('update', [z.record(z.string(), z.unknown())], async (patch) => {
    const next = await change(patch)
    stage?.setAlwaysOnTop(next.onTop)
    broadcast()
  })
  handle('express', [expressionSchema], (next) => express(next))
  handle('demo', [z.number().int().min(0).max(40).nullable()], (step) => {
    demo = step
    broadcast()
  })
  handle('setOpen', [z.boolean()], (open) => (open ? openStage() : stage?.close()))

  return {
    dispose() {
      stage?.removeAllListeners('closed')
      stage?.destroy()
      stage = null
    }
  }
}

export const avatarMain: MainTool = { info: avatar, activate }

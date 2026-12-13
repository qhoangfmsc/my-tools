/** The music the user uploaded to the dream diary; its sound effects stay in the diary. */
import { z } from 'zod'
import { SettingsStore } from '../../../core/main/database/settings-store'
import type { SoundProvider } from '../../../core/main/tools/types'
import { dream } from '../info'
import { musicFiles } from '../shared/sound'
import type { SoundFile } from '../shared/types'
import { dreams, sounds } from './repository'

// Only read here: the diary's own settings store is the one that writes.
const file = z.object({ id: z.string(), name: z.string(), kind: z.enum(['music', 'effect']).optional() })
const saved = new SettingsStore<{ files: SoundFile[] }>(dream.id, z.object({ files: z.array(file) }), { files: [] })

async function music() {
  const panels = (await dreams.list()).flatMap((d) => d.parts.flatMap((part) => part.pages.flatMap((page) => page.panels)))
  return musicFiles((await saved.load()).files, panels)
}

export const dreamSounds: SoundProvider = {
  list: async () => (await music()).map((f) => ({ id: f.id, title: f.name.replace(/\.[a-z0-9]+$/i, ''), detail: 'Nhạc nền đã thêm' })),
  async read(id) {
    if (!(await music()).some((f) => f.id === id)) throw new Error('File nhạc này không còn, hãy chọn bài khác')
    return sounds.read(id)
  }
}

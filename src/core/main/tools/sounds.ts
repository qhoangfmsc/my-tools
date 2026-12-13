import { gather } from './gather'
import type { MainTool, SoundLibrary } from './types'

/** Gathers the imported music every mini app declares (`MainTool.sounds`). A locked mini app shows and gives nothing. */
export function createSoundLibrary(tools: MainTool[], isLocked: (id: string) => boolean): SoundLibrary {
  return {
    async shelf() {
      const { found, hidden } = await gather(tools, isLocked, ({ sounds }) => sounds && (() => sounds.list()), 'sounds')
      return { sounds: found.flatMap(({ id, name, value }) => value.map((sound) => ({ ...sound, key: `${id}/${sound.id}`, from: name }))), hidden }
    },
    async read(key) {
      const slash = key.indexOf('/')
      const tool = tools.find((t) => t.info.id === key.slice(0, slash))
      if (!tool?.sounds) throw new Error('Bài này không còn nữa, hãy chọn bài khác')
      if (isLocked(tool.info.id)) throw new Error(`${tool.info.name} đang khoá, hãy mở khoá app đó rồi phát lại`)
      return tool.sounds.read(key.slice(slash + 1))
    }
  }
}

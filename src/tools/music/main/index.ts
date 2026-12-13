import { dialog } from 'electron'
import { basename } from 'node:path'
import { z } from 'zod'
import { SettingsStore } from '../../../core/main/database/settings-store'
import type { MainTool, ToolContext, ToolInstance } from '../../../core/main/tools/types'
import { music } from '../info'
import { AUDIO_TYPES, DEFAULT_PREFS, LIMITS, type Prefs, type Track } from '../shared/types'
import { assertOwn, importFile, readSong, removeTrack } from './files'
import { addFound, addLink, searchOnline } from './online'
import { playlists, tracks } from './repositories'
import { loadLibrary } from './shelf'

const id = z.string().uuid()
const name = z.string().trim().min(1, 'Hãy nhập tên').max(LIMITS.name)
const prefs = z.object({
  volume: z.number().min(0).max(1),
  repeat: z.enum(['off', 'all', 'one']),
  shuffle: z.boolean(),
  lastId: z.string().max(40)
})
const found = z.object({ id: z.string().regex(/^[\w-]{1,40}$/), title: z.string().max(LIMITS.name), artist: z.string().max(LIMITS.name), duration: z.number().int().min(0) }).strict()
const patch = z.object({ title: name, artist: z.string().trim().max(LIMITS.name), duration: z.number().int().min(0).max(86_400) }).partial().strict()

async function activate(tool: ToolContext): Promise<ToolInstance> {
  const store = new SettingsStore<Prefs>(music.id, prefs, DEFAULT_PREFS)
  await store.load()

  const { handle } = tool.ipc
  handle('tracks:list', [], () => loadLibrary(tool.library))
  handle('tracks:import', [], async () => {
    const picked = await dialog.showOpenDialog(tool.window(), { properties: ['openFile', 'multiSelections'], filters: [{ name: 'Nhạc', extensions: [...AUDIO_TYPES] }] })
    const added: Track[] = []
    const errors: string[] = []
    for (const file of picked.canceled ? [] : picked.filePaths) {
      try {
        added.push(await importFile(file))
      } catch (error) {
        errors.push(`${basename(file)}: ${(error as Error).message}`)
      }
    }
    return { added, errors }
  })
  handle('tracks:addLink', [z.string().max(LIMITS.url), z.string().max(LIMITS.name)], (url, title) => addLink(url, title))
  handle('tracks:addFound', [found], (song) => addFound(song))
  handle('tracks:update', [id, patch], async (trackId, next) => {
    // The player notes a song's length on any song; names only change on one's own.
    if (next.title !== undefined || next.artist !== undefined) await assertOwn(trackId)
    return tracks.update(trackId, next)
  })
  handle('tracks:delete', [id], (trackId) => removeTrack(trackId))
  handle('tracks:data', [id], (trackId) => readSong(trackId, tool.library))

  handle('playlists:list', [], () => playlists.list())
  handle('playlists:create', [name], (title) => playlists.create(title))
  handle('playlists:rename', [id, name], (playlistId, title) => playlists.rename(playlistId, title))
  handle('playlists:delete', [id], (playlistId) => playlists.delete(playlistId))
  handle('playlists:add', [id, id], (playlistId, trackId) => playlists.add(playlistId, trackId))
  handle('playlists:remove', [id, id], (playlistId, trackId) => playlists.remove(playlistId, trackId))

  handle('search', [z.string().trim().min(1, 'Hãy nhập tên bài hoặc ca sĩ').max(LIMITS.query)], (query) => searchOnline(query))

  handle('prefs:get', [], () => store.current)
  handle('prefs:update', [prefs.partial().strict()], (next) => store.update(next))

  return { dispose() {} }
}

export const musicMain: MainTool = { info: music, activate }

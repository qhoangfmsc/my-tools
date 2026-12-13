import { dialog, session } from 'electron'
import { z } from 'zod'
import type { MainTool, ToolContext, ToolInstance } from '../../../core/main/tools/types'
import { compose } from '../info'
import { youtubeId } from '../shared/youtube'
import { AUDIO_TYPES, LIMITS, STATUSES } from '../shared/types'
import { composeSounds } from './sounds'
import type { Suggestion } from '../shared/api'
import wordList from '../shared/words.txt?raw'
import { suggestInput } from './rhymeInput'
import { buildIndex, lookupRhymes } from './dictionary'
import { rhymesOf } from '../shared/rhyme'
import { discardMedia, importMedia, readMedia, readTake, removeSong, removeTake, saveTake } from './files'
import { songs, takes } from './repositories'

const id = z.string().uuid()
const patch = z.object({
  title: z.string().max(LIMITS.title),
  content: z.string().max(LIMITS.content),
  semitones: z.number().int().min(-LIMITS.semitones).max(LIMITS.semitones),
  status: z.enum(STATUSES),
  pinned: z.boolean(),
  marks: z.record(z.string().max(LIMITS.label), z.number().min(0).max(36_000)).refine((m) => Object.keys(m).length <= LIMITS.marks, 'Quá nhiều mốc thời gian')
}).partial().strict()
const label = z.string().trim().min(1).max(LIMITS.label)
const url = z.string().trim().min(1, 'Hãy dán link YouTube').max(LIMITS.url)

/**
 * A page loaded from file:// sends no referrer, so YouTube refuses to embed (error 153). Add any https origin
 * to match the video embed address. Do not use youtube.com itself: YouTube treats that as self-embedding and reports error 152.
 */
const EMBED_REFERER = 'https://our-world.local/'
function allowYoutubeEmbeds() {
  session.defaultSession.webRequest.onBeforeSendHeaders({ urls: ['https://www.youtube-nocookie.com/embed/*', 'https://www.youtube.com/embed/*'] }, (details, done) => {
    done({ requestHeaders: { ...details.requestHeaders, Referer: EMBED_REFERER } })
  })
}

async function activate(tool: ToolContext): Promise<ToolInstance> {
  allowYoutubeEmbeds()
  const { handle } = tool.ipc

  /** Attaches new music to the song then cleans up the old music file (if any). */
  const replaceMedia = async (songId: string, media: Awaited<ReturnType<typeof importMedia>> | { mediaKind: 'youtube' | 'none'; mediaRef: string; mediaName: string }) => {
    const before = await songs.get(songId)
    const song = await songs.setMedia(songId, media)
    await discardMedia(before)
    return song
  }

  handle('songs:list', [], () => songs.list())
  handle('songs:create', [], () => songs.create())
  handle('songs:update', [id, patch], (songId, change) => songs.update(songId, change))
  handle('songs:delete', [id], (songId) => removeSong(songId))
  handle('songs:setYoutube', [id, url], async (songId, link) => {
    const video = youtubeId(link)
    if (!video) throw new Error('Đây không phải link video YouTube')
    return replaceMedia(songId, { mediaKind: 'youtube', mediaRef: video, mediaName: '' })
  })
  handle('songs:pickFile', [id], async (songId) => {
    const picked = await dialog.showOpenDialog(tool.window(), { properties: ['openFile'], filters: [{ name: 'Âm thanh', extensions: [...AUDIO_TYPES] }] })
    const source = picked.filePaths[0]
    if (picked.canceled || !source) return null
    const media = await importMedia(source)
    try {
      return await replaceMedia(songId, media)
    } catch (error) {
      await discardMedia(media)
      throw error
    }
  })
  handle('songs:clearMedia', [id], (songId) => replaceMedia(songId, { mediaKind: 'none', mediaRef: '', mediaName: '' }))
  handle('songs:readMedia', [id], (songId) => readMedia(songId))

  handle('takes:list', [], () => takes.list())
  handle('takes:add', [id, label, z.number().min(0).max(LIMITS.takeSeconds + 5), z.instanceof(Uint8Array)], (songId, name, seconds, wav) => saveTake(songId, name, seconds, wav))
  handle('takes:rename', [id, label], (takeId, name) => takes.rename(takeId, name))
  handle('takes:setBest', [id, z.boolean()], (takeId, best) => takes.setBest(takeId, best))
  handle('takes:delete', [id], (takeId) => removeTake(takeId))
  handle('takes:read', [id], (takeId) => readTake(takeId))

  // Rhyme suggestions for the highlighted text: looks up the dictionary built into the machine, instantly, without AI.
  const index = buildIndex(wordList)
  handle('rhymes:find', [suggestInput], (selection): Suggestion => {
    const rhymes = rhymesOf(selection)
    if (!rhymes) throw new Error(`Chưa nhận ra vần của “${selection}”: hãy tô đen chữ tiếng Việt`)
    return { van: rhymes.map((r) => r.van), words: lookupRhymes(index, selection) }
  })

  handle('mic:recording', [z.boolean()], (on) => {
    if (on) tool.assertNotUpdating()
    tool.setActivity(on ? 'recording' : 'idle')
  })

  return {
    dispose() {
      session.defaultSession.webRequest.onBeforeSendHeaders(null)
    }
  }
}

export const composeMain: MainTool = { info: compose, activate, sounds: composeSounds }

import { z } from 'zod'
import { claudeUsage } from '../../../core/main/ai/claude-usage'
import { SettingsStore } from '../../../core/main/database/settings-store'
import type { BackgroundContext, MainTool, ToolContext, ToolInstance } from '../../../core/main/tools/types'
import { dream as info } from '../info'
import { library, lookSchema, mergeCast, parseRedraw, parseStory, promptFor, promptForRedraw, replacePanels, snapshot, textSchema, type FrameRef } from '../shared/story'
import { DEFAULT_SETTINGS, DREAM_MODES, LIMITS, MODELS, type Part, type Settings } from '../shared/types'
import { INVENT_SYSTEM, parseInvent, parseSplit, promptForInvent, promptForSplit, SPLIT_SYSTEM } from '../shared/plot'
import { DREAM_SHARE_KIND } from '../shared/share'
import { upgradeSettings } from '../shared/upgrade'
import { createArtist } from './draw'
import { dreamShare } from './share'
import { dreams, images, newPart, partOf, sounds } from './repository'
import { dreamSounds } from './sounds'

const id = z.string().uuid()
// A self-created character has no fantasy accessories part.
const ownLook = lookSchema.transform((look) => ({ ...look, extra: 'none' as const }))
const role = z.object({ id: z.string().regex(/^role-[\w-]{1,40}$/), name: z.string().trim().min(1).max(LIMITS.name), look: ownLook, art: z.string().max(LIMITS.art).optional(), about: z.string().max(LIMITS.about).optional() })
const settingsSchema = z.object({ me: ownLook, others: z.array(role).max(LIMITS.characters), model: z.enum(MODELS), sound: z.boolean(), files: z.array(z.object({ id, name: z.string().max(120), kind: z.enum(['music', 'effect']).optional() })).max(LIMITS.files) })
const audioRef = z.string().regex(/^(file:[0-9a-f-]{36}|[a-z-]{2,20})$/)
const panelAudio = z.object({ music: audioRef.optional(), sounds: z.array(audioRef).max(LIMITS.panelSounds).optional(), hold: z.number().min(LIMITS.holdMin).max(LIMITS.holdMax).optional() }).strict()
const index = z.number().int().min(0).max(200)
const frameRef = z.object({ page: index, index })
const roleId = z.string().regex(/^(me|role-[\w-]{1,40})$/)
const musicMarker = z.object({ partId: id, page: index, index, music: audioRef })
const paperMarker = z.object({ partId: id, page: index, index, paper: z.string().regex(/^#[0-9a-f]{6}$/) })
/** A copy read from the machine keeps the old accessories, so it can be re-captured for stories already drawn. */
const storedSchema = settingsSchema.extend({ me: lookSchema })

/** A story drawn before has no saved appearance: capture once from the character currently present. */
async function freezeOldStories(settings: Settings) {
  const loose = (part: Part) => part.pages.length > 0 && !part.looks
  for (const dream of await dreams.list()) {
    if (!dream.parts.some(loose)) continue
    await dreams.change(dream.id, (d) => d.parts.filter(loose).forEach((p) => void (p.looks = snapshot(p.pages, library(settings), d.cast))))
  }
}

async function activate(tool: ToolContext): Promise<ToolInstance> {
  const saved = new SettingsStore<Settings>(info.id, storedSchema, DEFAULT_SETTINGS, upgradeSettings)
  await saved.load()
  await freezeOldStories(saved.current)
  const store = new SettingsStore<Settings>(info.id, settingsSchema, DEFAULT_SETTINGS, upgradeSettings)
  await store.load()
  const artist = createArtist()
  const { handle } = tool.ipc

  handle('dreams:list', [], () => dreams.list())
  handle('dreams:create', [], () => dreams.create())
  handle('dreams:rename', [id, z.string().trim().max(LIMITS.title)], (dreamId, title) => dreams.change(dreamId, (d) => void (d.title = title || d.title)))
  handle('dreams:note', [id, z.string().max(LIMITS.description)], (dreamId, note) => dreams.change(dreamId, (d) => void (d.note = note || undefined)))
  handle('dreams:plot', [id, z.string().max(LIMITS.plot)], (dreamId, plot) => dreams.change(dreamId, (d) => void (d.plot = plot || undefined)))
  handle('dreams:mode', [id, z.enum(DREAM_MODES)], (dreamId, mode) => dreams.change(dreamId, (d) => void (d.mode = mode === 'parts' ? undefined : mode)))
  // Claude reads the whole plot and writes it out as parts; the new parts replace the old ones (and their drawings).
  handle('dreams:split', [id], async (dreamId) => {
    tool.assertNotUpdating()
    const before = await dreams.get(dreamId)
    if (!before.plot?.trim()) throw new Error('Hãy viết cốt truyện trước đã')
    tool.setActivity('processing')
    try {
      const mine = library(store.current)
      const { title, parts } = await artist.write(SPLIT_SYSTEM, promptForSplit(before, mine), (text) => parseSplit(text, mine), store.current.model)
      const gone: string[] = []
      const next = await dreams.change(dreamId, (d) => {
        gone.push(...d.parts.flatMap((p) => p.images.map((i) => i.id)))
        d.parts = parts.map(({ text, who }) => ({ ...newPart(), text, who }))
        d.mode = undefined
        if (title && /^Giấc mơ \d/.test(d.title)) d.title = title
      })
      await Promise.all(gone.map(images.discard))
      return next
    } finally {
      tool.setActivity('idle')
    }
  })
  // Claude writes a whole plot, using what is already in the plot box as the idea; the result replaces the plot.
  handle('dreams:invent', [id], async (dreamId) => {
    tool.assertNotUpdating()
    const before = await dreams.get(dreamId)
    tool.setActivity('processing')
    try {
      const { title, plot } = await artist.write(INVENT_SYSTEM, promptForInvent(before, library(store.current)), parseInvent, store.current.model)
      return await dreams.change(dreamId, (d) => {
        d.plot = plot
        if (title && /^Giấc mơ \d/.test(d.title)) d.title = title
      })
    } finally {
      tool.setActivity('idle')
    }
  })
  handle('dreams:pin', [id, z.boolean()], (dreamId, pinned) => dreams.change(dreamId, (d) => void (d.pinned = pinned)))
  // Cover image: a new image replaces the old; empty data goes back to the default cover.
  handle('dreams:cover', [id, z.string().max(LIMITS.imageChars).nullable()], async (dreamId, data) => {
    const saved = data ? await images.save(data) : undefined
    let old: string | undefined
    const updated = await dreams.change(dreamId, (d) => {
      old = d.cover
      d.cover = saved
    })
    if (old) await images.discard(old)
    return updated
  })
  handle('dreams:delete', [id], async (dreamId) => {
    await dreams.delete(dreamId)
    // The shared link of this story no longer points anywhere.
    for (const share of tool.lan.shares(DREAM_SHARE_KIND).filter((s) => s.key === dreamId)) await tool.lan.unshare(share.id)
  })

  handle('parts:add', [id], (dreamId) => dreams.change(dreamId, (d) => {
    if (d.parts.length >= LIMITS.parts) throw new Error('Giấc mơ này đã quá nhiều phần')
    d.parts.push(newPart())
  }))
  handle('parts:setText', [id, id, z.string().max(LIMITS.text)], (dreamId, partId, text) => dreams.change(dreamId, (d) => {
    const part = partOf(d, partId)
    if (part.text === text) return
    part.text = text
    part.stale = part.pages.length > 0
  }))
  handle('parts:setWho', [id, id, z.array(roleId).max(LIMITS.characters + 1)], (dreamId, partId, who) => dreams.change(dreamId, (d) => {
    const part = partOf(d, partId)
    part.who = who
    part.stale = part.pages.length > 0
  }))
  handle('parts:remove', [id, id], async (dreamId, partId) => {
    const gone: string[] = []
    const next = await dreams.change(dreamId, (d) => {
      gone.push(...partOf(d, partId).images.map((i) => i.id))
      d.parts = d.parts.filter((p) => p.id !== partId)
    })
    await Promise.all(gone.map(images.discard))
    return next
  })
  handle('parts:draw', [id, id, z.string().trim().max(LIMITS.fix), z.array(frameRef).max(LIMITS.redraw)], async (dreamId, partId, fix, picked) => {
    tool.assertNotUpdating()
    const before = await dreams.get(dreamId)
    const part = partOf(before, partId)
    if (!part.text.trim()) throw new Error('Hãy kể đoạn này trước đã')
    // If frames are chosen, redraw exactly those frames, in story order.
    const targets: FrameRef[] = part.pages.flatMap((page, p) => page.panels.flatMap((_, i) => (picked.some((t) => t.page === p && t.index === i) ? [{ page: p, index: i }] : [])))
    if (picked.length && !targets.length) throw new Error('Khung đã chọn không còn nữa')
    tool.setActivity('processing')
    try {
      const mine = library(store.current)
      const own = new Set(mine.map((r) => r.id))
      const progress = (panels: number) => tool.emit({ partId, panels })
      if (targets.length) {
        const { result, cost } = await artist.draw(part, promptForRedraw(before, part, fix, mine, targets), (text) => parseRedraw(text, targets.length), store.current.model, progress)
        return await dreams.change(dreamId, (d) => {
          const target = partOf(d, partId)
          target.pages = replacePanels(target.pages, targets, result.panels)
          target.cost = cost
          d.cast = mergeCast(d.cast, result.cast.filter((r) => !own.has(r.id)), false)
          // Whoever is already in this part keeps their old appearance, so new frames do not drift from the others.
          target.looks = snapshot(target.pages, [...mine, ...(target.looks ?? [])], d.cast)
        })
      }
      const { result: story, cost } = await artist.draw(part, promptFor(before, part, part.pages.length ? fix : '', mine), parseStory, store.current.model, progress)
      return await dreams.change(dreamId, (d) => {
        const target = partOf(d, partId)
        // Narration or a tag edited while drawing is still marked as an outdated image.
        target.stale = target.text !== part.text || String(target.who) !== String(part.who)
        target.pages = story.pages
        target.cost = cost
        d.cast = mergeCast(d.cast, story.cast.filter((r) => !own.has(r.id)), !!fix)
        target.looks = snapshot(story.pages, mine, d.cast)
        // A default name takes the name Claude gave.
        if (story.title && /^Giấc mơ \d/.test(d.title)) d.title = story.title
      })
    } finally {
      tool.setActivity('idle')
    }
  })
  handle('parts:cancel', [], () => artist.cancel())
  handle('characters:portrait', [z.string().max(LIMITS.imageChars), z.string().trim().max(LIMITS.note)], async (image, note) => {
    tool.assertNotUpdating()
    tool.setActivity('processing')
    try {
      return await artist.portrait(image, note, store.current.model)
    } finally {
      tool.setActivity('idle')
    }
  })

  handle('images:add', [id, id, z.string().max(LIMITS.imageChars)], async (dreamId, partId, data) => {
    const imageId = await images.save(data)
    try {
      return await dreams.change(dreamId, (d) => {
        const part = partOf(d, partId)
        if (part.images.length >= LIMITS.images) throw new Error(`Mỗi phần tối đa ${LIMITS.images} ảnh`)
        part.images.push({ id: imageId, note: '' })
        part.stale = part.pages.length > 0
      })
    } catch (error) {
      await images.discard(imageId)
      throw error
    }
  })
  handle('images:note', [id, id, id, z.string().max(LIMITS.note)], (dreamId, partId, imageId, note) => dreams.change(dreamId, (d) => {
    const part = partOf(d, partId)
    const image = part.images.find((i) => i.id === imageId)
    if (!image || image.note === note) return
    image.note = note
    part.stale = part.pages.length > 0
  }))
  handle('images:remove', [id, id, id], async (dreamId, partId, imageId) => {
    const next = await dreams.change(dreamId, (d) => {
      const part = partOf(d, partId)
      part.images = part.images.filter((i) => i.id !== imageId)
      part.stale = part.pages.length > 0
    })
    await images.discard(imageId)
    return next
  })
  handle('images:read', [id], (imageId) => images.read(imageId))

  handle('settings:get', [], () => store.current)
  handle('settings:update', [settingsSchema.omit({ files: true }).partial().strict()], (patch) => store.update(patch))
  handle('text:panel', [id, id, index, index, textSchema], (dreamId, partId, page, panel, text) => dreams.change(dreamId, (d) => {
    const target = partOf(d, partId).pages[page]?.panels[panel]
    if (!target) throw new Error('Khung này không còn nữa')
    target.caption = text.caption.trim()
    target.lines = text.lines.filter((l) => l.text.trim()).map((l) => ({ ...l, text: l.text.trim() }))
    target.sfx = text.sfx.filter((s) => s.text.trim()).map((s) => ({ ...s, text: s.text.trim() }))
  }))
  handle('audio:panel', [id, id, index, index, panelAudio], (dreamId, partId, page, panel, audio) => dreams.change(dreamId, (d) => {
    const target = partOf(d, partId).pages[page]?.panels[panel]
    if (!target) throw new Error('Khung này không còn nữa')
    target.audio = audio.music || audio.sounds || audio.hold ? audio : undefined
  }))
  // Rewrites all the music segments in one go: remove old marks then set new ones.
  handle('audio:music', [id, z.array(musicMarker).max(1000)], (dreamId, markers) => dreams.change(dreamId, (d) => {
    d.music = undefined
    for (const panel of d.parts.flatMap((p) => p.pages.flatMap((page) => page.panels))) {
      if (!panel.audio?.music) continue
      const { music: _, ...rest } = panel.audio
      panel.audio = rest.sounds || rest.hold ? rest : undefined
    }
    for (const { partId, page, index: at, music } of markers) {
      const panel = partOf(d, partId).pages[page]?.panels[at]
      if (panel) panel.audio = { ...panel.audio, music }
    }
  }))
  // Background colour is also rewritten in one go like music.
  handle('paper:set', [id, z.array(paperMarker).max(1000)], (dreamId, markers) => dreams.change(dreamId, (d) => {
    for (const panel of d.parts.flatMap((p) => p.pages.flatMap((page) => page.panels))) delete panel.paper
    for (const { partId, page, index: at, paper } of markers) {
      const panel = partOf(d, partId).pages[page]?.panels[at]
      if (panel) panel.paper = paper
    }
  }))
  handle('files:add', [z.string().trim().min(1).max(120), z.instanceof(Uint8Array), z.enum(['music', 'effect'])], async (name, bytes, kind) => {
    if (bytes.byteLength > LIMITS.fileBytes) throw new Error('File âm thanh tối đa 20 MB')
    if (store.current.files.length >= LIMITS.files) throw new Error(`Tối đa ${LIMITS.files} file, hãy xóa bớt`)
    const fileId = await sounds.save(bytes)
    return store.update({ files: [...store.current.files, { id: fileId, name, kind }] })
  })
  // A frame using a deleted file goes back to automatic sound.
  handle('files:remove', [id], async (fileId) => {
    const next = await store.update({ files: store.current.files.filter((f) => f.id !== fileId) })
    await sounds.discard(fileId)
    return next
  })
  handle('files:read', [id], (fileId) => sounds.read(fileId))

  handle('usage:get', [], () => claudeUsage())

  // Shares a story into the internal room (one link per story).
  handle('share:info', [id], async (dreamId) => ({
    running: tool.lan.status().running,
    rooms: tool.lan.onlineRooms(),
    shares: tool.lan.shares(DREAM_SHARE_KIND).filter((s) => s.key === dreamId).map(({ id: shareId, roomId, roomName }) => ({ id: shareId, roomId, roomName }))
  }))
  handle('share:to', [id, z.string().min(1).max(80)], async (dreamId, roomId) => void (await tool.lan.shareTo(roomId, { kind: DREAM_SHARE_KIND, key: dreamId, title: (await dreams.get(dreamId)).title })))

  return { dispose: () => artist.cancel() }
}

/** At app launch: accept guests viewing the shared story. */
function background(context: BackgroundContext): ToolInstance {
  return { dispose: dreamShare(context.lan) }
}

export const dreamMain: MainTool = { info, activate, background, sounds: dreamSounds }

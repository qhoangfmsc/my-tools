import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { createSoundLibrary } from '../src/core/main/tools/sounds'
import type { MainTool } from '../src/core/main/tools/types'
import { composeSounds } from '../src/tools/compose/main/sounds'
import { musicFiles } from '../src/tools/dream/shared/sound'
import type { Panel } from '../src/tools/dream/shared/types'
import { importFile, readSong, removeTrack } from '../src/tools/music/main/files'
import { addLink, searchOnline } from '../src/tools/music/main/online'
import { playlists, tracks } from '../src/tools/music/main/repositories'
import { loadLibrary } from '../src/tools/music/main/shelf'
import { namesFrom, webAddress } from '../src/tools/music/shared/links'
import { neighbour, playOrder } from '../src/tools/music/shared/queue'

const dir = mkdtempSync(join(tmpdir(), 'music '))
vi.mock('electron', () => ({ app: { getPath: () => dir }, dialog: {} }))

const answer = (body: unknown, type = 'application/json') => (() => Promise.resolve(new Response(JSON.stringify(body), { headers: { 'content-type': type } }))) as typeof fetch

describe('what plays next', () => {
  it('keeps the list order, or shuffles every other song after the one starting', () => {
    expect(playOrder(['a', 'b', 'c'], 'b', false)).toEqual(['a', 'b', 'c'])
    const mixed = playOrder(['a', 'b', 'c', 'd'], 'c', true, () => 0)
    expect(mixed[0]).toBe('c')
    expect([...mixed].sort()).toEqual(['a', 'b', 'c', 'd'])
  })
  it('steps both ways and wraps only when asked', () => {
    expect(neighbour(['a', 'b'], 'a', 1, false)).toBe('b')
    expect(neighbour(['a', 'b'], 'b', 1, false)).toBeNull()
    expect(neighbour(['a', 'b'], 'b', 1, true)).toBe('a')
    expect(neighbour(['a', 'b'], 'a', -1, true)).toBe('b')
    expect(neighbour([], 'a', 1, true)).toBeNull()
  })
  it('reads singer and title from a file name, and takes only https links', () => {
    expect(namesFrom('My Tam - Uoc_gi.mp3')).toEqual({ artist: 'My Tam', title: 'Uoc gi' })
    expect(namesFrom('song.m4a')).toEqual({ artist: '', title: 'song' })
    expect(webAddress('http://a.com/x.mp3')).toBeNull()
    expect(webAddress('file:///etc/passwd')).toBeNull()
    expect(webAddress(' https://a.com/x.mp3 ')?.hostname).toBe('a.com')
  })
})

describe('library', () => {
  beforeAll(() => {
    execFileSync('bash', [resolve(__dirname, '../scripts/migrate.sh')], { env: { ...process.env, APP_USER_DATA: dir }, stdio: 'pipe' })
  }, 60_000)
  afterAll(async () => {
    await (await import('../src/core/main/database/client')).disconnect()
    rmSync(dir, { recursive: true, force: true })
  })

  it('copies an audio file in, refuses a disguised one, and removes the copy with the song', async () => {
    writeFileSync(join(dir, 'Ca Si - Bai Hat.mp3'), 'ID3 then sound')
    writeFileSync(join(dir, 'virus.mp3'), '#!/bin/sh\nrm -rf /')
    await expect(importFile(join(dir, 'virus.mp3'))).rejects.toThrow('Đã chặn')
    const song = await importFile(join(dir, 'Ca Si - Bai Hat.mp3'))
    expect(song).toMatchObject({ title: 'Bai Hat', artist: 'Ca Si', kind: 'file' })
    rmSync(join(dir, 'Ca Si - Bai Hat.mp3'))
    expect(Buffer.from(await readSong(song.id, createSoundLibrary([], () => false))).toString()).toBe('ID3 then sound')
    await removeTrack(song.id)
    expect(await tracks.list()).toEqual([])
  })

  it('saves audio links to play and other pages to open, once each', async () => {
    const direct = await addLink('https://cdn.example.com/music/My_Song.mp3', '')
    expect(direct).toMatchObject({ kind: 'stream', title: 'My Song', origin: 'cdn.example.com' })
    expect((await addLink('https://cdn.example.com/music/My_Song.mp3', 'again')).id).toBe(direct.id)
    const video = await addLink('https://www.youtube.com/watch?v=abc', '', answer({ title: 'A video', author_name: 'A channel' }))
    expect(video).toMatchObject({ kind: 'page', title: 'A video', artist: 'A channel', origin: 'YouTube' })
    expect(await addLink('https://example.com/listen', 'Mine', answer({}, 'text/html'))).toMatchObject({ kind: 'page', title: 'Mine' })
    await expect(addLink('ftp://example.com/a.mp3', '')).rejects.toThrow('https')
  })

  it('keeps playlists in order and forgets a deleted song', async () => {
    const [first, second] = await tracks.list()
    const list = await playlists.create('Chill')
    await playlists.add(list.id, first!.id)
    await playlists.add(list.id, second!.id)
    expect((await playlists.add(list.id, first!.id)).trackIds).toEqual([first!.id, second!.id])
    await removeTrack(first!.id)
    expect((await playlists.list())[0]!.trackIds).toEqual([second!.id])
    await playlists.delete(list.id)
    expect((await tracks.list()).some((t) => t.id === second!.id)).toBe(true)
  })

  it('follows what other mini apps hold, and hides a locked one without losing its place in playlists', async () => {
    let held = [{ id: 'one', title: 'Beat', detail: 'Of a song' }, { id: 'two', title: 'Video', detail: 'Of a song', url: 'https://www.youtube.com/watch?v=z' }]
    let locked = false
    const writer = { info: { id: 'writer', name: 'Writer', description: '' }, sounds: { list: async () => held, read: async () => new TextEncoder().encode('ID3 sound') } } as unknown as MainTool
    const library = createSoundLibrary([writer], () => locked)
    const first = await loadLibrary(library)
    const mine = first.tracks.filter((t) => t.managed)
    expect(mine.map((t) => [t.title, t.kind, t.origin]).sort()).toEqual([['Beat', 'shared', 'Writer'], ['Video', 'page', 'Writer']])
    const beat = mine.find((t) => t.title === 'Beat')!
    expect(Buffer.from(await readSong(beat.id, library)).toString()).toBe('ID3 sound')
    await expect(removeTrack(beat.id)).rejects.toThrow('mini app khác')
    const list = await playlists.create('Mix')
    await playlists.add(list.id, beat.id)

    locked = true
    const closed = await loadLibrary(library)
    expect(closed.hidden).toEqual([{ id: 'writer', name: 'Writer', failed: false }])
    expect(closed.tracks.some((t) => t.id === beat.id)).toBe(false)
    await expect(readSong(beat.id, library)).rejects.toThrow('đang khoá')
    expect((await playlists.list()).find((p) => p.id === list.id)!.trackIds).toEqual([beat.id])

    locked = false
    held = [{ id: 'one', title: 'Beat, renamed', detail: 'Of a song' }]
    const after = await loadLibrary(library)
    expect(after.tracks.find((t) => t.id === beat.id)!.title).toBe('Beat, renamed')
    expect(after.tracks.some((t) => t.title === 'Video')).toBe(false)
  })

  it('offers the music of songs, not the voice takes', async () => {
    const { db } = await import('../src/core/main/database/client')
    await db().composeSong.create({ data: { id: 's1', title: 'Mưa', mediaKind: 'youtube', mediaRef: 'abc', mediaName: 'Rain beat' } })
    await db().composeTake.create({ data: { id: 't1', songId: 's1', label: 'câu 1', file: 'x.wav', seconds: 3.4 } })
    expect(await composeSounds.list()).toEqual([{ id: 's1', title: 'Rain beat', detail: 'Nhạc của bài “Mưa”', url: 'https://www.youtube.com/watch?v=abc' }])
  })

  it('takes the diary’s music uploads and leaves its sound effects', () => {
    const files = [{ id: 'a', name: 'a', kind: 'music' as const }, { id: 'b', name: 'b', kind: 'effect' as const }, { id: 'c', name: 'c' }, { id: 'd', name: 'd' }, { id: 'e', name: 'e' }]
    const panel = { audio: { music: 'file:c', sounds: ['file:d'] } } as unknown as Panel
    expect(musicFiles(files, [panel]).map((f) => f.id)).toEqual(['a', 'c', 'e'])
  })

  it('shows only online songs that can be played in full', async () => {
    const song = { id: 'x1', title: 'T', duration: 61.4, user: { name: 'U' } }
    const found = await searchOnline('t', answer({ data: [song, { ...song, id: 'x2', is_stream_gated: true }, { ...song, id: 'x3', is_streamable: false }] }))
    expect(found).toEqual([{ id: 'x1', title: 'T', artist: 'U', duration: 61 }])
    await expect(searchOnline('t', answer({ nope: true }))).rejects.toThrow('thử lại')
  })
})

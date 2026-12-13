import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { parseChords, transposeChord } from '../src/tools/compose/shared/chords'
import { lineKey, lyricBlocks } from '../src/tools/compose/shared/lines'
import { buildIndex, lookupRhymes } from '../src/tools/compose/main/dictionary'
import { suggestInput } from '../src/tools/compose/main/rhymeInput'
import { rhymeOf, rhymesOf, rhymesWith } from '../src/tools/compose/shared/rhyme'
import { defaultTitle, htmlToText, semitoneLabel, songName } from '../src/tools/compose/shared/text'
import { encodeWav, isWav } from '../src/core/shared/wav'
import { youtubeId } from '../src/tools/compose/shared/youtube'

const dir = mkdtempSync(join(tmpdir(), 'sang tac '))
vi.mock('electron', () => ({ app: { getPath: () => dir }, dialog: {} }))

describe('link YouTube', () => {
  const id = 'dQw4w9WgXcQ'
  it('accepts the common link kinds', () => {
    for (const url of [
      `https://www.youtube.com/watch?v=${id}`, `https://youtu.be/${id}?t=42`, `https://m.youtube.com/watch?v=${id}&list=PL1`,
      `https://music.youtube.com/watch?v=${id}`, `https://www.youtube.com/shorts/${id}`, `https://www.youtube.com/embed/${id}`,
      `youtube.com/watch?v=${id}`, `  https://youtu.be/${id}  `
    ]) expect(youtubeId(url), url).toBe(id)
  })
  it('rejects other links, wrong ids and random strings', () => {
    for (const url of ['', 'hello', 'https://vimeo.com/123', `https://evil.com/watch?v=${id}`, `https://youtube.com.evil.com/watch?v=${id}`,
      'https://www.youtube.com/watch?v=short', 'https://www.youtube.com/', `https://youtu.be/${id}x`, 'javascript:alert(1)']) expect(youtubeId(url), url).toBeNull()
  })
})

describe('song text', () => {
  it('the default name of a new song includes date and time', () => {
    expect(defaultTitle(new Date(2026, 11, 7, 13, 38, 5))).toBe('Sáng tác 07/12/2026 13:38:05')
  })

  it('takes plain text from HTML, one line per block', () => {
    expect(htmlToText('<h3>Verse 1</h3><div><b>Đêm</b> nay &amp; mai</div><div><br></div><div><br></div><div><i>hết</i></div>')).toBe('Verse 1\nĐêm nay & mai\n\nhết')
    expect(htmlToText('<ul><li>a</li><li>b</li></ul>')).toBe('a\nb')
    expect(htmlToText('1 &lt; 2')).toBe('1 < 2')
    // Chrome leaves the first line as bare text and only wraps later lines in <div>.
    expect(htmlToText('Một<div>Hai</div><div>Ba</div>')).toBe('Một\nHai\nBa')
    expect(htmlToText('Một<div><br></div><div>Hai<br>Ba</div>')).toBe('Một\n\nHai\nBa')
  })
  it('song name: the name set, otherwise the first line of the lyrics, otherwise "Untitled"', () => {
    expect(songName({ title: ' Mưa ', content: '<div>x</div>' })).toBe('Mưa')
    expect(songName({ title: '', content: '<h3>Verse</h3><div>x</div>' })).toBe('Verse')
    expect(songName({ title: '', content: 'Đêm nay<div>Em ơi</div>' })).toBe('Đêm nay')
    expect(songName({ title: '', content: '' })).toBe('Chưa đặt tên')
    expect(songName({ title: '', content: '<div>[Am]Đêm nay [G]về</div>' })).toBe('Đêm nay về')
  })
  it('key labels', () => {
    expect([0, 2, -3].map(semitoneLabel)).toEqual(['Gốc', '+2', '−3'])
  })
})

describe('splits lyrics into lines', () => {
  it('one line per row, a row set as a section name becomes a heading, blank rows dropped', () => {
    const blocks = lyricBlocks('<h3>Verse 1</h3><div>Mưa rơi</div><div><br></div><div>Anh đứng đây</div><h3>Chorus</h3><div>Ơi</div>')
    expect(blocks.map((b) => `${b.kind}:${b.text}`)).toEqual(['heading:Verse 1', 'line:Mưa rơi', 'line:Anh đứng đây', 'heading:Chorus', 'line:Ơi'])
  })
  it('periods, question and exclamation marks also split lines; decimal numbers do not', () => {
    const texts = (html: string) => lyricBlocks(html).map((b) => b.text)
    expect(texts('<div>Mưa rơi. Em đi rồi! Sao vậy? Thôi…  Hết</div>')).toEqual(['Mưa rơi.', 'Em đi rồi!', 'Sao vậy?', 'Thôi…', 'Hết'])
    expect(texts('<div>Còn 3.5 giờ nữa</div>')).toEqual(['Còn 3.5 giờ nữa'])
    expect(texts('Một<div>Hai.Ba</div>')).toEqual(['Một', 'Hai.Ba'])
  })
  it('the line key ignores case and trailing punctuation, so adding a period does not lose the recording', () => {
    expect(lineKey('Mưa  rơi.')).toBe(lineKey('mưa rơi'))
    expect(lineKey('Mưa rơi')).not.toBe(lineKey('Mưa rơi mãi'))
  })
})

describe('chords in lyrics', () => {
  it('splits chords from text, brackets that are not chords are kept as is', () => {
    expect(parseChords('Mưa [Am]rơi trên [G/B]phố')).toEqual({ text: 'Mưa rơi trên phố', parts: [{ chord: undefined, text: 'Mưa ' }, { chord: 'Am', text: 'rơi trên ' }, { chord: 'G/B', text: 'phố' }] })
    expect(parseChords('[C]Một mình').parts).toEqual([{ chord: 'C', text: 'Một mình' }])
    expect(parseChords('Em [không biết] đâu').text).toBe('Em [không biết] đâu')
    expect(parseChords('Hết rồi[Em]').parts.at(-1)).toEqual({ chord: 'Em', text: '' })
  })
  it('shifts the key by semitones, bass notes too, wrapping around 12', () => {
    expect(transposeChord('Am', 2)).toBe('Bm')
    expect(transposeChord('C/E', 3)).toBe('D#/G')
    expect(transposeChord('Bb', 2)).toBe('C')
    expect(transposeChord('G7', -8)).toBe('B7')
    expect(transposeChord('Dm', 0)).toBe('Dm')
    expect(transposeChord('F#m7', 1)).toBe('Gm7')
  })
  it('chords do not change the line key and the line still splits at periods', () => {
    const blocks = lyricBlocks('<div>[Am]Mưa rơi. [G]Em đi rồi</div>')
    expect(blocks.map((b) => b.text)).toEqual(['Mưa rơi.', 'Em đi rồi'])
    expect(blocks[0]).toMatchObject({ key: lineKey('Mưa rơi'), parts: [{ chord: 'Am', text: 'Mưa rơi.' }] })
  })
})

describe('splitting rhymes', () => {
  it('the rhyme of a syllable, keeping the tone mark in the display version and dropping it in the matching key', () => {
    const van = (w: string) => rhymeOf(w)?.van
    const key = (w: string) => rhymeOf(w)?.key
    expect([van('mây'), van('mù'), van('kín'), van('lối'), van('giếng')]).toEqual(['ây', 'ù', 'ín', 'ối', 'iếng'])
    expect([key('mây'), key('kín'), key('lối'), key('mù')]).toEqual(['ây', 'in', 'ôi', 'u'])
    expect([key('nghiêng'), key('đường'), key('quý'), key('quá'), key('quê'), key('trăng'), key('khuya')]).toEqual(['iêng', 'ương', 'uy', 'oa', 'uê', 'ăng', 'uya'])
    // Spelled differently but rhyming the same must match each other.
    expect([key('qua'), key('hoa'), key('quý'), key('huy'), key('giếng'), key('tiếng')]).toEqual(['oa', 'oa', 'uy', 'uy', 'iêng', 'iêng'])
    // gi is both an initial consonant (giá, giếng) and can be g + i (gì, gìn).
    expect([key('giá'), key('giếng'), key('gì'), key('gìn')]).toEqual(['a', 'iêng', 'i', 'in'])
    expect([key('em'), key('anh'), key('ơi'), key('Đêm')]).toEqual(['em', 'anh', 'ơi', 'êm'])
    expect(rhymeOf('xyz')).toBeNull()
    expect(rhymeOf('123')).toBeNull()
  })
  it('rhyming phrases: same syllable count, each syllable rhymes in the same position, regardless of tone', () => {
    const target = rhymesOf('mây mù')!
    expect(rhymesWith('cây dù', target)).toBe(true)
    expect(rhymesWith('tây lú', target)).toBe(true) // different tone mark still the same rhyme
    expect(rhymesWith('dù cây', target)).toBe(false) // wrong order
    expect(rhymesWith('cây', target)).toBe(false) // missing syllable
    expect(rhymesWith('cây dù mưa', target)).toBe(false)
    expect(rhymesWith('mưa dù', target)).toBe(false)
  })
})

describe('rhyme dictionary', () => {
  const index = buildIndex(['cây dù', 'tây lù', 'đầy đủ', 'mây mù', 'cây', 'bay', 'ngày', 'Hà Nội', 'xyz'].join('\n'))
  it('finds phrases rhyming syllable by syllable, prefers the same tone, drops the original text itself', () => {
    expect(lookupRhymes(index, 'mây mù')).toEqual(['cây dù', 'tây lù', 'đầy đủ'])
    expect(lookupRhymes(index, 'mây')).toEqual(['cây'])
    expect(lookupRhymes(index, 'hello')).toEqual([])
  })
  it('phrases with the same rhyme but a different tone are still accepted, ranked after', () => {
    const idx = buildIndex('cẩy dũ\ncây dù')
    expect(lookupRhymes(idx, 'mây mù')).toEqual(['cây dù', 'cẩy dũ'])
  })
})

describe('highlighted text for rhyme lookup', () => {
  it('only accepts short text: 1 to 4 syllables', () => {
    expect(suggestInput.parse('  kín lối ')).toBe('kín lối')
    expect(() => suggestInput.parse('')).toThrow()
    expect(() => suggestInput.parse('một hai ba bốn năm')).toThrow('tối đa')
  })
})

describe('WAV', () => {
  it('exact RIFF 16-bit single-channel shape and saturates at ±1', () => {
    const wav = encodeWav(new Float32Array([0, 1, -1, 2, -2, 0.5]), 48000)
    const view = new DataView(wav.buffer)
    expect(isWav(wav)).toBe(true)
    expect(wav.length).toBe(44 + 12)
    expect(view.getUint32(24, true)).toBe(48000)
    expect(view.getUint16(22, true)).toBe(1)
    expect([1, 2, 3, 4, 5].map((i) => view.getInt16(44 + i * 2, true))).toEqual([32767, -32768, 32767, -32768, 16383])
  })
  it('does not accept files that are not WAV', () => {
    expect(isWav(new Uint8Array(100))).toBe(false)
    expect(isWav(new Uint8Array(10))).toBe(false)
  })
})

describe('composition store', () => {
  beforeAll(() => {
    execFileSync('bash', [resolve(__dirname, '../scripts/migrate.sh')], { env: { ...process.env, APP_USER_DATA: dir }, stdio: 'pipe' })
  }, 60_000)
  afterAll(async () => {
    await (await import('../src/core/main/database/client')).disconnect()
    rmSync(dir, { recursive: true, force: true })
  })

  it('create, edit, change music, record, delete: files follow the data row', async () => {
    const { songs, takes } = await import('../src/tools/compose/main/repositories')
    const files = await import('../src/tools/compose/main/files')
    const media = join(dir, 'compose-media')
    const takeFolder = join(dir, 'compose-takes')

    // Create + edit
    const song = await songs.create()
    expect(song).toMatchObject({ content: '', mediaKind: 'none', semitones: 0 })
    expect(song.title).toMatch(/^Sáng tác \d{2}\/\d{2}\/\d{4} \d{2}:\d{2}:\d{2}$/)
    const edited = await songs.update(song.id, { title: 'Mưa', content: '<div><b>Mưa</b></div>', semitones: -2 })
    expect(edited).toMatchObject({ title: 'Mưa', semitones: -2 })
    expect((await songs.list()).map((s) => s.id)).toEqual([song.id])

    // The name must not be empty: sending an empty name keeps the old name; empty lyrics still read back as an empty string
    expect((await songs.update(song.id, { title: '   ' })).title).toBe('Mưa')
    expect((await songs.update(song.id, { content: '' })).content).toBe('')
    await songs.update(song.id, { content: '<div><b>Mưa</b></div>' })

    // Music file: an unknown type is rejected, a valid file is copied into the data folder
    const bad = join(dir, 'virus.exe')
    writeFileSync(bad, 'x')
    await expect(files.importMedia(bad)).rejects.toThrow('Chỉ nhận file âm thanh')
    const source = join(dir, 'beat.mp3')
    writeFileSync(source, 'not really mp3')
    await expect(files.importMedia(source)).rejects.toThrow('đổi đuôi')
    // The first bytes of an MP3 with tags.
    writeFileSync(source, 'ID3 then sound')
    const first = await files.importMedia(source)
    expect(first).toMatchObject({ mediaKind: 'file', mediaName: 'beat.mp3' })
    expect(existsSync(join(media, first.mediaRef))).toBe(true)
    const withFile = await songs.setMedia(song.id, first)
    expect(withFile).toMatchObject({ mediaKind: 'file', semitones: 0 }) // key returns to the original when the music changes
    expect(Buffer.from(await files.readMedia(song.id)).toString()).toBe('ID3 then sound')

    // Switching to YouTube cleans up the old music file
    await songs.setMedia(song.id, { mediaKind: 'youtube', mediaRef: 'dQw4w9WgXcQ', mediaName: '' })
    await files.discardMedia(withFile)
    expect(existsSync(join(media, first.mediaRef))).toBe(false)
    await expect(files.readMedia(song.id)).rejects.toThrow('không có file nhạc')

    // Recording: only WAV accepted, bytes read back exactly, rename, delete removes the file too
    await expect(files.saveTake(song.id, 'Verse 1', 1, new Uint8Array(100))).rejects.toThrow('không đúng định dạng')
    const wav = encodeWav(new Float32Array(480).fill(0.25), 48000)
    const take = await files.saveTake(song.id, 'Verse 1', 0.01, wav)
    expect(await takes.list()).toHaveLength(1)
    expect(Buffer.from(await files.readTake(take.id)).equals(Buffer.from(wav))).toBe(true)
    expect((await takes.rename(take.id, 'Điệp khúc')).label).toBe('Điệp khúc')
    await files.removeTake(take.id)
    expect(readdirSync(takeFolder)).toEqual([])
    await expect(files.saveTake('00000000-0000-4000-8000-000000000000', 'x', 1, wav)).rejects.toThrow()
    expect(readdirSync(takeFolder)).toEqual([])

    // Status, pin, time marks save and read back
    const marked = await songs.update(song.id, { status: 'done', pinned: true, marks: { 'mưa rơi': 12.5 } })
    expect(marked).toMatchObject({ status: 'done', pinned: true, marks: { 'mưa rơi': 12.5 } })
    expect((await songs.get(song.id)).marks).toEqual({ 'mưa rơi': 12.5 })

    // Best take: one per line, picking a new take unpicks the old one of that line, other lines are unaffected
    const a = await files.saveTake(song.id, 'Mưa rơi', 1, wav)
    const b = await files.saveTake(song.id, 'Mưa rơi', 1, wav)
    const c = await files.saveTake(song.id, 'Em đi', 1, wav)
    await takes.setBest(a.id, true)
    await takes.setBest(c.id, true)
    const after = await takes.setBest(b.id, true)
    expect(after.filter((t) => t.best).map((t) => t.id)).toEqual([b.id])
    expect((await takes.list()).filter((t) => t.best).map((t) => t.id).sort()).toEqual([b.id, c.id].sort())
    expect((await takes.setBest(b.id, false)).some((t) => t.best)).toBe(false)
    await files.removeTake(a.id); await files.removeTake(b.id); await files.removeTake(c.id)
    await songs.update(song.id, { status: 'draft', pinned: false, marks: {} })

    // Delete a song: the recordings and music file go with it
    const other = await songs.create()
    await songs.setMedia(other.id, await files.importMedia(source))
    await files.saveTake(other.id, 'A', 1, wav)
    await files.saveTake(other.id, 'B', 1, wav)
    expect(readdirSync(takeFolder)).toHaveLength(2)
    await files.removeSong(other.id)
    expect(readdirSync(takeFolder)).toEqual([])
    expect(readdirSync(media)).toEqual([])
    expect(await takes.list()).toEqual([])
    expect((await songs.list()).map((s) => s.id)).toEqual([song.id])
  })
})

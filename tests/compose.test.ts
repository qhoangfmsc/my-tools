import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { htmlToText, semitoneLabel, songName } from '../src/tools/compose/shared/text'
import { encodeWav, isWav } from '../src/tools/compose/shared/wav'
import { youtubeId } from '../src/tools/compose/shared/youtube'

const dir = mkdtempSync(join(tmpdir(), 'sang tac '))
vi.mock('electron', () => ({ app: { getPath: () => dir }, dialog: {} }))

describe('link YouTube', () => {
  const id = 'dQw4w9WgXcQ'
  it('nhận các kiểu link thường gặp', () => {
    for (const url of [
      `https://www.youtube.com/watch?v=${id}`, `https://youtu.be/${id}?t=42`, `https://m.youtube.com/watch?v=${id}&list=PL1`,
      `https://music.youtube.com/watch?v=${id}`, `https://www.youtube.com/shorts/${id}`, `https://www.youtube.com/embed/${id}`,
      `youtube.com/watch?v=${id}`, `  https://youtu.be/${id}  `
    ]) expect(youtubeId(url), url).toBe(id)
  })
  it('từ chối link khác, id sai và chuỗi lung tung', () => {
    for (const url of ['', 'hello', 'https://vimeo.com/123', `https://evil.com/watch?v=${id}`, `https://youtube.com.evil.com/watch?v=${id}`,
      'https://www.youtube.com/watch?v=short', 'https://www.youtube.com/', `https://youtu.be/${id}x`, 'javascript:alert(1)']) expect(youtubeId(url), url).toBeNull()
  })
})

describe('chữ của bài', () => {
  it('lấy chữ thuần từ HTML, mỗi khối một dòng', () => {
    expect(htmlToText('<h3>Verse 1</h3><div><b>Đêm</b> nay &amp; mai</div><div><br></div><div><br></div><div><i>hết</i></div>')).toBe('Verse 1\nĐêm nay & mai\n\nhết')
    expect(htmlToText('<ul><li>a</li><li>b</li></ul>')).toBe('a\nb')
    expect(htmlToText('1 &lt; 2')).toBe('1 < 2')
    // Chrome để dòng đầu là chữ trần, các dòng sau mới bọc trong <div>.
    expect(htmlToText('Một<div>Hai</div><div>Ba</div>')).toBe('Một\nHai\nBa')
    expect(htmlToText('Một<div><br></div><div>Hai<br>Ba</div>')).toBe('Một\n\nHai\nBa')
  })
  it('tên bài: tên đã đặt, nếu không thì dòng đầu của lời, nếu không thì "Chưa đặt tên"', () => {
    expect(songName({ title: ' Mưa ', content: '<div>x</div>' })).toBe('Mưa')
    expect(songName({ title: '', content: '<h3>Verse</h3><div>x</div>' })).toBe('Verse')
    expect(songName({ title: '', content: 'Đêm nay<div>Em ơi</div>' })).toBe('Đêm nay')
    expect(songName({ title: '', content: '' })).toBe('Chưa đặt tên')
  })
  it('nhãn tone', () => {
    expect([0, 2, -3].map(semitoneLabel)).toEqual(['Gốc', '+2', '−3'])
  })
})

describe('WAV', () => {
  it('đúng khuôn RIFF 16 bit một kênh và bão hòa ở ±1', () => {
    const wav = encodeWav(new Float32Array([0, 1, -1, 2, -2, 0.5]), 48000)
    const view = new DataView(wav.buffer)
    expect(isWav(wav)).toBe(true)
    expect(wav.length).toBe(44 + 12)
    expect(view.getUint32(24, true)).toBe(48000)
    expect(view.getUint16(22, true)).toBe(1)
    expect([1, 2, 3, 4, 5].map((i) => view.getInt16(44 + i * 2, true))).toEqual([32767, -32768, 32767, -32768, 16383])
  })
  it('không nhận file không phải WAV', () => {
    expect(isWav(new Uint8Array(100))).toBe(false)
    expect(isWav(new Uint8Array(10))).toBe(false)
  })
})

describe('kho sáng tác', () => {
  beforeAll(() => {
    execFileSync('bash', [resolve(__dirname, '../scripts/migrate.sh')], { env: { ...process.env, APP_USER_DATA: dir }, stdio: 'pipe' })
  }, 60_000)
  afterAll(async () => {
    await (await import('../src/core/main/database/client')).disconnect()
    rmSync(dir, { recursive: true, force: true })
  })

  it('tạo, sửa, đổi nhạc, ghi âm, xóa: file đi theo dòng dữ liệu', async () => {
    const { songs, takes } = await import('../src/tools/compose/main/repositories')
    const files = await import('../src/tools/compose/main/files')
    const media = join(dir, 'compose-media')
    const takeFolder = join(dir, 'compose-takes')

    // Tạo + sửa
    const song = await songs.create()
    expect(song).toMatchObject({ title: '', content: '', mediaKind: 'none', semitones: 0 })
    const edited = await songs.update(song.id, { title: 'Mưa', content: '<div><b>Mưa</b></div>', semitones: -2 })
    expect(edited).toMatchObject({ title: 'Mưa', semitones: -2 })
    expect((await songs.list()).map((s) => s.id)).toEqual([song.id])

    // File nhạc: loại lạ bị từ chối, file đúng thì được chép vào thư mục dữ liệu
    const bad = join(dir, 'virus.exe')
    writeFileSync(bad, 'x')
    await expect(files.importMedia(bad)).rejects.toThrow('Chỉ nhận file âm thanh')
    const source = join(dir, 'beat.mp3')
    writeFileSync(source, 'not really mp3')
    const first = await files.importMedia(source)
    expect(first).toMatchObject({ mediaKind: 'file', mediaName: 'beat.mp3' })
    expect(existsSync(join(media, first.mediaRef))).toBe(true)
    const withFile = await songs.setMedia(song.id, first)
    expect(withFile).toMatchObject({ mediaKind: 'file', semitones: 0 }) // tone về gốc khi đổi nhạc
    expect(Buffer.from(await files.readMedia(song.id)).toString()).toBe('not really mp3')

    // Đổi sang YouTube thì file nhạc cũ được dọn
    await songs.setMedia(song.id, { mediaKind: 'youtube', mediaRef: 'dQw4w9WgXcQ', mediaName: '' })
    await files.discardMedia(withFile)
    expect(existsSync(join(media, first.mediaRef))).toBe(false)
    await expect(files.readMedia(song.id)).rejects.toThrow('không có file nhạc')

    // Ghi âm: chỉ nhận WAV, đọc lại đúng byte, đổi tên, xóa thì file mất theo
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

    // Xóa bài: ghi âm và file nhạc đi theo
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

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
  it('tên mặc định của bài mới có ngày giờ', () => {
    expect(defaultTitle(new Date(2026, 11, 7, 13, 38, 5))).toBe('Sáng tác 07/12/2026 13:38:05')
  })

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
    expect(songName({ title: '', content: '<div>[Am]Đêm nay [G]về</div>' })).toBe('Đêm nay về')
  })
  it('nhãn tone', () => {
    expect([0, 2, -3].map(semitoneLabel)).toEqual(['Gốc', '+2', '−3'])
  })
})

describe('tách lời thành câu', () => {
  it('mỗi dòng một câu, dòng đặt là tên đoạn thành tiêu đề, bỏ dòng trống', () => {
    const blocks = lyricBlocks('<h3>Verse 1</h3><div>Mưa rơi</div><div><br></div><div>Anh đứng đây</div><h3>Chorus</h3><div>Ơi</div>')
    expect(blocks.map((b) => `${b.kind}:${b.text}`)).toEqual(['heading:Verse 1', 'line:Mưa rơi', 'line:Anh đứng đây', 'heading:Chorus', 'line:Ơi'])
  })
  it('dấu chấm, hỏi, than cũng tách câu; số thập phân thì không', () => {
    const texts = (html: string) => lyricBlocks(html).map((b) => b.text)
    expect(texts('<div>Mưa rơi. Em đi rồi! Sao vậy? Thôi…  Hết</div>')).toEqual(['Mưa rơi.', 'Em đi rồi!', 'Sao vậy?', 'Thôi…', 'Hết'])
    expect(texts('<div>Còn 3.5 giờ nữa</div>')).toEqual(['Còn 3.5 giờ nữa'])
    expect(texts('Một<div>Hai.Ba</div>')).toEqual(['Một', 'Hai.Ba'])
  })
  it('khóa câu bỏ hoa thường và dấu câu cuối, nên thêm dấu chấm không mất bản ghi', () => {
    expect(lineKey('Mưa  rơi.')).toBe(lineKey('mưa rơi'))
    expect(lineKey('Mưa rơi')).not.toBe(lineKey('Mưa rơi mãi'))
  })
})

describe('hợp âm trong lời', () => {
  it('tách hợp âm khỏi chữ, ngoặc không phải hợp âm thì giữ nguyên', () => {
    expect(parseChords('Mưa [Am]rơi trên [G/B]phố')).toEqual({ text: 'Mưa rơi trên phố', parts: [{ chord: undefined, text: 'Mưa ' }, { chord: 'Am', text: 'rơi trên ' }, { chord: 'G/B', text: 'phố' }] })
    expect(parseChords('[C]Một mình').parts).toEqual([{ chord: 'C', text: 'Một mình' }])
    expect(parseChords('Em [không biết] đâu').text).toBe('Em [không biết] đâu')
    expect(parseChords('Hết rồi[Em]').parts.at(-1)).toEqual({ chord: 'Em', text: '' })
  })
  it('chuyển tone theo nửa cung, cả nốt bass, vòng qua 12', () => {
    expect(transposeChord('Am', 2)).toBe('Bm')
    expect(transposeChord('C/E', 3)).toBe('D#/G')
    expect(transposeChord('Bb', 2)).toBe('C')
    expect(transposeChord('G7', -8)).toBe('B7')
    expect(transposeChord('Dm', 0)).toBe('Dm')
    expect(transposeChord('F#m7', 1)).toBe('Gm7')
  })
  it('hợp âm không làm đổi khóa câu và câu vẫn tách ở dấu chấm', () => {
    const blocks = lyricBlocks('<div>[Am]Mưa rơi. [G]Em đi rồi</div>')
    expect(blocks.map((b) => b.text)).toEqual(['Mưa rơi.', 'Em đi rồi'])
    expect(blocks[0]).toMatchObject({ key: lineKey('Mưa rơi'), parts: [{ chord: 'Am', text: 'Mưa rơi.' }] })
  })
})

describe('tách vần', () => {
  it('vần của âm tiết, giữ dấu thanh ở bản hiển thị và bỏ dấu thanh ở khóa so khớp', () => {
    const van = (w: string) => rhymeOf(w)?.van
    const key = (w: string) => rhymeOf(w)?.key
    expect([van('mây'), van('mù'), van('kín'), van('lối'), van('giếng')]).toEqual(['ây', 'ù', 'ín', 'ối', 'iếng'])
    expect([key('mây'), key('kín'), key('lối'), key('mù')]).toEqual(['ây', 'in', 'ôi', 'u'])
    expect([key('nghiêng'), key('đường'), key('quý'), key('quá'), key('quê'), key('trăng'), key('khuya')]).toEqual(['iêng', 'ương', 'uy', 'oa', 'uê', 'ăng', 'uya'])
    // Viết khác nhưng đọc cùng vần thì phải khớp nhau.
    expect([key('qua'), key('hoa'), key('quý'), key('huy'), key('giếng'), key('tiếng')]).toEqual(['oa', 'oa', 'uy', 'uy', 'iêng', 'iêng'])
    // gi vừa là phụ âm đầu (giá, giếng) vừa có thể là g + i (gì, gìn).
    expect([key('giá'), key('giếng'), key('gì'), key('gìn')]).toEqual(['a', 'iêng', 'i', 'in'])
    expect([key('em'), key('anh'), key('ơi'), key('Đêm')]).toEqual(['em', 'anh', 'ơi', 'êm'])
    expect(rhymeOf('xyz')).toBeNull()
    expect(rhymeOf('123')).toBeNull()
  })
  it('cụm cùng vần: cùng số tiếng, mỗi tiếng cùng vần ở đúng vị trí, bất kể dấu thanh', () => {
    const target = rhymesOf('mây mù')!
    expect(rhymesWith('cây dù', target)).toBe(true)
    expect(rhymesWith('tây lú', target)).toBe(true) // khác dấu thanh vẫn cùng vần
    expect(rhymesWith('dù cây', target)).toBe(false) // sai thứ tự
    expect(rhymesWith('cây', target)).toBe(false) // thiếu tiếng
    expect(rhymesWith('cây dù mưa', target)).toBe(false)
    expect(rhymesWith('mưa dù', target)).toBe(false)
  })
})

describe('từ điển vần', () => {
  const index = buildIndex(['cây dù', 'tây lù', 'đầy đủ', 'mây mù', 'cây', 'bay', 'ngày', 'Hà Nội', 'xyz'].join('\n'))
  it('tìm cụm cùng vần từng tiếng, ưu tiên cùng dấu thanh, bỏ chính chữ gốc', () => {
    expect(lookupRhymes(index, 'mây mù')).toEqual(['cây dù', 'tây lù', 'đầy đủ'])
    expect(lookupRhymes(index, 'mây')).toEqual(['cây'])
    expect(lookupRhymes(index, 'hello')).toEqual([])
  })
  it('cụm cùng vần nhưng khác dấu thanh vẫn được, xếp sau', () => {
    const idx = buildIndex('cẩy dũ\ncây dù')
    expect(lookupRhymes(idx, 'mây mù')).toEqual(['cây dù', 'cẩy dũ'])
  })
})

describe('chữ tô đen để tra vần', () => {
  it('chỉ nhận chữ ngắn: 1 đến 4 âm tiết', () => {
    expect(suggestInput.parse('  kín lối ')).toBe('kín lối')
    expect(() => suggestInput.parse('')).toThrow()
    expect(() => suggestInput.parse('một hai ba bốn năm')).toThrow('tối đa')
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
    expect(song).toMatchObject({ content: '', mediaKind: 'none', semitones: 0 })
    expect(song.title).toMatch(/^Sáng tác \d{2}\/\d{2}\/\d{4} \d{2}:\d{2}:\d{2}$/)
    const edited = await songs.update(song.id, { title: 'Mưa', content: '<div><b>Mưa</b></div>', semitones: -2 })
    expect(edited).toMatchObject({ title: 'Mưa', semitones: -2 })
    expect((await songs.list()).map((s) => s.id)).toEqual([song.id])

    // Tên không được trống: gửi tên trống thì giữ tên cũ; lời trống thì vẫn là chuỗi rỗng khi đọc ra
    expect((await songs.update(song.id, { title: '   ' })).title).toBe('Mưa')
    expect((await songs.update(song.id, { content: '' })).content).toBe('')
    await songs.update(song.id, { content: '<div><b>Mưa</b></div>' })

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

    // Trạng thái, ghim, mốc thời gian lưu và đọc lại được
    const marked = await songs.update(song.id, { status: 'done', pinned: true, marks: { 'mưa rơi': 12.5 } })
    expect(marked).toMatchObject({ status: 'done', pinned: true, marks: { 'mưa rơi': 12.5 } })
    expect((await songs.get(song.id)).marks).toEqual({ 'mưa rơi': 12.5 })

    // Bản hay nhất: mỗi câu một bản, chọn bản mới thì bản cũ của câu đó bỏ chọn, câu khác không bị ảnh hưởng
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

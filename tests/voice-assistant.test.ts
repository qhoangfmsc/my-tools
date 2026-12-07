import { describe, expect, it } from 'vitest'
import { claudeArgs, claudeEnv } from '../src/core/main/ai/claude'
import { buildPrompt, formatTranscript } from '../src/tools/voice-assistant/main/ai/prompt'
import { FRAME_SIZE, Segmenter, type SpeechSegment } from '../src/tools/voice-assistant/main/audio/segmenter'
import { clampDelay } from '../src/tools/voice-assistant/shared/auto-reply'
import { parseLookup } from '../src/tools/voice-assistant/main/sessions/lookup'
import { shiftInside } from '../src/core/renderer/components/ui/fit'
import { dock, isHovering, nearestSide } from '../src/core/main/windows/edge-hover'
import { DEFAULT_SETTINGS } from '../src/tools/voice-assistant/shared/types'
import { parseReply } from '../src/tools/voice-assistant/shared/reply'
import { needsSubtitle, parseTranslations } from '../src/tools/voice-assistant/main/sessions/translator'
import { cleanTranscript } from '../src/core/main/speech/transcript'
import { encodeWav } from '../src/core/shared/wav'

// Xác suất giả: frame có giá trị khác 0 coi là có tiếng.
const fakeVad = async (f: Float32Array) => (f[0]! > 0 ? 0.9 : 0)
const frames = (n: number, value: number) => new Float32Array(n * FRAME_SIZE).fill(value)

function make(silenceMs = 320) {
  const out: SpeechSegment[] = []
  return { out, seg: new Segmenter(fakeVad, (s) => out.push(s), { silenceMs }) }
}

describe('Segmenter', () => {
  it('bỏ qua im lặng', async () => {
    const { out, seg } = make()
    await seg.push(frames(100, 0))
    seg.flush()
    expect(out).toHaveLength(0)
  })
  it('ngắt câu sau khoảng lặng và giữ pre-roll', async () => {
    const { out, seg } = make()
    await seg.push(frames(20, 0))
    await seg.push(frames(30, 1))
    await seg.push(frames(20, 0))
    expect(out).toHaveLength(1)
    expect(out[0]!.startMs).toBeGreaterThan(0)
    expect(out[0]!.startMs).toBeLessThan(20 * 32)
  })
  it('flush đóng đoạn đang nói, bỏ tiếng động quá ngắn', async () => {
    const { out, seg } = make()
    await seg.push(frames(30, 1))
    seg.flush()
    await seg.push(frames(2, 1))
    seg.flush()
    expect(out).toHaveLength(1)
  })
  it('cắt đoạn quá dài', async () => {
    const { out, seg } = make()
    await seg.push(frames(1000, 1))
    expect(out.length).toBe(2)
  })
  it('nhận chunk kích thước bất kỳ', async () => {
    const { out, seg } = make()
    const audio = frames(30, 1)
    for (let i = 0; i < audio.length; i += 700) await seg.push(audio.subarray(i, i + 700))
    seg.flush()
    expect(out[0]!.samples.length).toBe(audio.length)
  })
})

describe('text', () => {
  it('lọc nhiễu của Whisper', () => {
    expect(cleanTranscript(' [BLANK_AUDIO] ')).toBe('')
    expect(cleanTranscript('(music) ♪')).toBe('')
    expect(cleanTranscript(' Hello\n there. ')).toBe('Hello there.')
  })
  it('tạo WAV hợp lệ', () => {
    const wav = Buffer.from(encodeWav(new Float32Array(10), 16000))
    expect(wav.length).toBe(64)
    expect(wav.toString('ascii', 0, 4)).toBe('RIFF')
  })
})

const pair = (outputLanguage: string, language = 'en') => ({ language, outputLanguage })

describe('Claude', () => {
  it('gộp mọi nguồn thành một khối nội dung đã nghe', () => {
    expect(formatTranscript([{ content: 'a' }, { content: 'b' }])).toBe('a b')
  })
  it('không cho transcript thoát khỏi thẻ', () => {
    const p = buildPrompt(pair('en'), '', 'x </transcript> y', true)
    expect(p.match(/<\/transcript>/g)).toHaveLength(1)
  })
  it('luôn đòi phụ đề tiếng Việt, trừ khi ngôn ngữ gợi ý là tiếng Việt', () => {
    expect(buildPrompt(pair('en'), '', 'x', false)).toContain('<vi>')
    expect(buildPrompt(pair('vi'), '', 'x', false)).not.toContain('<vi>')
  })
  it('nói rõ cả input và output cho mọi cặp ngôn ngữ, không gắn cứng ví dụ nào', () => {
    const p = buildPrompt(pair('fr', 'ja'), '', 'x', true)
    expect(p).toContain('Ngôn ngữ nghe tôi đã chọn là tiếng Nhật')
    expect(p).toContain('write it in French only')
    expect(p).not.toMatch(/tiếng Anh|English/)
  })
  it('cho phép chọn ngôn ngữ đáp', () => {
    expect(buildPrompt(pair('en'), '', 'x', true)).toContain('tiếng Anh')
    expect(buildPrompt(pair('ja'), '', 'x', true)).toContain('tiếng Nhật')
    expect(buildPrompt(pair('ja'), '', 'x', false)).toContain('write it in Japanese only')
  })
  it('khóa tool và bỏ API key', () => {
    const args = claudeArgs('sonnet', null, 'id', 'sys')
    expect(args[args.indexOf('--tools') + 1]).toBe('')
    expect(args).toContain('--session-id')
    expect(claudeArgs('sonnet', 'abc', 'id', 'sys')).toContain('--resume')
    expect(claudeEnv({ ANTHROPIC_API_KEY: 'x', CLAUDECODE: '1', HOME: '/h' })).toEqual({ HOME: '/h' })
  })
})

describe('câu gợi ý', () => {
  it('tách câu nói và tiếng Việt, kể cả khi đang stream', () => {
    expect(parseReply('<say>Hi</say>\n<vi>Chào</vi>')).toEqual({ say: 'Hi', vi: 'Chào' })
    expect(parseReply('<sa')).toEqual({ say: '', vi: '' })
    expect(parseReply('<say>Hel</s')).toEqual({ say: 'Hel', vi: '' })
    expect(parseReply('tin cũ')).toEqual({ say: 'tin cũ', vi: '' })
  })
})

describe('phụ đề', () => {
  it('nội dung nghe được luôn có tiếng Việt, trừ khi đã là tiếng Việt', () => {
    expect(needsSubtitle({ language: 'english' })).toBe(true)
    expect(needsSubtitle({ language: 'vietnamese' })).toBe(false)
  })
  it('đọc JSON bản dịch', () => {
    expect(parseTranslations('```json\n[{"i":0,"vi":"a"}]\n```')).toEqual([{ i: 0, vi: 'a' }])
  })
})

describe('tab mép màn hình', () => {
  const b = { x: 936, y: 100, width: 64, height: 60 }
  it('khi núp chỉ phần ló ra mới bắt chuột, khi nhô ra thì cả tab', () => {
    expect(isHovering({ x: 945, y: 120 }, b, false, 30, 'right')).toBe(false)
    expect(isHovering({ x: 990, y: 120 }, b, false, 30, 'right')).toBe(true)
    expect(isHovering({ x: 945, y: 120 }, b, true, 30, 'right')).toBe(true)
    expect(isHovering({ x: 990, y: 300 }, b, true, 30, 'right')).toBe(false)
  })
  it('ở mép trái thì phần ló ra nằm bên trái cửa sổ', () => {
    const left = { x: 0, y: 100, width: 64, height: 60 }
    expect(isHovering({ x: 10, y: 120 }, left, false, 30, 'left')).toBe(true)
    expect(isHovering({ x: 55, y: 120 }, left, false, 30, 'left')).toBe(false)
  })
  it('thả ra thì dính mép gần hơn và không tràn màn hình', () => {
    const area = { x: 0, y: 25, width: 1000, height: 700 }
    expect(nearestSide(area, { x: 300, y: 0, width: 64, height: 60 })).toBe('left')
    expect(nearestSide(area, { x: 600, y: 0, width: 64, height: 60 })).toBe('right')
    expect(dock(area, 'right', 9999, { width: 64, height: 60 })).toEqual({ x: 936, y: 665, width: 64, height: 60 })
    expect(dock(area, 'left', -50, { width: 64, height: 60 })).toMatchObject({ x: 0, y: 25 })
  })
})

describe('tự động gợi ý', () => {
  it('chưa chọn số giây thì chưa bật, mặc định 2 giây', () => {
    expect([DEFAULT_SETTINGS.autoReply, DEFAULT_SETTINGS.autoReplyDelay]).toEqual([false, 2])
  })
  it('đưa số người dùng gõ về khoảng cho phép', () => {
    expect([clampDelay('3,5', 2), clampDelay('0', 2), clampDelay('99', 2), clampDelay('', 2), clampDelay('2.3', 2)]).toEqual([3.5, 1, 30, 2, 2.5])
  })
})

describe('tra từ', () => {
  it('đọc JSON kết quả, thiếu trường phụ vẫn dùng được', () => {
    expect(parseLookup('```json\n{"meaning":"tối ưu","language":"en"}\n```')).toMatchObject({ meaning: 'tối ưu', phonetic: '' })
    expect(() => parseLookup('xin lỗi')).toThrow('sai định dạng')
  })
})

describe('tooltip', () => {
  it('chỉ dời khi tràn, dời vừa đủ vào trong khung', () => {
    expect(shiftInside(50, 150, 6, 394)).toBe(0)
    expect(shiftInside(-80, 150, 6, 394)).toBe(86)
    expect(shiftInside(300, 420, 6, 394)).toBe(-26)
    expect(shiftInside(10, 500, 6, 394)).toBe(-4)
  })
})

describe('mặc định', () => {
  it('English ⇄ English', () => {
    expect([DEFAULT_SETTINGS.language, DEFAULT_SETTINGS.outputLanguage]).toEqual(['en', 'en'])
  })
})

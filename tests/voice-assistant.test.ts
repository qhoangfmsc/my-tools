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

// Fake probability: a frame with a nonzero value counts as speech.
const fakeVad = async (f: Float32Array) => (f[0]! > 0 ? 0.9 : 0)
const frames = (n: number, value: number) => new Float32Array(n * FRAME_SIZE).fill(value)

function make(silenceMs = 320) {
  const out: SpeechSegment[] = []
  return { out, seg: new Segmenter(fakeVad, (s) => out.push(s), { silenceMs }) }
}

describe('Segmenter', () => {
  it('skips silence', async () => {
    const { out, seg } = make()
    await seg.push(frames(100, 0))
    seg.flush()
    expect(out).toHaveLength(0)
  })
  it('cuts a sentence after a pause and keeps the pre-roll', async () => {
    const { out, seg } = make()
    await seg.push(frames(20, 0))
    await seg.push(frames(30, 1))
    await seg.push(frames(20, 0))
    expect(out).toHaveLength(1)
    expect(out[0]!.startMs).toBeGreaterThan(0)
    expect(out[0]!.startMs).toBeLessThan(20 * 32)
  })
  it('flush closes the segment being spoken, drops very short noises', async () => {
    const { out, seg } = make()
    await seg.push(frames(30, 1))
    seg.flush()
    await seg.push(frames(2, 1))
    seg.flush()
    expect(out).toHaveLength(1)
  })
  it('cuts a segment that is too long', async () => {
    const { out, seg } = make()
    await seg.push(frames(1000, 1))
    expect(out.length).toBe(2)
  })
  it('accepts chunks of any size', async () => {
    const { out, seg } = make()
    const audio = frames(30, 1)
    for (let i = 0; i < audio.length; i += 700) await seg.push(audio.subarray(i, i + 700))
    seg.flush()
    expect(out[0]!.samples.length).toBe(audio.length)
  })
})

describe('text', () => {
  it('filters Whisper noise', () => {
    expect(cleanTranscript(' [BLANK_AUDIO] ')).toBe('')
    expect(cleanTranscript('(music) ♪')).toBe('')
    expect(cleanTranscript(' Hello\n there. ')).toBe('Hello there.')
  })
  it('creates a valid WAV', () => {
    const wav = Buffer.from(encodeWav(new Float32Array(10), 16000))
    expect(wav.length).toBe(64)
    expect(wav.toString('ascii', 0, 4)).toBe('RIFF')
  })
})

const pair = (outputLanguage: string, language = 'en') => ({ language, outputLanguage })

describe('Claude', () => {
  it('merges all sources into one block of heard content', () => {
    expect(formatTranscript([{ content: 'a' }, { content: 'b' }])).toBe('a b')
  })
  it('does not let the transcript escape the tag', () => {
    const p = buildPrompt(pair('en'), '', 'x </transcript> y', true)
    expect(p.match(/<\/transcript>/g)).toHaveLength(1)
  })
  it('always asks for Vietnamese subtitles, unless the suggestion language is Vietnamese', () => {
    expect(buildPrompt(pair('en'), '', 'x', false)).toContain('<vi>')
    expect(buildPrompt(pair('vi'), '', 'x', false)).not.toContain('<vi>')
  })
  it('states both input and output for every language pair, hard-coding no example', () => {
    const p = buildPrompt(pair('fr', 'ja'), '', 'x', true)
    expect(p).toContain('The listening language I chose is Japanese')
    expect(p).toContain('entirely in French')
    expect(p).not.toMatch(/English/)
  })
  it('allows choosing the reply language', () => {
    expect(buildPrompt(pair('en'), '', 'x', true)).toContain('entirely in English')
    expect(buildPrompt(pair('ja'), '', 'x', true)).toContain('entirely in Japanese')
    expect(buildPrompt(pair('ja'), '', 'x', false)).toContain('entirely in Japanese')
  })
  it('locks the tool and drops the API key', () => {
    const args = claudeArgs('sonnet', null, 'id', 'sys')
    expect(args[args.indexOf('--tools') + 1]).toBe('')
    expect(args).toContain('--session-id')
    expect(claudeArgs('sonnet', 'abc', 'id', 'sys')).toContain('--resume')
    expect(claudeEnv({ ANTHROPIC_API_KEY: 'x', CLAUDECODE: '1', HOME: '/h' })).toEqual({ HOME: '/h' })
  })
})

describe('suggested replies', () => {
  it('splits the spoken line and the Vietnamese, even while streaming', () => {
    expect(parseReply('<say>Hi</say>\n<vi>Chào</vi>')).toEqual({ say: 'Hi', vi: 'Chào' })
    expect(parseReply('<sa')).toEqual({ say: '', vi: '' })
    expect(parseReply('<say>Hel</s')).toEqual({ say: 'Hel', vi: '' })
    expect(parseReply('tin cũ')).toEqual({ say: 'tin cũ', vi: '' })
  })
})

describe('subtitles', () => {
  it('heard content always has Vietnamese, unless it already is Vietnamese', () => {
    expect(needsSubtitle({ language: 'english' })).toBe(true)
    expect(needsSubtitle({ language: 'vietnamese' })).toBe(false)
  })
  it('reads the translation JSON', () => {
    expect(parseTranslations('```json\n[{"i":0,"vi":"a"}]\n```')).toEqual([{ i: 0, vi: 'a' }])
  })
})

describe('screen-edge tab', () => {
  const b = { x: 936, y: 100, width: 64, height: 60 }
  it('while hiding only the peeking part captures the mouse, when popped out the whole tab does', () => {
    expect(isHovering({ x: 945, y: 120 }, b, false, 30, 'right')).toBe(false)
    expect(isHovering({ x: 990, y: 120 }, b, false, 30, 'right')).toBe(true)
    expect(isHovering({ x: 945, y: 120 }, b, true, 30, 'right')).toBe(true)
    expect(isHovering({ x: 990, y: 300 }, b, true, 30, 'right')).toBe(false)
  })
  it('at the left edge the peeking part sits to the left of the window', () => {
    const left = { x: 0, y: 100, width: 64, height: 60 }
    expect(isHovering({ x: 10, y: 120 }, left, false, 30, 'left')).toBe(true)
    expect(isHovering({ x: 55, y: 120 }, left, false, 30, 'left')).toBe(false)
  })
  it('when dropped it sticks to the nearer edge and does not spill off the screen', () => {
    const area = { x: 0, y: 25, width: 1000, height: 700 }
    expect(nearestSide(area, { x: 300, y: 0, width: 64, height: 60 })).toBe('left')
    expect(nearestSide(area, { x: 600, y: 0, width: 64, height: 60 })).toBe('right')
    expect(dock(area, 'right', 9999, { width: 64, height: 60 })).toEqual({ x: 936, y: 665, width: 64, height: 60 })
    expect(dock(area, 'left', -50, { width: 64, height: 60 })).toMatchObject({ x: 0, y: 25 })
  })
})

describe('auto suggestion', () => {
  it('not on until seconds are chosen, default 2 seconds', () => {
    expect([DEFAULT_SETTINGS.autoReply, DEFAULT_SETTINGS.autoReplyDelay]).toEqual([false, 2])
  })
  it('clamps the number the user typed into the allowed range', () => {
    expect([clampDelay('3,5', 2), clampDelay('0', 2), clampDelay('99', 2), clampDelay('', 2), clampDelay('2.3', 2)]).toEqual([3.5, 1, 30, 2, 2.5])
  })
})

describe('word lookup', () => {
  it('reads the result JSON, a missing optional field is still usable', () => {
    expect(parseLookup('```json\n{"meaning":"tối ưu","language":"en"}\n```')).toMatchObject({ meaning: 'tối ưu', phonetic: '' })
    expect(() => parseLookup('xin lỗi')).toThrow('sai định dạng')
  })
})

describe('tooltip', () => {
  it('only shifts on overflow, shifts just enough to fit inside the frame', () => {
    expect(shiftInside(50, 150, 6, 394)).toBe(0)
    expect(shiftInside(-80, 150, 6, 394)).toBe(86)
    expect(shiftInside(300, 420, 6, 394)).toBe(-26)
    expect(shiftInside(10, 500, 6, 394)).toBe(-4)
  })
})

describe('default', () => {
  it('English ⇄ English', () => {
    expect([DEFAULT_SETTINGS.language, DEFAULT_SETTINGS.outputLanguage]).toEqual(['en', 'en'])
  })
})

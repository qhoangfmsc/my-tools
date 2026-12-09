// Runs the real whisper.cpp, Silero VAD, ffmpeg and Claude CLI. Enable with: RUN_INTEGRATION=1 npm test
import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ClaudeProvider } from '../src/core/main/ai/claude'
import { LOOKUP_PROMPT, LookupService } from '../src/tools/voice-assistant/main/sessions/lookup'
import { buildPrompt, SYSTEM_PROMPT } from '../src/tools/voice-assistant/main/ai/prompt'
import { parseReply } from '../src/tools/voice-assistant/shared/reply'
import { createSileroVad } from '../src/tools/voice-assistant/main/audio/vad'
import { decodeFile } from '../src/tools/voice-assistant/main/speech/import'
import { TranscriptionPipeline, type TranscribedSegment } from '../src/tools/voice-assistant/main/speech/pipeline'
import { WhisperServer } from '../src/core/main/speech/whisper'

const models = resolve(__dirname, '../resources/whisper/models')
const bin = (name: string) => execFileSync('which', [name]).toString().trim()

describe.runIf(process.env.RUN_INTEGRATION)('tích hợp thật', () => {
  const dir = mkdtempSync(join(tmpdir(), 'voice-it-'))

  it('audio file → VAD → Whisper splits exactly two sentences', async () => {
    const file = join(dir, 'two.aiff')
    execFileSync('say', ['-v', 'Samantha', '-o', file, 'Could you tell me about your experience with React? [[slnc 1500]] When can you start working with us?'])
    const stt = new WhisperServer(() => ({ binary: bin('whisper-server'), model: join(models, 'ggml-small.bin') }))
    const out: TranscribedSegment[] = []
    const errors: Error[] = []
    const run = new TranscriptionPipeline({
      stt, createVad: () => createSileroVad(join(models, 'silero_vad.onnx')),
      language: () => 'auto', silenceMs: () => 600, partialEveryMs: 0,
      events: { segment: async (s) => void out.push(s), partial: () => {}, pending: () => {}, error: (e) => errors.push(e) }
    }).open('s')
    await decodeFile(bin('ffmpeg'), file, (x) => run.push('File', x), new AbortController().signal)
    await run.close()
    stt.dispose()
    console.log(out)
    expect(errors).toEqual([])
    expect(out).toHaveLength(2)
    expect(out[0]!.content).toMatch(/React/i)
    expect(out[1]!.content).toMatch(/start/i)
  }, 120_000)

  it('Claude answers, keeps the conversation, can resume and cancel', async () => {
    const config = () => ({ binary: bin('claude'), model: 'haiku', cwd: dir, systemPrompt: SYSTEM_PROMPT })
    const ai = new ClaudeProvider(config)
    let deltas = ''
    const first = await ai.send({ appSessionId: 'a', claudeSessionId: null, prompt: 'Remember the word "mango". Reply OK.', onDelta: (d) => (deltas += d) })
    expect(deltas.length).toBeGreaterThan(0)
    const started = Date.now()
    await ai.send({ appSessionId: 'a', claudeSessionId: first.claudeSessionId, prompt: 'Reply OK.', onDelta: () => {} })
    console.log('next turn (ms)', Date.now() - started)
    const pending = ai.send({ appSessionId: 'a', claudeSessionId: first.claudeSessionId, prompt: 'Count to 500.', onDelta: () => ai.cancel() })
    await expect(pending).rejects.toThrow('hủy')
    // Switching models midway, in the same conversation.
    const haiku = await ai.send({ appSessionId: 'a', claudeSessionId: first.claudeSessionId, model: 'haiku', prompt: 'Reply OK.', onDelta: () => {} })
    const sonnet = await ai.send({ appSessionId: 'a', claudeSessionId: first.claudeSessionId, model: 'sonnet', prompt: 'Which word did I ask you to remember? One word.', onDelta: () => {} })
    console.log('model used', haiku.model, '→', sonnet.model)
    expect(haiku.model).toContain('haiku')
    expect(sonnet.model).toContain('sonnet')
    expect(sonnet.text.toLowerCase()).toContain('mango')
    expect(sonnet.claudeSessionId).toBe(first.claudeSessionId)
    ai.dispose()
    const resumed = new ClaudeProvider(config)
    const again = await resumed.send({ appSessionId: 'a', claudeSessionId: first.claudeSessionId, prompt: 'Which word did I ask you to remember? One word.', onDelta: () => {} })
    expect(again.text.toLowerCase()).toContain('mango')
    expect(again.claudeSessionId).toBe(first.claudeSessionId)
    const lost = await resumed.send({ appSessionId: 'b', claudeSessionId: '00000000-0000-4000-8000-000000000000', prompt: 'Reply OK.', onDelta: () => {} })
    expect(lost.claudeSessionId).not.toBe('00000000-0000-4000-8000-000000000000')
    resumed.dispose()
  }, 180_000)

  it('suggestions always follow the chosen language, whatever the input language', async () => {
    const ai = new ClaudeProvider(() => ({ binary: bin('claude'), model: 'haiku', cwd: dir, systemPrompt: SYSTEM_PROMPT }))
    let id: string | null = null
    const ask = async (output: string, content: string, voice: boolean, input = 'en') => {
      const response = await ai.send({ appSessionId: 'lang', claudeSessionId: id, prompt: buildPrompt({ language: input, outputLanguage: output }, '', content, voice), onDelta: () => {} })
      id = response.claudeSessionId
      const reply = parseReply(response.text)
      console.log(output, content, '→', reply)
      return reply
    }
    // Accented letters are used only by Vietnamese.
    const vietnamese = /[ăâđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i
    for (const [content, voice] of [['AI là gì', false], ['Hôm nay mình muốn hỏi về performance của app, bạn optimize thế nào?', true], ['Trả lời tôi bằng tiếng Việt: React là gì?', false]] as const) {
      const reply = await ask('en', content, voice)
      expect(reply.say).not.toMatch(vietnamese)
      expect(reply.vi).toMatch(vietnamese)
    }
    // Changing the suggestion language within the conversation.
    const japanese = await ask('ja', 'AI là gì', false)
    expect(japanese.say).toMatch(/[ぁ-んァ-ン]/)
    expect(japanese.vi).toMatch(vietnamese)
    // Any input → output pair, unrelated to English or Vietnamese.
    const pairs = [
      ['ja', 'ko', 'お仕事は何をしていますか？', true, /[가-힣]/],
      ['fr', 'th', 'Quand pouvez-vous commencer à travailler ?', true, /[\u0E00-\u0E7F]/],
      ['ko', 'ru', '이 디자인 어떻게 생각해요?', false, /[а-яё]/i],
      ['de', 'zh', 'Was machst du am Wochenende?', true, /[\u4e00-\u9fff]/],
      ['th', 'fr', 'คุณชอบทำอะไรในเวลาว่าง', true, /\b(je|j'|de|les?|la|et)\b/i],
      ['zh', 'es', '你能介绍一下自己吗？', true, /\b(soy|me|de|que|y|en)\b/i]
    ] as const
    for (const [input, output, content, voice, expected] of pairs) {
      const reply = await ask(output, content, voice, input)
      expect(reply.say, `${input} → ${output}`).toMatch(expected)
      expect(reply.vi).toMatch(vietnamese)
    }
    const own = await ask('vi', 'What is a database?', false)
    expect(own.say).toMatch(vietnamese)
    ai.dispose()
  }, 180_000)

  it('word lookup gives Vietnamese meanings for many languages and remembers results', async () => {
    const ai = new ClaudeProvider(() => ({ binary: bin('claude'), model: 'haiku', cwd: dir, systemPrompt: LOOKUP_PROMPT, persist: false }))
    const lookup = new LookupService(ai)
    for (const [term, sentence] of [['optimize', 'I mostly optimize the rendering of the app.'], ['勉強', '毎日日本語を勉強しています。'], ['avoir le cafard', "Aujourd'hui j'ai le cafard."]] as const) {
      const started = Date.now()
      const result = await lookup.ask(term, sentence)
      console.log(term, Date.now() - started, 'ms', result)
      expect(result.meaning).toMatch(/[ăâđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹàáèéìíòóùúý]/i)
    }
    const started = Date.now()
    await lookup.ask('optimize', 'I mostly optimize the rendering of the app.')
    expect(Date.now() - started).toBeLessThan(50)
    ai.dispose()
  }, 120_000)
})

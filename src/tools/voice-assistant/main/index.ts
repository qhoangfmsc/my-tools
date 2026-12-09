import { ClaudeProvider, type ClaudeConfig } from '../../../core/main/ai/claude'
import { claudeBinary, claudeWorkdir, findBinary, whisperModel } from '../../../core/main/env'
import { askMicrophone } from '../../../core/main/permissions'
import { WhisperServer } from '../../../core/main/speech/whisper'
import type { MainTool, ToolContext, ToolInstance } from '../../../core/main/tools/types'
import { voiceAssistant } from '../info'
import { DEFAULT_MODEL } from '../../../core/shared/models'
import type { ShortcutAction, VoiceEvent } from '../shared/types'
import { SYSTEM_PROMPT } from './ai/prompt'
import { createSileroVad } from './audio/vad'
import { vadModel } from './env'
import { registerIpc } from './ipc'
import { messages, segments } from './repositories'
import { ChatService } from './sessions/chat'
import { LOOKUP_PROMPT, LookupService } from './sessions/lookup'
import { Recorder } from './sessions/recorder'
import { Translator, TRANSLATOR_PROMPT } from './sessions/translator'
import { createVoiceSettings } from './settings'
import { TranscriptionPipeline } from './speech/pipeline'

/** Silence this long cuts into a sentence. */
const SILENCE_MS = 600

const claude = (options: Omit<ClaudeConfig, 'binary' | 'cwd'>) =>
  new ClaudeProvider(() => ({ binary: claudeBinary(), cwd: claudeWorkdir(), ...options }))

async function activate(tool: ToolContext): Promise<ToolInstance> {
  const emit = (event: VoiceEvent) => {
    if (event.type === 'recording') tool.setActivity(event.state)
    tool.emit(event)
  }

  const settings = createVoiceSettings()
  await settings.load()
  await messages.failStale()
  void askMicrophone()

  const whisper = new WhisperServer(() => ({
    binary: findBinary('whisper-server'),
    model: whisperModel()
  }))
  const ai = claude({ model: DEFAULT_MODEL, systemPrompt: SYSTEM_PROMPT })
  const chat = new ChatService(ai, () => settings.current, emit)
  // A separate Claude process, a small model, so Vietnamese subtitles do not wait for the suggested reply.
  const translatorAi = claude({ model: 'haiku', systemPrompt: TRANSLATOR_PROMPT, persist: false, timeoutMs: 45_000 })
  const translator = new Translator(translatorAi, emit)
  const lookupAi = claude({ model: 'haiku', systemPrompt: LOOKUP_PROMPT, persist: false, timeoutMs: 30_000 })
  const lookup = new LookupService(lookupAi)
  // Declared first because the pipeline below uses it, assigned once after creation.
  // eslint-disable-next-line prefer-const
  let recorder: Recorder
  const pipeline = new TranscriptionPipeline({
    stt: whisper,
    createVad: () => createSileroVad(vadModel()),
    language: () => settings.current.language,
    silenceMs: () => SILENCE_MS,
    events: {
      async segment(s, stoppedAt) {
        try {
          const segment = await segments.add(s)
          emit({ type: 'segment', segment })
          translator.add([segment])
          recorder.heard(stoppedAt)
        } catch (error) {
          // Do not lose recognised speech when the DB fails.
          emit({ type: 'error', message: `Không lưu được transcript: "${s.content}" (${(error as Error).message.split('\n').pop()})` })
        }
      },
      partial: (sessionId, source, text) => emit({ type: 'partial', sessionId, source, text }),
      pending: (count) => emit({ type: 'pending', count }),
      error: (e) => emit({ type: 'error', message: e.message })
    }
  })
  recorder = new Recorder(pipeline, whisper, chat, () => settings.current, emit)

  // The UI holds the audio devices so it controls record / stop / send.
  const shortcut = (action: ShortcutAction, accelerator: string) =>
    ({ action, accelerator, run: () => emit({ type: 'shortcut', action }) })
  const applySettings = () => tool.setShortcuts([
    shortcut('record', settings.current.shortcutRecord),
    shortcut('send', settings.current.shortcutSend)
  ])

  registerIpc({ tool, settings, recorder, chat, translator, lookup, ai, emit, applySettings })
  applySettings()

  // Preloads the model so the first recording does not wait.
  void whisper.start().catch(() => {})
  translator.warm()

  return {
    dispose() {
      whisper.dispose()
      ai.dispose()
      translatorAi.dispose()
      lookupAi.dispose()
    }
  }
}

export const voiceAssistantMain: MainTool = { info: voiceAssistant, activate }

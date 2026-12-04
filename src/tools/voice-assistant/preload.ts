import { ipcRenderer } from 'electron'
import { call, subscribe } from '../../core/preload/bridge'
import { toolChannel } from '../../core/shared/tool'
import { voiceAssistant } from './info'
import type { VoiceApi } from './shared/api'

const channel = (name: string) => toolChannel(voiceAssistant.id, name)
const invoke = (name: string, ...args: unknown[]) => call(channel(name), ...args)

export const voiceBridge: VoiceApi = {
  sessions: {
    list: () => invoke('sessions:list'),
    create: (title) => invoke('sessions:create', title),
    open: (id) => invoke('sessions:open', id),
    rename: (id, title) => invoke('sessions:rename', id, title),
    configure: (id, patch) => invoke('sessions:configure', id, patch),
    delete: (id) => invoke('sessions:delete', id)
  },
  audio: {
    start: (sessionId) => invoke('audio:start', sessionId),
    push: (source, samples) => ipcRenderer.send(channel('audio:push'), source, samples),
    stop: () => invoke('audio:stop'),
    importFile: (sessionId) => invoke('audio:import', sessionId),
    cancelImport: () => invoke('audio:cancelImport'),
    updateSegment: (id, content) => invoke('audio:updateSegment', id, content),
    deleteSegment: (id) => invoke('audio:deleteSegment', id),
    retranslate: (id) => invoke('audio:retranslate', id)
  },
  chat: {
    sendTranscript: (sessionId) => invoke('chat:sendTranscript', sessionId),
    sendText: (sessionId, text) => invoke('chat:sendText', sessionId, text),
    retry: (messageId) => invoke('chat:retry', messageId),
    cancel: () => invoke('chat:cancel')
  },
  settings: {
    get: () => invoke('settings:get'),
    update: (patch) => invoke('settings:update', patch),
    models: () => invoke('settings:models')
  },
  lookup: {
    warm: () => invoke('lookup:warm'),
    ask: (term, sentence) => invoke('lookup:ask', term, sentence),
    showSystem: () => invoke('lookup:system'),
    openDictionaryApp: () => invoke('lookup:openDictionary')
  },
  diagnostics: { run: () => invoke('diagnostics:run') },
  onEvent: (listener) => subscribe(channel('event'), listener)
}

import { call } from '../../core/preload/bridge'
import { toolChannel } from '../../core/shared/tool'
import { aptis } from './info'
import type { AptisApi } from './shared/api'

const invoke = (name: string, ...args: unknown[]) => call(toolChannel(aptis.id, name), ...args)

export const aptisBridge: AptisApi = {
  progress: {
    get: () => invoke('progress:get'),
    act: (action) => invoke('progress:act', action)
  },
  ai: {
    grade: (input) => invoke('ai:grade', input),
    review: (input) => invoke('ai:review', input),
    practice: (input) => invoke('ai:practice', input),
    chat: (input) => invoke('ai:chat', input),
    paper: (skill) => invoke('ai:paper', skill),
    papers: () => invoke('ai:papers')
  },
  speech: {
    allow: () => invoke('speech:allow'),
    transcribe: (samples) => invoke('speech:transcribe', samples)
  }
}

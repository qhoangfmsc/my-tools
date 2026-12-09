import { toolInvoke } from '../../core/preload/bridge'
import { aptis } from './info'
import type { AptisApi } from './shared/api'

const invoke = toolInvoke(aptis.id)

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
    transcribe: (samples) => invoke('speech:transcribe', samples)
  }
}

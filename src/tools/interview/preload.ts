import { call } from '../../core/preload/bridge'
import { toolChannel } from '../../core/shared/tool'
import { interview } from './info'
import type { InterviewApi } from './shared/api'

const invoke = (name: string, ...args: unknown[]) => call(toolChannel(interview.id, name), ...args)

export const interviewBridge: InterviewApi = {
  cvs: {
    list: () => invoke('cvs:list'),
    upload: () => invoke('cvs:upload'),
    select: (id, selected) => invoke('cvs:select', id, selected),
    preview: (id) => invoke('cvs:preview', id),
    delete: (id) => invoke('cvs:delete', id)
  },
  jobs: {
    list: () => invoke('jobs:list'),
    analyze: (jd) => invoke('jobs:analyze', jd),
    reanalyze: (id) => invoke('jobs:reanalyze', id),
    delete: (id) => invoke('jobs:delete', id)
  },
  topics: {
    list: () => invoke('topics:list'),
    add: (name, group) => invoke('topics:add', name, group),
    delete: (id) => invoke('topics:delete', id)
  },
  questions: {
    list: () => invoke('questions:list'),
    generate: (topicId, level, jobId) => invoke('questions:generate', topicId, level, jobId),
    add: (input) => invoke('questions:add', input),
    star: (id, starred) => invoke('questions:star', id, starred),
    delete: (id) => invoke('questions:delete', id)
  },
  notes: {
    list: () => invoke('notes:list'),
    save: (id, content) => invoke('notes:save', id, content),
    delete: (id) => invoke('notes:delete', id),
    toQuestions: (id) => invoke('notes:toQuestions', id)
  },
  settings: {
    get: () => invoke('settings:get'),
    update: (patch) => invoke('settings:update', patch)
  }
}

import { subscribe, toolInvoke } from '../../core/preload/bridge'
import { toolChannel } from '../../core/shared/tool'
import { jobSearch } from './info'
import type { JobSearchApi } from './shared/api'

const invoke = toolInvoke(jobSearch.id)

export const jobSearchBridge: JobSearchApi = {
  cvs: {
    list: () => invoke('cvs:list'),
    upload: () => invoke('cvs:upload'),
    select: (id, selected) => invoke('cvs:select', id, selected),
    preview: (id) => invoke('cvs:preview', id),
    delete: (id) => invoke('cvs:delete', id)
  },
  search: {
    get: () => invoke('search:get'),
    update: (patch) => invoke('search:update', patch),
    run: () => invoke('search:run')
  },
  browser: {
    signedIn: (site) => invoke('browser:signed-in', site),
    open: (site, keyword, signIn) => invoke('browser:open', site, keyword, signIn),
    openPost: (id) => invoke('browser:open-post', id),
    onEvent: (listener) => subscribe(toolChannel(jobSearch.id, 'event'), listener)
  },
  mail: {
    get: () => invoke('mail:get'),
    connect: (client) => invoke('mail:connect', client),
    cancel: () => invoke('mail:cancel'),
    disconnect: () => invoke('mail:disconnect')
  },
  posts: {
    list: () => invoke('posts:list'),
    seen: (id) => invoke('posts:seen', id),
    star: (id, starred) => invoke('posts:star', id, starred),
    stage: (id, stage) => invoke('posts:stage', id, stage),
    analyze: (id) => invoke('posts:analyze', id),
    track: (reportId) => invoke('posts:track', reportId)
  },
  reports: {
    list: () => invoke('reports:list'),
    analyze: (jd) => invoke('reports:analyze', jd),
    reanalyze: (id) => invoke('reports:reanalyze', id),
    delete: (id) => invoke('reports:delete', id)
  },
  topics: {
    list: () => invoke('topics:list'),
    add: (name, group) => invoke('topics:add', name, group),
    delete: (id) => invoke('topics:delete', id)
  },
  questions: {
    list: () => invoke('questions:list'),
    generate: (topicId, level, reportId) => invoke('questions:generate', topicId, level, reportId),
    add: (input) => invoke('questions:add', input),
    star: (id, starred) => invoke('questions:star', id, starred),
    delete: (id) => invoke('questions:delete', id)
  },
  notes: {
    list: () => invoke('notes:list'),
    save: (id, content, postId) => invoke('notes:save', id, content, postId),
    delete: (id) => invoke('notes:delete', id),
    toQuestions: (id) => invoke('notes:toQuestions', id)
  },
  settings: {
    get: () => invoke('settings:get'),
    update: (patch) => invoke('settings:update', patch)
  }
}

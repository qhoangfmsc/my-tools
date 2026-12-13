import type { ClaudeModel } from '../../../core/shared/models'

type ToolStatus = 'running' | 'done' | 'error' | 'denied'

/** One piece of a message, in order. */
export type Block =
  | { type: 'text'; text: string }
  /**
   * A picture the user sent: a small JPEG data URL for the history, and the file name of the sharp copy (see `main/pictures.ts`;
   * missing on messages sent by an older version).
   */
  | { type: 'image'; thumb: string; file?: string }
  /** A file the user attached: Claude gets its path and may read it. */
  | { type: 'file'; path: string }
  /** `change` is what a file tool writes (shown as removed and added lines, like the terminal); `output` what came back. */
  | { type: 'tool'; id: string; name: string; input: string; status: ToolStatus; output?: string; change?: Change; task?: TaskStep }
  /** Claude's reasoning before it answers, shown folded. */
  | { type: 'thinking'; text: string }
  /** A line from the CLI itself, not Claude: "context compacted", a command's output. */
  | { type: 'notice'; text: string }

/**
 * The text a file tool replaces: one entry per replacement; a new file has `old: ''`. `line` is where `old` starts in the file
 * (a few unchanged lines around the edit are included, as in the terminal), when the file could be read.
 */
export interface Change {
  path: string
  edits: { old: string; new: string; line?: number }[]
}

/** What a task tool (TaskCreate, TaskUpdate) did to Claude's to-do list; the new task's id comes back in the tool's output. */
interface TaskStep {
  id?: string
  subject?: string
  status?: string
}

/** Tokens and cost of one reply. `cost` is in USD at API prices (on a subscription it is what it would have cost). */
export interface Usage {
  cost: number
  output: number
  /** Tokens in the conversation after this reply, out of `window`. */
  context: number
  window: number
}

export type MessageStatus = 'streaming' | 'done' | 'error' | 'cancelled'

export interface Message {
  id: string
  chatId: string
  role: 'user' | 'assistant'
  blocks: Block[]
  status: MessageStatus
  error: string | null
  model: string | null
  usage: Usage | null
  createdAt: string
}

export interface Chat {
  id: string
  title: string
  model: ClaudeModel
  pinned: boolean
  preview: string
  /** What Claude may edit in Our World's own source: `''` (plain chat), `'app'` (the whole app) or a mini app id. */
  focus: string
  /** Claude has a saved conversation for this chat (needed to hand it to Claude Desktop or Remote Control). */
  resumable: boolean
  /** The chat continues in a background Remote Control session (claude.ai/code, phone); the app does not send meanwhile. */
  remote: Remote | null
  /** Tool names the user allowed for the rest of this chat (the "always" answer), or command patterns like `Bash(npm run *)`. */
  allowed: string[]
  createdAt: string
  updatedAt: string
}

export interface Remote {
  /** Background session id (`claude stop <id>`). */
  id: string
  /** claude.ai link to the session, when it was found. */
  url: string | null
}

/** Claude asks before using a tool; the user answers in the conversation. */
export interface Permission {
  id: string
  chatId: string
  tool: string
  input: string
  /** Claude asks the user to choose (AskUserQuestion) instead of asking for permission. */
  questions?: Question[]
}

export interface Question {
  question: string
  header: string
  options: { label: string; description: string }[]
  multiSelect: boolean
}

export type Answer = 'allow' | 'always' | 'deny'

/** More to an answer: the command pattern to always allow, or the choices for Claude's questions (question → labels, comma-joined). */
export interface AnswerExtra {
  pattern?: string
  answers?: Record<string, string>
}

/** A slash command the CLI offers (built-in, skill or custom). */
export interface Command {
  name: string
  description: string
  hint: string
}

/** Built-in tool groups the user can switch on. */
export interface ToolSwitches {
  /** WebSearch, WebFetch. */
  web: boolean
  /** Read, Glob, Grep. */
  read: boolean
  /** Write, Edit. */
  write: boolean
}

export interface Settings {
  model: ClaudeModel
  tools: ToolSwitches
  /** Tool names that never ask (for every chat). */
  autoAllow: string[]
  /** Claude's working folder; empty means the app's own folder (`assistant-files` in the data folder). */
  workdir: string
  /** Standing instructions added to every chat (written by the user). */
  instructions: string
  /** MCP servers as JSON (`{"mcpServers": {…}}` or just the inner object), like Claude Desktop's config; empty for none. */
  mcp: string
  /**
   * Auto (the Auto/Manual button by Send): Claude uses its tools from start to end without asking (its own questions still wait
   * for the user); Manual asks before each one. Code mode in Auto also runs the CLI's auto permission mode and may open a test
   * copy of the app to look. Stored under its first name.
   */
  fullAccess: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  model: 'sonnet',
  tools: { web: true, read: true, write: false },
  autoAllow: [],
  workdir: '',
  instructions: '',
  mcp: '',
  fullAccess: false
}

/**
 * A picture sent with a message: `data` (base64) goes to Claude; `view` is a larger JPEG kept for zooming, only when the
 * original has more detail than `data`; `thumb` shows in the history.
 */
export interface Picture {
  mediaType: 'image/jpeg' | 'image/png'
  data: string
  thumb: string
  view?: string
}

export interface Draft {
  text: string
  pictures: Picture[]
  files: string[]
}

/** A failed reply the user asked to run again by itself once it can (see `main/retry.ts`). */
export interface Retry {
  chatId: string
  /** A plan limit stopped it: the usage is looked at before sending. */
  limit: boolean
  /** Failed tries that were not about a limit. */
  tries: number
  /** ISO time of the next try. */
  nextAt: string
  /** Why it is still waiting, for the user; empty before the first try. */
  note: string
}

export type AssistantEvent =
  | { type: 'retries'; retries: Retry[] }
  | { type: 'message'; message: Message }
  | { type: 'chats' }
  | { type: 'permission'; permission: Permission }
  | { type: 'permission-done'; id: string }
  | { type: 'busy'; chatId: string; busy: boolean }

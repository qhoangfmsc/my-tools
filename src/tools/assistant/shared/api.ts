import type { Answer, AnswerExtra, AssistantEvent, Chat, Command, Draft, Message, Permission, Settings } from './types'

export interface AssistantApi {
  chats: {
    list(): Promise<Chat[]>
    /** `focus`: what Claude may edit in Our Globe's source (see `Chat.focus`). */
    create(focus: string): Promise<Chat>
    rename(id: string, title: string): Promise<Chat>
    pin(id: string, pinned: boolean): Promise<Chat>
    setModel(id: string, model: string): Promise<Chat>
    setFocus(id: string, focus: string): Promise<Chat>
    remove(id: string): Promise<void>
    /** Opens this chat's conversation in Claude Desktop. */
    toDesktop(id: string): Promise<void>
    /** Turns Remote Control on (continue on claude.ai/code or the phone) or off (back to the app). */
    remote(id: string, on: boolean): Promise<Chat>
    /** The folder this chat's Claude session runs in, and whether Claude Code trusts it (Remote Control needs that). */
    trust(id: string): Promise<{ folder: string; trusted: boolean }>
    /** Marks that folder trusted, as Claude Code's own trust prompt does. */
    trustFolder(id: string): Promise<void>
    messages(id: string): Promise<Message[]>
  }
  /** Sends a message; the reply streams in as `message` events. */
  send(chatId: string, draft: Draft): Promise<void>
  /** Stops the reply being written in this chat. */
  stop(chatId: string): Promise<void>
  /** Questions Claude is waiting on, and the chats still writing a reply. */
  pending(): Promise<{ permissions: Permission[]; busy: string[] }>
  /** `extra`: the command pattern for "always", or the choices for Claude's questions. */
  answer(permissionId: string, answer: Answer, extra?: AnswerExtra): Promise<void>
  /** Slash commands for a chat with this focus (built-ins, skills, custom commands). */
  commands(focus: string): Promise<Command[]>
  settings: {
    get(): Promise<Settings>
    update(patch: Partial<Settings>): Promise<Settings>
    /** Chooses the working folder with the system dialog; null if cancelled. */
    pickFolder(): Promise<Settings | null>
    /** Opens the working folder in Finder / Explorer. */
    openFolder(): Promise<void>
    /** Where the working folder is when the setting is empty. */
    defaultFolder(): Promise<string>
  }
  desktop: {
    /** Whether Claude Desktop is installed on this machine. */
    installed(): Promise<boolean>
    open(): Promise<void>
  }
  /** Our Globe's source folder (where code mode works), or null when it is not on this machine. */
  project(): Promise<string | null>
  /** Path of a dropped or chosen file (Electron hides it from the page). */
  pathOf(file: File): string
  onEvent(listener: (event: AssistantEvent) => void): () => void
}

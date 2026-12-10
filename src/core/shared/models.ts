export const CLAUDE_MODELS = [
  { id: 'haiku', label: 'Haiku' },
  { id: 'sonnet', label: 'Sonnet' },
  { id: 'opus', label: 'Opus' }
] as const

export type ClaudeModel = (typeof CLAUDE_MODELS)[number]['id']

export const DEFAULT_MODEL: ClaudeModel = 'haiku'

export const modelLabel = (id: string | null) => CLAUDE_MODELS.find((m) => m.id === id)?.label ?? id ?? ''

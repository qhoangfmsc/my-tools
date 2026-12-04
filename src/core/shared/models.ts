export const CLAUDE_MODELS = [
  { id: 'haiku', label: 'Haiku', hint: 'Nhanh nhất' },
  { id: 'sonnet', label: 'Sonnet', hint: 'Cân bằng' },
  { id: 'opus', label: 'Opus', hint: 'Kỹ nhất' }
] as const

export type ClaudeModel = (typeof CLAUDE_MODELS)[number]['id']

export const DEFAULT_MODEL: ClaudeModel = 'haiku'

export const modelLabel = (id: string | null) => CLAUDE_MODELS.find((m) => m.id === id)?.label ?? id ?? ''

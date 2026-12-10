/** A tool's info, shared by main and the UI. */
export interface ToolInfo {
  /** Used as the IPC channel prefix and settings key: lowercase letters and hyphens only. */
  id: string
  name: string
  description: string
  /** Desired window size while in this tool (normal window mode only); leaving the tool restores the old size. Left undeclared it stays unchanged. */
  windowSize?: { width: number; height: number }
  /** What this tool notifies about (text shown to the user, in Vietnamese); opening the tool then offers to turn on device notifications. */
  notices?: string
}

export const toolChannel = (toolId: string, name: string) => `tool:${toolId}:${name}`

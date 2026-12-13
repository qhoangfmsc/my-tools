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
  /**
   * The tool also offers a side panel docked to the right of every screen (like an IDE's chat pane), toggled by a button in the
   * top bar and by ⌘/Ctrl + `key`. Its UI is `ToolModule.Panel`. Text is shown to the user (Vietnamese).
   */
  panel?: { title: string; hint: string; key: string }
  /**
   * The tool also offers a button in every screen's top bar that opens a small card under it (controls of something running,
   * like a player). Its UI is `ToolModule.dropdown`. Text is shown to the user (Vietnamese).
   */
  dropdown?: { title: string; hint: string }
  /** The tool shows something over the app once it is open and unlocked (`ToolModule.Startup`), so it is loaded at launch. */
  startup?: boolean
}

export const toolChannel = (toolId: string, name: string) => `tool:${toolId}:${name}`

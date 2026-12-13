import type { ComponentType } from 'react'
import type { ToolInfo } from '../shared/tool'

export interface ToolModule {
  /** The tool's whole screen; it places <AppHeader> at the top itself. */
  Screen: ComponentType
  /** Runs once the first time the tool opens, after the background part is ready. */
  start(): Promise<void>
  /** Esc key: returns true if the tool handled it itself (e.g. going back to the previous screen). */
  escape?(): boolean
  /** The side panel declared by `ToolInfo.panel`: fills the docked pane on the right, below the pane's own top edge. */
  Panel?: ComponentType
  /** The card declared by `ToolInfo.dropdown`, and an optional mark drawn over its button. */
  dropdown?: { Content: ComponentType<{ close(): void }>; Badge?: ComponentType }
  /** Drawn over the app's screen when `ToolInfo.startup` is set; it decides itself when to show anything. */
  Startup?: ComponentType
}

export interface RendererTool {
  info: ToolInfo
  /** URL of the icon image shown on Home. */
  icon: string
  /** Loads the UI on demand. */
  load(): Promise<ToolModule>
}

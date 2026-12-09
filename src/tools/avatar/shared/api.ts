import type { AvatarSettings, AvatarState, Expression } from './types'

export interface AvatarApi {
  get(): Promise<AvatarState>
  update(patch: Partial<AvatarSettings>): Promise<void>
  express(expression: Expression): Promise<void>
  setOpen(open: boolean): Promise<void>
  /** Makes both the preview frame and the character window act one preview step; null to stop. */
  demo(step: number | null): Promise<void>
  onState(listener: (state: AvatarState) => void): () => void
}

// The character window: this is the picture OBS captures as a webcam.
import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { AvatarState } from '../shared/types'
import { Character } from './Character'
import { useMic } from './useMic'

declare global {
  interface Window {
    avatarStage: { onState(listener: (state: AvatarState) => void): void }
  }
}

function Stage() {
  const [state, setState] = useState<AvatarState | null>(null)
  useEffect(() => window.avatarStage.onState(setState), [])
  const { level } = useMic(state?.settings.deviceId ?? '', !!state)
  if (!state) return null
  return <Character settings={state.settings} expression={state.expression} demo={state.demo} level={level} />
}

createRoot(document.getElementById('root')!).render(<Stage />)

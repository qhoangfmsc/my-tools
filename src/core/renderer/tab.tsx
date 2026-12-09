import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { EdgeApi, EdgeState } from '../shared/edge'
import { BrandMark } from './components/BrandMark'
import './styles/tab.css'

declare global {
  interface Window {
    edge: EdgeApi
  }
}

function EdgeButton() {
  const [{ out, side, dragging, activity }, setState] = useState<EdgeState>({ out: false, side: 'right', dragging: false, activity: 'idle' })
  useEffect(() => window.edge.onState(setState), [])
  return (
    <button type="button" aria-label="Mở lại Our Globe" title={dragging ? undefined : 'Bấm để mở, kéo để dời chỗ'}
      className={`edge edge-${side} ${out ? 'edge-out' : ''} ${dragging ? 'edge-drag' : ''}`}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        // Hold the pointer so the release is still received even while the window follows the mouse.
        e.currentTarget.setPointerCapture(e.pointerId)
        window.edge.press()
      }}
      onPointerUp={() => window.edge.release()}
      onLostPointerCapture={() => window.edge.release()}>
      <BrandMark size={38} />
      {activity !== 'idle' && <span className={`dot ${activity === 'recording' ? 'dot-live' : ''}`} />}
    </button>
  )
}

createRoot(document.getElementById('root')!).render(<EdgeButton />)

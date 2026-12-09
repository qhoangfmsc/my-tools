import { useEffect, useRef, useState } from 'react'
import { useVoice } from '../../store'

/** Context specific to the listening session that is open. */
export function SessionSetup() {
  const { sessions, currentId, configureSession } = useVoice()
  const session = sessions.find((s) => s.id === currentId)
  const [context, setContext] = useState(session?.context ?? '')
  const draft = useRef({ id: currentId, context, saved: session?.context ?? '' })
  draft.current = { id: currentId, context, saved: session?.context ?? '' }

  useEffect(() => setContext(session?.context ?? ''), [session?.id, session?.context])
  const save = () => {
    const { id, context: value, saved } = draft.current
    if (id && value !== saved) void configureSession(id, { context: value })
  }
  // Closing the panel with a shortcut does not let the input blur in time, so also save on unmount.
  useEffect(() => save, [])

  if (!session) return null
  return (
    <div className="space-y-2 text-left">
      <textarea rows={3} maxLength={4000} className="field w-full resize-none text-[12px]" aria-label="Bối cảnh cuộc trò chuyện"
        placeholder="Bối cảnh: bạn là ai, đang nói chuyện gì, muốn đáp kiểu nào…"
        value={context} onChange={(e) => setContext(e.target.value)} onBlur={save} />
    </div>
  )
}

import { useEffect } from 'react'
import { core } from './api'
import { ErrorToast } from './components/ErrorToast'
import { useCore } from './store'
import { CoreSettingsView } from './views/CoreSettings'
import { Home } from './views/Home'

export function App() {
  const { screen, modules, errors, dismiss, init } = useCore()
  const wide = useCore((s) => s.settings.windowMode === 'window')
  useEffect(() => {
    const off = core.onEvent((e) => useCore.getState().handle(e))
    void init()
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.isComposing) return
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return e.target.blur()
      const { screen, modules, settings, go } = useCore.getState()
      if (screen.name === 'tool' && modules[screen.id]?.escape?.()) return
      if (screen.name === 'settings') go({ name: 'home' })
      // Cửa sổ thường không ẩn bằng Esc.
      else if (settings.windowMode === 'overlay') void core.window.hide()
    }
    window.addEventListener('keydown', key)
    return () => {
      off()
      window.removeEventListener('keydown', key)
    }
  }, [])
  const Tool = screen.name === 'tool' ? modules[screen.id]?.Screen : undefined
  return (
    <main className={`phone ${wide ? 'wide' : ''}`}>
      {Tool ? <Tool /> : screen.name === 'settings' ? <CoreSettingsView /> : <Home />}
      {errors.length > 0 && (
        <div className="absolute inset-x-3 top-14 z-40 space-y-1.5">
          {errors.map((error, i) => <ErrorToast key={error} message={error} onClose={() => dismiss(i)} />)}
        </div>
      )}
    </main>
  )
}

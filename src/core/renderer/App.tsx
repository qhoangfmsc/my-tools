import { useEffect } from 'react'
import { core } from './api'
import { Flight } from './components/Flight'
import { ClaudeHelp } from './components/ClaudeHelp'
import { ErrorToast } from './components/ErrorToast'
import { NoticeStack } from './notice/NoticeStack'
import { ScreenGuard } from './components/ScreenGuard'
import { Startup } from './components/Startup'
import { ToolScreen, useKeepSession } from './components/LockGate'
import { UnlockPopup } from './components/LockForms'
import { AppHeader } from './components/AppHeader'
import { panelTools, SidePanel } from './components/SidePanel'
import { APP_LOCK, isLocked } from '../shared/lock'
import { rendererTools } from '../../tools/renderer'
import { useCore } from './store'
import { CoreSettingsView } from './views/CoreSettings'
import { Home } from './views/Home'

export function App() {
  const { screen, errors, dismiss, init, opening, places, claudeNeed, unlocking } = useCore()
  const destination = rendererTools.find((t) => t.info.id === opening)
  const wide = useCore((s) => s.settings.windowMode === 'window')
  // The panel hides while its own tool is on screen (the tool's screen already shows the same thing) and comes back on leaving.
  const panel = useCore((s) => (s.screen.name === 'tool' && s.screen.id === s.settings.sidePanel ? null : s.settings.sidePanel))
  const frozen = useCore((s) => s.frozen)
  const appLocked = useCore((s) => isLocked(s.lock, APP_LOCK))
  useKeepSession(APP_LOCK, useCore((s) => APP_LOCK in s.lock.tools) && !appLocked)
  // A tool needing a wider window enlarges it on entry and restores the old size on exit.
  const size = rendererTools.find((t) => screen.name === 'tool' && t.info.id === screen.id)?.info.windowSize
  useEffect(() => {
    void core.window.fit(size ?? null).catch(() => {})
  }, [size?.width, size?.height])
  useEffect(() => {
    const off = core.onEvent((e) => useCore.getState().handle(e))
    void init()
    const key = (e: KeyboardEvent) => {
      // Behind the app's lock only Esc still works, to put an overlay away.
      if (isLocked(useCore.getState().lock, APP_LOCK)) {
        if (e.key === 'Escape' && useCore.getState().settings.windowMode === 'overlay') void core.window.hide()
        return
      }
      // ⌘/Ctrl + a panel's key opens or closes that side panel from any screen, even while typing.
      const toggled = (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && panelTools.find((t) => t.info.panel!.key === e.key.toLowerCase())
      if (toggled) {
        e.preventDefault()
        const here = useCore.getState().screen
        if (here.name !== 'tool' || here.id !== toggled.info.id) void useCore.getState().togglePanel(toggled.info.id)
        return
      }
      if (e.key !== 'Escape' || e.isComposing) return
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return e.target.blur()
      if (useCore.getState().unlocking) return useCore.setState({ unlocking: null })
      const { screen, modules, settings, go } = useCore.getState()
      if (screen.name === 'tool' && !isLocked(useCore.getState().lock, screen.id) && modules[screen.id]?.escape?.()) return
      if (screen.name === 'settings') go({ name: 'home' })
      // A normal window does not hide on Esc.
      else if (settings.windowMode === 'overlay') void core.window.hide()
    }
    window.addEventListener('keydown', key)
    return () => {
      off()
      window.removeEventListener('keydown', key)
    }
  }, [])
  return (
    <div className="app-frame">
    {appLocked && (
      <main className={`phone min-w-0 flex-1 ${wide ? 'wide' : ''}`}>
        <AppHeader title="Our World" locked />
        <div className="sheet mx-auto w-full max-w-[920px]" />
        <UnlockPopup id={APP_LOCK} />
      </main>
    )}
    {/* Only hidden, so half-typed text and running work stay intact. */}
    <div className={appLocked ? 'hidden' : 'contents'}>
    <main className={`phone min-w-0 ${frozen ? 'shrink-0' : 'flex-1'} ${wide ? 'wide' : ''}`} style={frozen ? { width: frozen } : undefined}>
      <ScreenGuard key={screen.name === 'tool' ? screen.id : screen.name} label={screen.name === 'tool' ? screen.id : screen.name} home={screen.name !== 'home'}>
        {screen.name === 'tool' ? <ToolScreen id={screen.id} /> : screen.name === 'settings' ? <CoreSettingsView /> : <Home />}
      </ScreenGuard>
      <ScreenGuard label="startup"><Startup /></ScreenGuard>
      {unlocking && <UnlockPopup key={unlocking} id={unlocking} onClose={() => useCore.setState({ unlocking: null })} />}
      {opening && <Flight name={destination?.info.name ?? 'app'} place={places[opening]} icon={destination?.icon} />}
      <NoticeStack className="absolute top-16 right-3 w-[300px] max-w-[calc(100%-1.5rem)]" />
      {(errors.length > 0 || claudeNeed) && (
        <div className="absolute inset-x-3 top-14 z-40 space-y-1.5">
          {claudeNeed && <ClaudeHelp need={claudeNeed} />}
          {errors.map((error, i) => <ErrorToast key={error} message={error} onClose={() => dismiss(i)} />)}
        </div>
      )}
    </main>
    {panel && <ScreenGuard key={panel} label={`panel ${panel}`}><SidePanel id={panel} /></ScreenGuard>}
    </div>
    </div>
  )
}

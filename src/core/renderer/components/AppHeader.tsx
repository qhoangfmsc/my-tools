import { ArrowLeft, Lock, Maximize2, Minus, PictureInPicture2, Settings2, type LucideIcon } from 'lucide-react'
import { useEffect } from 'react'
import { APP_LOCK, isLocked } from '../../shared/lock'
import { core } from '../api'
import { useCore } from '../store'
import { BrandMark } from './BrandMark'
import { DropdownButtons } from './HeaderDropdowns'
import { ModeSwitch } from './ModeSwitch'
import { PanelButtons } from './SidePanel'
import { IconButton } from './ui/IconButton'
import { Tooltip } from './ui/Tooltip'
import { UpdateBanner } from './UpdateBanner'

export interface HeaderTab {
  id: string
  label: string
  hint: string
  icon: LucideIcon
}

type Props = {
  /** The app's own lock screen: only moving and hiding the window, nothing that leads inside. */
  locked?: boolean
} & (
  /** Tool screens: the tool's own inner menu; leave empty if the tool has a single screen. */
  | { tabs: HeaderTab[]; current: string; onSelect: (id: string) => void; title?: never }
  /** Screen of the app itself (Dashboard, general settings): just a title. */
  | { title: string; tabs?: never; current?: never; onSelect?: never }
)

/**
 * The top bar. The app's part (Dashboard logo on the left, mode and hide on the right) is kept entirely apart from
 * the tool's own inner menu in the middle.
 */
export function AppHeader({ tabs, current, onSelect, title, locked }: Props) {
  const { screen, settings, updateSettings, go, back, leaveTab, showTab, lock } = useCore()
  const canGoBack = useCore((s) => s.screen.name !== 'home' || s.trail.length > 0 || !!s.unlocking)
  useEffect(() => {
    if (current !== undefined) showTab(current)
  }, [current])
  const choose = (id: string) => {
    if (id !== current) leaveTab(current!, onSelect!)
    onSelect!(id)
  }
  const lockable = screen.name === 'tool' && screen.id in lock.tools && !isLocked(lock, screen.id) ? screen.id : null
  // Inside a locked tool the button closes that tool, anywhere else the whole app.
  const lockNow = locked ? null : lockable ?? (APP_LOCK in lock.tools ? APP_LOCK : null)
  const wide = settings.windowMode === 'window'
  return (
    <>
      <header className="app-header drag relative z-30 grid grid-cols-[1fr_auto_1fr] items-center">
        {/* The left of a large window leaves room for the three macOS buttons. */}
        <div className={`flex items-center gap-1 ${wide ? 'pl-[72px]' : ''}`}>
          {!locked && <IconButton icon={ArrowLeft} size={16} side="bottom" align="left" disabled={!canGoBack} tip={{ title: 'Quay lại' }} onClick={back} />}
          {!locked && <Tooltip side="bottom" align="left" tip={{ title: 'Về nhà', hint: 'Chọn app muốn bay tới' }}>
            <button type="button" aria-label="Về nhà" onClick={() => go({ name: 'home' })}
              className="grid size-9 cursor-pointer place-items-center transition active:scale-95">
              <BrandMark size={32} />
            </button>
          </Tooltip>}
        </div>
        {tabs ? tabs.length === 0 ? <span /> : (
          <nav className="card flex rounded-full p-1">
            {tabs.map(({ id, icon: Icon, label, hint }) => (
              <Tooltip key={id} side="bottom" tip={{ title: label, hint }}>
                <button type="button" aria-label={label} aria-pressed={current === id} className={`tab ${current === id ? 'tab-on' : ''}`} onClick={() => choose(id)}>
                  <Icon size={16} />
                  {current === id && label}
                </button>
              </Tooltip>
            ))}
          </nav>
        ) : (
          <p className="flex h-11 items-center px-2 text-[13px] font-semibold">{title}</p>
        )}
        <div className="flex justify-end gap-1">
          {!locked && <ModeSwitch />}
          {!locked && <PanelButtons />}
          {!locked && <DropdownButtons />}
          {lockNow && (
            <IconButton icon={Lock} size={16} side="bottom" align="right" tip={{ title: 'Khoá ngay', hint: lockNow === APP_LOCK ? 'Khoá cả Our World' : 'Khoá riêng app này' }}
              onClick={() => void core.lock.lockNow(lockNow).then((state) => useCore.setState({ lock: state }))} />
          )}
          {!tabs && !locked && (
            <IconButton icon={Settings2} size={16} side="bottom" align="right" className={screen.name === 'settings' ? 'ib-dark' : ''}
              tip={{ title: 'Cài đặt chung', hint: 'Phím tắt của app, tình trạng hệ thống, phiên bản' }}
              onClick={() => go({ name: 'settings' })} />
          )}
          <IconButton icon={wide ? PictureInPicture2 : Maximize2} size={16} side="bottom" align="right"
            tip={wide
              ? { title: 'Chuyển sang overlay', hint: 'Khung nhỏ luôn nổi trên các app khác' }
              : { title: 'Về cửa sổ thường', hint: 'Phóng to, toàn màn hình, không đè app khác' }}
            onClick={() => updateSettings({ windowMode: wide ? 'overlay' : 'window' })} />
          {!wide && (
            <IconButton icon={Minus} side="bottom" align="right" tip={{ title: 'Ẩn overlay', hint: 'Nép vào mép màn hình, việc đang chạy vẫn tiếp tục', keys: settings.shortcutToggle }}
              onClick={() => core.window.hide()} />
          )}
        </div>
      </header>
      {!locked && <UpdateBanner />}
    </>
  )
}

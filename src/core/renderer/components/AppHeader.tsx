import { Lock, Maximize2, Minus, PictureInPicture2, Settings2, type LucideIcon } from 'lucide-react'
import { isLocked } from '../../shared/lock'
import { core } from '../api'
import { useCore } from '../store'
import { BrandMark } from './BrandMark'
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

type Props =
  /** Tool screens: the tool's own inner menu; leave empty if the tool has a single screen. */
  | { tabs: HeaderTab[]; current: string; onSelect: (id: string) => void; title?: never }
  /** Screen of the app itself (Dashboard, general settings): just a title. */
  | { title: string; tabs?: never; current?: never; onSelect?: never }

/**
 * The top bar. The app's part (Dashboard logo on the left, mode and hide on the right) is kept entirely apart from
 * the tool's own inner menu in the middle.
 */
export function AppHeader({ tabs, current, onSelect, title }: Props) {
  const { screen, settings, updateSettings, go, lock } = useCore()
  const lockable = screen.name === 'tool' && screen.id in lock.tools && !isLocked(lock, screen.id) ? screen.id : null
  const wide = settings.windowMode === 'window'
  return (
    <>
      <header className="drag relative z-30 grid grid-cols-[1fr_auto_1fr] items-center">
        {/* The left of a large window leaves room for the three macOS buttons. */}
        <div className={`flex ${wide ? 'pl-[72px]' : ''}`}>
          <Tooltip side="bottom" align="left" tip={{ title: 'Về nhà', hint: 'Chọn app muốn bay tới' }}>
            <button type="button" aria-label="Về nhà" onClick={() => go({ name: 'home' })}
              className="grid size-9 cursor-pointer place-items-center transition active:scale-95">
              <BrandMark size={32} />
            </button>
          </Tooltip>
        </div>
        {tabs ? tabs.length === 0 ? <span /> : (
          <nav className="card flex rounded-full p-1">
            {tabs.map(({ id, icon: Icon, label, hint }) => (
              <Tooltip key={id} side="bottom" tip={{ title: label, hint }}>
                <button type="button" aria-label={label} aria-pressed={current === id} className={`tab ${current === id ? 'tab-on' : ''}`} onClick={() => onSelect(id)}>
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
          <ModeSwitch />
          <PanelButtons />
          {lockable && (
            <IconButton icon={Lock} size={16} side="bottom" align="right" tip={{ title: 'Khoá ngay', hint: 'Lần sau phải nhập mật khẩu' }}
              onClick={() => void core.lock.lockNow(lockable).then((state) => useCore.setState({ lock: state }))} />
          )}
          {!tabs && (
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
      <UpdateBanner />
    </>
  )
}

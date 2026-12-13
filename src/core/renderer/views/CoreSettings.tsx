import { BellRing, Lock, LockOpen, RotateCw, Settings2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { APP_LOCK } from '../../shared/lock'
import { readableSize as readable } from '../../shared/storage'
import type { Effect, StorageSize } from '../../shared/types'
import { core } from '../api'
import { AppHeader } from '../components/AppHeader'
import { EffectPicker, EffectPreview } from '../components/EffectPicker'
import { LockPopup } from '../components/LockForms'
import { SCENES } from '../components/effects'
import { DiagnosticsSection, Section, ShortcutField, ShortcutSection } from '../components/settings'
import { AppLayout } from '../components/AppLayout'
import { IconButton } from '../components/ui/IconButton'
import { Switch } from '../components/ui/Switch'
import { useCore } from '../store'

function Storage() {
  const report = useCore((s) => s.report)
  const [size, setSize] = useState<StorageSize | null>(null)
  useEffect(() => void core.storage.size().then(setSize).catch(report), [])
  return (
    <p className="text-neutral-500">
      {!size ? 'Đang tính dung lượng…'
        : size.app === null ? `Dữ liệu chiếm ${readable(size.data)}`
        : `Dung lượng ${readable(size.app + size.data)} · app ${readable(size.app)}, dữ liệu ${readable(size.data)}`}
    </p>
  )
}

function Version() {
  const update = useCore((s) => s.update)
  const report = useCore((s) => s.report)
  const [checked, setChecked] = useState(false)
  if (!update) return null
  const check = () =>
    core.update.check().then((next) => (useCore.setState({ update: next }), setChecked(true))).catch(report)
  return (
    <div className="flex items-center justify-between gap-2 rounded-2xl bg-petal px-3 py-2">
      <div>
        <p>Phiên bản {update.version}</p>
        <p className="text-neutral-500">
          {update.state === 'unsupported' ? 'Bản chạy thử, không tự cập nhật'
            : update.state === 'available' ? 'Có bản cập nhật mới'
            : `Đóng gói ${new Date(update.builtAt).toLocaleString('vi-VN')}${checked && update.state === 'current' ? ' · đang là bản mới nhất' : ''}`}
        </p>
        <Storage />
      </div>
      {update.state !== 'unsupported' && (
        <IconButton icon={RotateCw} size={14} className="ib-mini" align="right" tip={{ title: 'Kiểm tra cập nhật' }} onClick={check} />
      )}
    </div>
  )
}

/** Device notifications (over other apps): the switch, a test, and a shortcut to the system's notification settings. */
function Notifications() {
  const { settings, updateSettings, report } = useCore()
  const [route, setRoute] = useState<'system' | 'corner' | null>(null)
  const mac = navigator.userAgent.includes('Mac')
  const test = () => void core.permissions.testNotification().then(setRoute, report)
  return (
    <Section title="Thông báo trên máy" open={!settings.deviceNotices} badge={<span className={settings.deviceNotices ? 'text-leaf' : 'text-neutral-500'}>{settings.deviceNotices ? 'Đang bật' : 'Đang tắt'}</span>}>
      <p className="text-neutral-500">Thông báo của các mini app (tin nhắn Phòng chat, nhắc ôn Aptis…) luôn hiện trong Our World. Bật mục này để khi bạn đang dùng app khác, thông báo còn hiện trên máy kèm tiếng chuông.</p>
      <label className="flex items-center justify-between gap-2 rounded-2xl bg-white px-3 py-2 font-medium">
        Thông báo khi không mở Our World
        <Switch checked={settings.deviceNotices} label="Thông báo trên máy" onChange={(on) => void updateSettings({ deviceNotices: on }).then(() => on && test())} />
      </label>
      {settings.deviceNotices && (
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-soft" onClick={test}><BellRing size={13} />Gửi thử</button>
          <button type="button" className="btn btn-soft" onClick={() => void core.permissions.openSettings('notifications').catch(report)}><Settings2 size={13} />Mở cài đặt Thông báo của máy</button>
        </div>
      )}
      {settings.deviceNotices && route === 'system' && <p className="text-leaf">Đã gửi qua thông báo của hệ thống. Không thấy thì kiểm tra Our World trong cài đặt Thông báo, hoặc tắt chế độ Tập trung / Không làm phiền.</p>}
      {settings.deviceNotices && route === 'corner' && (
        <p className="text-neutral-500">
          {mac ? 'macOS không cho bản Our World tự đóng gói (chưa có chữ ký Apple) dùng thông báo hệ thống, nên app tự hiện thông báo ở góc trên bên phải màn hình, nổi trên mọi app. Bạn không cần bật gì thêm.' : 'Hệ thống chưa cho phép thông báo, nên app tự hiện thông báo ở góc trên bên phải màn hình. Muốn dùng thông báo của hệ thống thì bật Our World trong cài đặt Thông báo.'}
        </p>
      )}
    </Section>
  )
}

/** One row: whether opening Our World asks for a password, and the button that opens its popup. */
function AppLockRow({ onEdit }: { onEdit: () => void }) {
  const on = useCore((s) => APP_LOCK in s.lock.tools)
  const Icon = on ? Lock : LockOpen
  return (
    <div className="flex items-center gap-2 rounded-2xl bg-petal px-3 py-2">
      <Icon size={16} className={`shrink-0 ${on ? 'text-brand' : 'text-neutral-400'}`} />
      <div className="min-w-0 flex-1">
        <p className="font-medium">Khoá Our World</p>
        <p className="text-neutral-500">{on ? 'Đang bật: mở app phải nhập mật khẩu' : 'Đang tắt: ai mở app cũng xem được'}</p>
      </div>
      <button type="button" className={`btn shrink-0 ${on ? 'btn-soft' : ''}`} onClick={onEdit}>{on ? 'Sửa' : 'Đặt khoá'}</button>
    </div>
  )
}

export function CoreSettingsView() {
  const { settings, updateSettings } = useCore()
  const [preview, setPreview] = useState<Effect | null>(null)
  const [locking, setLocking] = useState<string | null>(null)
  return (
    <>
      <AppHeader title="Cài đặt chung" />
      <div className="sheet scroll mx-auto w-full max-w-[920px] space-y-3 text-xs">
        <p className="text-neutral-500">Cài đặt riêng của từng mini app nằm trong app đó.</p>
        <AppLockRow onEdit={() => setLocking(APP_LOCK)} />
        <Notifications />
        <Section title="Hiệu ứng" open badge={<span className="text-neutral-500">{SCENES[settings.effect].label}</span>}>
          <p className="text-neutral-500">Trang trí khung chào ở trang chủ và màn bay khi mở mini app. Bấm một kiểu để xem trước.</p>
          <EffectPicker onPreview={setPreview} />
        </Section>
        <AppLayout onLock={setLocking} />
        <ShortcutSection group="core" changed={settings}>
          <ShortcutField label="Hiện / ẩn app" saved={settings.shortcutToggle}
            save={async (shortcutToggle) => (await updateSettings({ shortcutToggle }), useCore.getState().settings.shortcutToggle)} />
        </ShortcutSection>
        <DiagnosticsSection run={core.diagnostics.run} />
        <Version />
      </div>
      {preview && <EffectPreview effect={preview} onClose={() => setPreview(null)} />}
      {locking && <LockPopup id={locking} onClose={() => setLocking(null)} />}
    </>
  )
}

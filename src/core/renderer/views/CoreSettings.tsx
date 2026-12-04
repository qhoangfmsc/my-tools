import { RotateCw } from 'lucide-react'
import { useState } from 'react'
import { core } from '../api'
import { AppHeader } from '../components/AppHeader'
import { DiagnosticsSection, ShortcutField, ShortcutSection } from '../components/settings'
import { PasswordSection } from '../components/LockForms'
import { ToolArrangement } from '../components/ToolArrangement'
import { IconButton } from '../components/ui/IconButton'
import { useCore } from '../store'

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
      </div>
      {update.state !== 'unsupported' && (
        <IconButton icon={RotateCw} size={14} className="ib-mini" align="right" tip={{ title: 'Kiểm tra cập nhật' }} onClick={check} />
      )}
    </div>
  )
}

export function CoreSettingsView() {
  const { settings, updateSettings } = useCore()
  return (
    <>
      <AppHeader title="Cài đặt chung" />
      <div className="sheet scroll mx-auto w-full max-w-[920px] space-y-3 text-xs">
        <p className="text-neutral-500">Cài đặt riêng của từng tool nằm trong tool đó.</p>
        <ToolArrangement />
        <PasswordSection />
        <ShortcutSection group="core" changed={settings}>
          <ShortcutField label="Hiện / ẩn app" saved={settings.shortcutToggle}
            save={async (shortcutToggle) => (await updateSettings({ shortcutToggle }), useCore.getState().settings.shortcutToggle)} />
        </ShortcutSection>
        <DiagnosticsSection run={core.diagnostics.run} />
        <Version />
      </div>
    </>
  )
}

import { RotateCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { EFFECTS, type StorageSize } from '../../shared/types'
import { core } from '../api'
import { AppHeader } from '../components/AppHeader'
import { SCENES } from '../components/effects'
import { DiagnosticsSection, Section, ShortcutField, ShortcutSection } from '../components/settings'
import { AppLayout } from '../components/AppLayout'
import { IconButton } from '../components/ui/IconButton'
import { useCore } from '../store'

/** Đơn vị theo kiểu Finder: 1 GB = 1000 MB. */
const readable = (bytes: number) => {
  const [value, unit] = bytes >= 1e9 ? [bytes / 1e9, 'GB'] : [bytes / 1e6, 'MB']
  return `${value.toLocaleString('vi-VN', { maximumFractionDigits: unit === 'GB' ? 2 : 0 })} ${unit}`
}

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

export function CoreSettingsView() {
  const { settings, updateSettings } = useCore()
  return (
    <>
      <AppHeader title="Cài đặt chung" />
      <div className="sheet scroll mx-auto w-full max-w-[920px] space-y-3 text-xs">
        <p className="text-neutral-500">Cài đặt riêng của từng mini app nằm trong app đó.</p>
        <AppLayout />
        <Section title="Hiệu ứng" badge={<span className="text-neutral-500">{SCENES[settings.effect].label}</span>}>
          <p className="text-neutral-500">Trang trí khung chào ở trang chủ và màn bay khi mở mini app.</p>
          <div className="flex flex-wrap gap-1.5">
            {EFFECTS.map((effect) => (
              <button key={effect} type="button" aria-pressed={settings.effect === effect}
                className={`chip ${settings.effect === effect ? 'chip-on' : ''}`} onClick={() => updateSettings({ effect })}>
                {SCENES[effect].label}
              </button>
            ))}
          </div>
        </Section>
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

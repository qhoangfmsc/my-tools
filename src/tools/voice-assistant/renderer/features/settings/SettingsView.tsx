import { useEffect, useState } from 'react'
import { DiagnosticsSection, Field, Section, ShortcutField, ShortcutSection } from '../../../../../core/renderer/components/settings'
import { voiceAssistant } from '../../../info'
import type { Settings } from '../../../shared/types'
import { api } from '../../api'
import { useVoice } from '../../store'

const MODEL_NAMES: Record<string, string> = { 'ggml-small.bin': 'Nhanh', 'ggml-large-v3-turbo-q5_0.bin': 'Chính xác hơn (chậm hơn)' }

export function SettingsView() {
  const { settings, updateSettings, report } = useVoice()
  const [models, setModels] = useState<string[]>([])
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([])

  useEffect(() => {
    api.settings.models().then(setModels).catch(report)
    const list = () => navigator.mediaDevices.enumerateDevices().then((d) => setDevices(d.filter((x) => x.kind === 'audioinput')))
    void list()
    navigator.mediaDevices.addEventListener('devicechange', list)
    return () => navigator.mediaDevices.removeEventListener('devicechange', list)
  }, [])

  const select = (name: keyof Settings, label: string, options: string[][]) => (
    <Field label={label}>
      <select className="field w-full" value={String(settings[name])} onChange={(e) => updateSettings({ [name]: e.target.value })}>
        {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </Field>
  )
  const shortcut = (name: 'shortcutRecord' | 'shortcutSend', label: string) => (
    <ShortcutField label={label} saved={settings[name]}
      save={async (value) => (await updateSettings({ [name]: value }), useVoice.getState().settings[name])} />
  )

  return (
    <div className="sheet scroll space-y-3 text-xs">
      <h1>Cài đặt trợ lý giọng nói</h1>
      {select('microphoneId', 'Micro', [['', 'Mặc định của hệ thống'], ...devices.filter((d) => d.deviceId !== 'default').map((d, i) => [d.deviceId, d.label || `Micro ${i + 1}`])])}
      {select('whisperModel', 'Nhận dạng giọng nói', (models.length ? models : [settings.whisperModel]).map((m) => [m, MODEL_NAMES[m] ?? m]))}

      <ShortcutSection group={voiceAssistant.id} changed={settings}>
        {shortcut('shortcutRecord', 'Bắt đầu / dừng ghi')}
        {shortcut('shortcutSend', 'Gửi ngay khi đang ghi')}
      </ShortcutSection>

      <DiagnosticsSection run={api.diagnostics.run} />

      <Section title="Từ điển macOS">
        <p className="text-neutral-600">Bôi đen chữ trong tin nhắn rồi bấm icon cuốn sách để tra. Muốn thêm ngôn ngữ (Pháp, Nhật…), mở app Từ điển → Settings và tick bộ cần dùng để máy tải về.</p>
        <button type="button" className="cursor-pointer rounded-full bg-brand text-white px-3 py-1.5 font-semibold" onClick={() => api.lookup.openDictionaryApp().catch(report)}>Mở app Từ điển</button>
      </Section>

    </div>
  )
}

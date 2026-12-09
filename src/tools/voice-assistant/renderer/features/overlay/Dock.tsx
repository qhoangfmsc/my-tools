import { Mic, MicOff, Send, Square, Upload, Volume2, VolumeX, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { IconButton } from '../../../../../core/renderer/components/ui/IconButton'
import { Tooltip } from '../../../../../core/renderer/components/ui/Tooltip'
import { api } from '../../api'
import { levels } from '../../capture'
import { useVoice } from '../../store'
import { AutoReplyButton } from './AutoReplyButton'
import { ModelPicker } from './ModelPicker'

const BARS = 40

/** Sound waves running with the real loudness of the two sources. */
function Wave({ live }: { live: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const history: number[] = Array<number>(BARS).fill(0)
    const timer = setInterval(() => {
      history.shift()
      history.push(live ? Math.min(1, Math.max(levels.System, levels.Microphone) * 7) : 0)
      host.current?.childNodes.forEach((n, i) => ((n as HTMLElement).style.height = `${3 + history[i]! * 15}px`))
    }, 90)
    return () => clearInterval(timer)
  }, [live])
  return (
    <div ref={host} className="flex h-5 items-center justify-center gap-[3px]" aria-hidden>
      {Array.from({ length: BARS }, (_, i) => <span key={i} className="w-[3px] rounded-full bg-brand/70" style={{ height: 3 }} />)}
    </div>
  )
}

export function Dock() {
  const { recording, settings, updateSettings, toggleRecord, importFile, sendText, messages } = useVoice()
  const [text, setText] = useState('')
  const idle = recording === 'idle'
  const active = recording === 'recording'
  const thinking = messages.some((m) => m.status === 'pending' || m.status === 'streaming')

  const submit = async () => {
    const value = text.trim()
    if (!value) return
    setText('')
    if (!(await sendText(value))) setText(value)
  }

  const [MainIcon, mainTip] = active
    ? [Square, { title: 'Dừng ghi', hint: 'Gửi phần vừa nghe và gợi ý câu trả lời ngay' }]
    : [Mic, { title: 'Bắt đầu ghi', hint: 'Chép lời và thêm tiếng Việt; dừng ghi là có gợi ý' }]

  return (
    <footer className="relative z-10 p-2">
      <div className="pointer-events-none absolute inset-x-0 -top-11 flex justify-end px-3">
        {thinking && (
          <span className="pointer-events-auto">
            <button type="button" className="pill" onClick={() => api.chat.cancel()}><span><X size={14} /></span>Dừng soạn</button>
          </span>
        )}
      </div>
      {/* A single frame. Narrow frame: input on top, buttons below. Wide frame: everything on one row. */}
      <div className="composer @container">
        {!idle && <Wave live={active} />}
        <div className="flex flex-wrap items-center gap-1">
          <div className="flex items-center gap-0.5">
            <IconButton icon={Upload} align="left" size={15} className="ib-tool ib-plain" disabled={!idle} tip={{ title: 'Tải file lên', hint: 'Lấy tiếng từ file audio hoặc video' }} onClick={importFile} />
            <IconButton icon={settings.useSystemAudio ? Volume2 : VolumeX} align="left" size={15} className="ib-tool" disabled={!idle} toggle={settings.useSystemAudio}
              tip={{ title: settings.useSystemAudio ? 'Nghe âm thanh máy: bật' : 'Nghe âm thanh máy: tắt', hint: 'Tiếng phát ra từ máy: Meet, Zoom, video…' }}
              onClick={() => updateSettings({ useSystemAudio: !settings.useSystemAudio })} />
            <IconButton icon={settings.useMicrophone ? Mic : MicOff} size={15} className="ib-tool" disabled={!idle} toggle={settings.useMicrophone}
              tip={{ title: settings.useMicrophone ? 'Nghe qua micro: bật' : 'Nghe qua micro: tắt', hint: 'Tiếng ngoài phòng, ví dụ người đang nói chuyện trực tiếp' }}
              onClick={() => updateSettings({ useMicrophone: !settings.useMicrophone })} />
            <AutoReplyButton />
          </div>
          <input className="order-first h-8 min-w-0 basis-full bg-transparent px-2 text-[13px] outline-none placeholder:text-neutral-400 @xl:order-none @xl:basis-0 @xl:grow"
            placeholder="Gõ điều bạn muốn nói hoặc nhấn ghi âm…" value={text} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && void submit()} />
          <div className="ml-auto flex items-center gap-1.5">
            <ModelPicker />
            {text.trim() && <IconButton icon={Send} align="right" size={14} className="ib-dark ib-tool" tip={{ title: 'Gửi', hint: 'Viết thành câu để bạn nói', keys: 'Return' }} onClick={submit} />}
            <Tooltip align="right" tip={{ ...mainTip, keys: settings.shortcutRecord }}>
              <button type="button" aria-label={mainTip.title} disabled={recording === 'processing'} onClick={toggleRecord}
                className={`record ${active ? 'record-live' : ''}`}>
                <MainIcon size={active ? 15 : 19} fill={active ? 'currentColor' : 'none'} />
              </button>
            </Tooltip>
          </div>
        </div>
      </div>
    </footer>
  )
}

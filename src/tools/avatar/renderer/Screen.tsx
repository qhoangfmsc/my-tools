import { ExternalLink, Play, Square, X } from 'lucide-react'
import { AppHeader } from '../../../core/renderer/components/AppHeader'
import { useCore } from '../../../core/renderer/store'
import { buildDemo } from '../shared/demo'
import { characterName, CHARACTERS, EXPRESSIONS, faceKey } from '../shared/types'
import { Character } from './Character'
import { Fold } from './Fold'
import { keys } from './keys'
import { CHECKER, LookPanel, MicPanel, ReactionPanel } from './Settings'
import { useAvatar } from './store'
import { useMic } from './useMic'

const guide = (name: string) => [
  `Bấm "Thả ${name} ra màn hình" ở trên.`,
  'Mở OBS. Ở ô Sources bấm +, chọn "macOS Screen Capture". Lần đầu macOS hỏi quyền quay màn hình: cho phép rồi mở lại OBS.',
  'Trong Properties: Method chọn "Window Capture", Window chọn "[Our Globe] Avatar", bỏ tick "Show cursor".',
  'Bấm chuột phải vào nguồn vừa thêm → Transform → Fit to screen (hoặc ⌘F).',
  'Bấm "Start Virtual Camera" (góc dưới phải). macOS hỏi cho phép phần mở rộng camera thì vào System Settings bật lên.',
  'Trong Google Meet, Discord, Zoom: chọn camera "OBS Virtual Camera". App đó đã mở sẵn thì tắt đi mở lại.'
]

export function Screen() {
  const s = useAvatar()
  const wide = useCore((c) => c.settings.windowMode === 'window')
  const { level, error } = useMic(s.settings.deviceId, true)
  const name = characterName(s.settings.character)

  const stage = (
    <div className="space-y-3">
      <div role="radiogroup" aria-label="Nhân vật" className="flex flex-wrap justify-center gap-1.5">
        {CHARACTERS.map((c) => (
          <button key={c.id} type="button" role="radio" aria-checked={s.settings.character === c.id}
            className={`chip px-3 py-1.5 text-[12px] ${s.settings.character === c.id ? 'chip-on' : ''}`} onClick={() => s.update({ character: c.id })}>
            {c.name}
          </button>
        ))}
      </div>
      <p className="text-center text-[11px] text-neutral-500">Mỗi nhân vật nhớ riêng độ nhạy, các mốc cảm xúc, nền và cỡ.</p>
      <div className="mx-auto aspect-video w-full overflow-hidden rounded-[20px] border border-black/5" style={{ background: s.settings.background === 'none' ? CHECKER : undefined }}>
        <Character settings={s.settings} expression={s.expression} demo={s.demo} level={level} />
      </div>
      {error && <p className="text-center text-rose-600">{error}</p>}
      {s.demo !== null && <p className="text-center font-semibold text-brand">Xem thử: {buildDemo(s.settings)[s.demo]?.caption}</p>}
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" className="btn btn-soft px-4 py-2.5 text-[13px]" onClick={() => s.toggleDemo()}>
          {s.demo === null ? <Play size={16} /> : <Square size={14} />}{s.demo === null ? 'Xem thử' : 'Dừng xem thử'}
        </button>
        <button type="button" className={`btn px-4 py-2.5 text-[13px] ${s.open ? 'btn-soft' : ''}`} onClick={() => s.setOpen(!s.open)}>
          {s.open ? <X size={16} /> : <ExternalLink size={16} />}{s.open ? `Cất ${name} đi` : `Thả ${name} ra màn hình`}
        </button>
      </div>
      <Fold id="faces" title="Chọn biểu cảm">
      <div className="grid grid-cols-2 gap-1.5">
        {EXPRESSIONS.map((e) => (
          <button key={e.id} type="button" aria-pressed={s.expression === e.id}
            className={`chip flex justify-between px-3 py-1.5 text-[12px] ${s.expression === e.id ? 'chip-on' : ''}`} onClick={() => s.express(e.id)}>
            {e.label} <span className="opacity-60">{keys(faceKey(e.id))}</span>
          </button>
        ))}
      </div>
      <p className="text-center text-[11px] text-neutral-500">Phím tắt dùng được cả khi đang ở app khác, lúc {name} đã thả ra màn hình.</p>
      </Fold>
    </div>
  )
  const options = (
    <div className="space-y-3">
      <MicPanel level={level} />
      <ReactionPanel />
      <LookPanel />
      <Fold id="obs" title="Dùng làm webcam với OBS (thiết lập một lần)" closed>
        <ol className="list-decimal space-y-1.5 pl-5 leading-relaxed select-text">{guide(name).map((step) => <li key={step}>{step}</li>)}</ol>
        <p className="text-neutral-500">Lần sau chỉ cần: thả {name} ra, mở OBS, Start Virtual Camera. Đừng thu nhỏ cửa sổ nhân vật xuống Dock (che bằng cửa sổ khác thì được).</p>
      </Fold>
    </div>
  )

  return (
    <>
      <AppHeader title="Nhân vật" />
      {wide ? (
        // The picture stays fixed on the left so you can drag the slider and watch the character at once.
        <div className="mx-auto flex min-h-0 w-full max-w-[1040px] flex-1 gap-2 text-[13px]">
          <div className="sheet scroll min-h-0">{stage}</div>
          <div className="sheet scroll min-h-0">{options}</div>
        </div>
      ) : (
        <div className="sheet scroll min-h-0 space-y-3 text-[13px]">{stage}{options}</div>
      )}
    </>
  )
}

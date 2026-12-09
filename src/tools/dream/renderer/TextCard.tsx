import { Captions, MessageCircle, MessageSquarePlus, Zap } from 'lucide-react'
import { Delete } from '../../../core/renderer/components/ui/Delete'
import { BUBBLES, ME, type Line, type Panel, type PanelText, type Role } from '../shared/types'
import { Section } from './Section'
import { useSavedText } from './useSavedText'

const KINDS: Record<(typeof BUBBLES)[number], string> = { say: 'Nói', shout: 'La', think: 'Nghĩ', 'whisper': 'Nói nhỏ' }
const AREA = 'scroll field block w-full resize-none !py-1 select-text [field-sizing:content] max-h-28'

/** Hand-edit the text of the frame being viewed: narration, each speech bubble, onomatopoeia. Autosaves when typing stops. */
export function TextCard({ panel, roles, write }: { panel: Panel; roles: Role[]; write: (text: PanelText) => Promise<unknown> }) {
  const start: PanelText = { caption: panel.caption, lines: panel.lines, sfx: panel.sfx ?? [] }
  const [json, setJson] = useSavedText(JSON.stringify(start), (value) => write(JSON.parse(value) as PanelText))
  const text = JSON.parse(json) as PanelText
  const set = (patch: Partial<PanelText>) => setJson(JSON.stringify({ ...text, ...patch }))
  const setLine = (at: number, patch: Partial<Line>) => set({ lines: text.lines.map((l, i) => (i === at ? { ...l, ...patch } : l)) })
  const name = (who: string) => (who === ME ? 'Tôi' : roles.find((r) => r.id === who)?.name ?? 'Nhân vật')
  // The speaker can be chosen: the narrator and whoever is present in the frame.
  const speakers = [...new Set([ME, ...panel.actors.map((a) => a.who), ...text.lines.map((l) => l.who)])]
  return (
    <>
      <Section id="caption" icon={Captions} title="Lời dẫn">
        <textarea aria-label="Lời dẫn" rows={2} maxLength={300} className={AREA} placeholder="Để trống thì khung không có lời dẫn"
          value={text.caption} onChange={(e) => set({ caption: e.target.value })} />
      </Section>

      <Section id="thoai" icon={MessageCircle} title={`Thoại (${text.lines.length})`}>
        {text.lines.map((line, i) => (
          <div key={i} className="space-y-1 rounded-xl bg-white p-1.5">
            <div className="flex items-center gap-1">
              <select aria-label="Người nói" className="field min-w-0 flex-1 !py-0.5 text-[11px]" value={line.who} onChange={(e) => setLine(i, { who: e.target.value })}>
                {!speakers.includes(line.who) && <option value={line.who}>{name(line.who)}</option>}
                {speakers.map((who) => <option key={who} value={who}>{name(who)}</option>)}
              </select>
              <select aria-label="Kiểu bong bóng" className="field !py-0.5 text-[11px]" value={line.kind ?? 'say'} onChange={(e) => setLine(i, { kind: e.target.value as Line['kind'] })}>
                {BUBBLES.map((kind) => <option key={kind} value={kind}>{KINDS[kind]}</option>)}
              </select>
              <Delete compact label="Xóa bong bóng" onConfirm={() => set({ lines: text.lines.filter((_, k) => k !== i) })} />
            </div>
            <textarea aria-label={`Thoại ${i + 1}`} rows={1} maxLength={300} className={AREA} value={line.text} onChange={(e) => setLine(i, { text: e.target.value })} />
          </div>
        ))}
        {!text.lines.length && <p className="text-neutral-400">Khung này chưa có thoại.</p>}
        {text.lines.length < 4 && (
          <button type="button" className="chip flex cursor-pointer items-center gap-1 !py-0.5" onClick={() => set({ lines: [...text.lines, { who: ME, text: '', x: 150, y: 60, kind: 'say' }] })}>
            <MessageSquarePlus size={13} />Thêm thoại
          </button>
        )}
      </Section>

      {text.sfx.length > 0 && (
        <Section id="sfx" icon={Zap} title="Chữ tượng thanh">
          {text.sfx.map((sfx, i) => (
            <div key={i} className="flex items-center gap-1">
              <input aria-label={`Chữ tượng thanh ${i + 1}`} maxLength={24} className="field min-w-0 flex-1 !py-1 font-bold" value={sfx.text}
                onChange={(e) => set({ sfx: text.sfx.map((s, k) => (k === i ? { ...s, text: e.target.value } : s)) })} />
              <Delete compact label="Xóa chữ tượng thanh" onConfirm={() => set({ sfx: text.sfx.filter((_, k) => k !== i) })} />
            </div>
          ))}
        </Section>
      )}
    </>
  )
}

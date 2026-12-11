/** Popup to add a character from a photo: name it, Claude draws from the photo, review before saving. */
import { Check, RefreshCw, TriangleAlert, Wand2 } from 'lucide-react'
import { useState } from 'react'
import { Action } from '../../../core/renderer/components/ui/Action'
import { Popup } from '../../../core/renderer/components/ui/Popup'
import { DEFAULT_LOOK, LIMITS } from '../shared/types'
import { Figure } from './People'
import { useDream } from './store'

function Form() {
  const { portrait, drawing, drawPortrait, closePortrait, savePortrait } = useDream()
  const [name, setName] = useState('')
  const [note, setNote] = useState('')
  if (!portrait) return null
  const { image, busy, result, error } = portrait
  return (
    <Popup title="Nhân vật từ ảnh" width="max-w-[480px]" onClose={closePortrait}>
      <div className="space-y-2 text-[12px]">
        <div className="grid grid-cols-2 gap-2">
          <img src={`data:image/jpeg;base64,${image}`} alt="Ảnh gốc" className="h-56 w-full rounded-xl bg-mist object-contain" />
          <div className="grid h-56 place-items-center rounded-xl bg-petal p-2 text-center text-neutral-500">
            {busy ? 'Đang vẽ, chờ một chút…' : error ? (
              <div role="alert" className="scroll max-h-52 space-y-1 text-red-600 select-text">
                <TriangleAlert size={20} className="mx-auto" />
                <p>{error}</p>
              </div>
            ) : result ? <Figure role={{ look: DEFAULT_LOOK, art: result.art }} className="h-52 w-full" /> : 'Hình vẽ sẽ hiện ở đây'}
          </div>
        </div>
        <input aria-label="Tên nhân vật" className="field w-full !py-1.5" placeholder="Tên nhân vật, ví dụ: Mèo Mun" maxLength={LIMITS.name} value={name} onChange={(e) => setName(e.target.value)} />
        <input aria-label="Ghi chú cho người vẽ" className="field w-full !py-1.5" placeholder={result ? 'Chưa giống chỗ nào? Ghi rồi bấm Vẽ lại' : 'Ghi chú nếu cần, ví dụ: chỉ vẽ con mèo bên trái'} maxLength={LIMITS.note}
          value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="flex justify-end gap-2">
          {result ? (
            <>
              <Action soft icon={RefreshCw} disabled={!!drawing} onClick={() => void drawPortrait(note)}>Vẽ lại</Action>
              <Action icon={Check} disabled={busy} onClick={() => void savePortrait(name)}>Lưu nhân vật</Action>
            </>
          ) : (
            <Action icon={Wand2} busy={busy} disabled={!!drawing} onClick={() => void drawPortrait(note)}>{busy ? 'Đang vẽ…' : 'Vẽ nhân vật'}</Action>
          )}
        </div>
      </div>
    </Popup>
  )
}

export function PortraitDialog() {
  // A new form for each photo.
  const image = useDream((s) => s.portrait?.image)
  return image ? <Form key={image} /> : null
}

/** Reference photos of a part: a row of small photos right below the narration, click one to open a popup for a large view, notes, delete. */
import { ImagePlus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Delete } from '../../../core/renderer/components/ui/Delete'
import { Popup } from '../../../core/renderer/components/ui/Popup'
import { Tooltip } from '../../../core/renderer/components/ui/Tooltip'
import { reportError } from '../../../core/renderer/store'
import { LIMITS, type Dream, type DreamImage, type Part } from '../shared/types'
import { api } from './api'
import { useDream } from './store'
import { useSavedText } from './useSavedText'

function useImage(id: string) {
  const [source, setSource] = useState('')
  useEffect(() => {
    api.images.read(id).then((data) => setSource(`data:image/jpeg;base64,${data}`), reportError)
  }, [id])
  return source
}

function Thumb({ image, onOpen }: { image: DreamImage; onOpen: () => void }) {
  const source = useImage(image.id)
  return (
    <Tooltip tip={{ title: image.note || 'Ảnh tham chiếu', hint: 'Bấm để xem, ghi chú hoặc xóa' }}>
      <button type="button" aria-label={`Xem ${image.note || 'ảnh tham chiếu'}`} onClick={onOpen}
        className="size-8 cursor-pointer overflow-hidden rounded-lg border border-black/10 bg-mist hover:border-brand">
        {source && <img src={source} alt="" className="size-full object-cover" />}
      </button>
    </Tooltip>
  )
}

export function Photos({ dreamId, part }: { dreamId: string; part: Part }) {
  const { addImages, setViewing } = useDream()
  const picker = useRef<HTMLInputElement>(null)
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {part.images.map((image) => <Thumb key={image.id} image={image} onOpen={() => setViewing({ partId: part.id, imageId: image.id })} />)}
      {part.images.length < LIMITS.images && (
        <Tooltip tip={{ title: 'Thêm ảnh tham chiếu', hint: `Hoặc kéo, dán ảnh vào phần này. Tối đa ${LIMITS.images} ảnh.` }}>
          <button type="button" className="chip flex items-center gap-1.5 border-dashed !text-[12px] hover:text-brand" onClick={() => picker.current?.click()}>
            <ImagePlus size={13} />Ảnh
          </button>
        </Tooltip>
      )}
      <input ref={picker} type="file" accept="image/*" multiple hidden onChange={(e) => {
        void addImages(dreamId, part.id, [...(e.target.files ?? [])])
        e.target.value = ''
      }} />
    </div>
  )
}

function Preview({ dreamId, partId, image }: { dreamId: string; partId: string; image: DreamImage }) {
  const { change, setViewing } = useDream()
  const source = useImage(image.id)
  const [note, setNote] = useSavedText(image.note, (value) => change(() => api.images.note(dreamId, partId, image.id, value)))
  return (
    <Popup title="Ảnh tham chiếu" width="max-w-[520px]" onClose={() => setViewing(null)}>
      <div className="space-y-2">
        <div className="grid min-h-40 place-items-center rounded-xl bg-mist">
          {source && <img src={source} alt={note || 'Ảnh tham chiếu'} className="max-h-[52vh] max-w-full rounded-xl object-contain" />}
        </div>
        <div className="flex items-center gap-2">
          <input aria-label="Ảnh này là gì" className="field min-w-0 flex-1 !py-1.5 text-[12px]" placeholder="Ảnh này là gì? Ví dụ: tòa nhà công ty" maxLength={LIMITS.note}
            value={note} onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && setViewing(null)} />
          <Delete label="Xóa ảnh" onConfirm={() => {
            setViewing(null)
            void change(() => api.images.remove(dreamId, partId, image.id))
          }} />
        </div>
      </div>
    </Popup>
  )
}

export function PhotoDialog({ dream }: { dream: Dream }) {
  const viewing = useDream((s) => s.viewing)
  const image = dream.parts.find((p) => p.id === viewing?.partId)?.images.find((i) => i.id === viewing?.imageId)
  return viewing && image ? <Preview key={image.id} dreamId={dream.id} partId={viewing.partId} image={image} /> : null
}

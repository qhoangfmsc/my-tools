import { useState } from 'react'
import { ImageViewer } from '../../../../core/renderer/components/ui/ImageViewer'
import { api } from '../api'

/** A small picture that opens large when clicked; `load` fetches the sharp copy, the small one is the fallback. */
export function ZoomablePicture({ thumb, load, alt, className }: { thumb: string; load: () => Promise<string>; alt: string; className: string }) {
  const [open, setOpen] = useState<string | null>(null)
  return (
    <>
      <button type="button" aria-label={`Phóng to: ${alt}`} title="Bấm để xem lớn" className="block cursor-zoom-in"
        onClick={() => void load().catch(() => thumb).then(setOpen)}>
        <img src={thumb} alt={alt} className={className} />
      </button>
      {open && <ImageViewer src={open} alt={alt} onClose={() => setOpen(null)} />}
    </>
  )
}

/** A picture in the history; ones sent before the sharp copy was kept only have the small one. */
export function SentPicture({ chatId, thumb, file }: { chatId: string; thumb: string; file?: string }) {
  return (
    <ZoomablePicture thumb={thumb} alt="Ảnh đã gửi" className="max-h-32 rounded-xl border border-black/5 object-cover"
      load={() => (file ? api.picture(chatId, file) : Promise.resolve(thumb))} />
  )
}

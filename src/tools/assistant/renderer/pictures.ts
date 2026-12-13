import type { Picture } from '../shared/types'

/** Claude reads pictures up to about this many pixels on the long side; larger ones are only slower. */
const SEND_SIDE = 1568
const THUMB_SIDE = 320
/** The copy kept for zooming: enough to read the small text of a full retina screenshot. */
const VIEW_SIDE = 3200

async function encode(bitmap: ImageBitmap, side: number, quality: number): Promise<string> {
  const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const context = canvas.getContext('2d')!
  // Transparent PNGs get a white background instead of turning black in JPEG.
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', quality)
}

/** A picture file (pasted, dropped or chosen) shrunk for Claude, plus a small thumbnail and, for large ones, a sharp copy. */
export async function toPicture(file: Blob): Promise<Picture> {
  const bitmap = await createImageBitmap(file)
  try {
    const large = Math.max(bitmap.width, bitmap.height) > SEND_SIDE
    const [full, thumb, view] = await Promise.all([
      encode(bitmap, SEND_SIDE, 0.88), encode(bitmap, THUMB_SIDE, 0.7), large ? encode(bitmap, VIEW_SIDE, 0.9) : null
    ])
    const base64 = (url: string) => url.slice(url.indexOf(',') + 1)
    return { mediaType: 'image/jpeg', data: base64(full), thumb, ...(view && { view: base64(view) }) }
  } finally {
    bitmap.close()
  }
}

export const isPicture = (file: Blob) => /^image\/(png|jpe?g|gif|webp|heic|bmp)$/i.test(file.type)

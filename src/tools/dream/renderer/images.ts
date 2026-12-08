/** Thu nhỏ ảnh người dùng chèn: Claude đọc đủ rõ mà tốn ít token. */
export async function shrink(file: File, max = 1024): Promise<string> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('Không đọc được ảnh này, hãy dùng JPG hoặc PNG')
  })
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const context = canvas.getContext('2d')!
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', 0.85).split(',')[1]!
}

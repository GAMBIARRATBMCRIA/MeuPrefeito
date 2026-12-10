/**
 * Redimensiona uma foto para caber no limite de upload da API.
 * Devolve o arquivo original se já for pequeno (lado ≤ maxSide e < 1 MB).
 */
export async function resizeImage(file: File, maxSide = 1600, quality = 0.8): Promise<File> {
  const bitmap = await createImageBitmap(file)
  const { width, height } = bitmap
  const largest = Math.max(width, height)

  if (largest <= maxSide && file.size < 1024 * 1024) {
    bitmap.close()
    return file
  }

  const scale = Math.min(1, maxSide / largest)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    bitmap.close()
    return file
  }
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
  if (!blob) return file
  const name = file.name.replace(/\.[^.]+$/, '') + '.jpg'
  return new File([blob], name, { type: 'image/jpeg' })
}

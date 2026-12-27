/** 사진을 편집에 알맞은 크기로 줄여 읽는다. 투명 배경(PNG 등)은 유지한다. */
const MAX_SIZE = 2160
/** 크기가 적혀 있지 않은 SVG에 쓰는 값 */
const FALLBACK_SIZE = 800
const JPEG_QUALITY = 0.92

export async function readImage(file: File): Promise<{ src: string; w: number; h: number }> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const width = img.naturalWidth || FALLBACK_SIZE
    const height = img.naturalHeight || FALLBACK_SIZE
    const k = Math.min(1, MAX_SIZE / Math.max(width, height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(width * k)
    canvas.height = Math.round(height * k)
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    const src =
      file.type === 'image/jpeg' ? canvas.toDataURL('image/jpeg', JPEG_QUALITY) : canvas.toDataURL('image/png')
    return { src, w: canvas.width, h: canvas.height }
  } finally {
    URL.revokeObjectURL(url)
  }
}

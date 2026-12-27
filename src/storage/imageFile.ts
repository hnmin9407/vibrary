/** 사진을 편집에 알맞은 크기로 줄이고 압축해 읽는다. 투명한 곳이 있으면 투명을 담는 형식을 쓴다 */
const MAX_SIZE = 2160
/** 크기가 적혀 있지 않은 SVG에 쓰는 값 */
const FALLBACK_SIZE = 800
const QUALITY = 0.85

function isClear(pen: CanvasRenderingContext2D, { width, height }: HTMLCanvasElement) {
  const { data } = pen.getImageData(0, 0, width, height)
  for (let i = 3; i < data.length; i += 4) if (data[i] < 255) return true
  return false
}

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
    const pen = canvas.getContext('2d')!
    pen.imageSmoothingQuality = 'high'
    pen.drawImage(img, 0, 0, canvas.width, canvas.height)
    const src = canvas.toDataURL(isClear(pen, canvas) ? 'image/webp' : 'image/jpeg', QUALITY)
    return { src, w: canvas.width, h: canvas.height }
  } finally {
    URL.revokeObjectURL(url)
  }
}
/** 워드와 블로그가 읽지 못할 수 있는 WebP는 PNG로 바꾼다 */
export async function shareable(src: string) {
  if (!src.startsWith('data:image/webp')) return src
  const image = Object.assign(new Image(), { src })
  await image.decode()
  const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height })
  canvas.getContext('2d')!.drawImage(image, 0, 0)
  return canvas.toDataURL('image/png')
}

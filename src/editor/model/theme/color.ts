/** 색 계산. 모든 색은 #rrggbb */
type Rgb = [number, number, number]
const rgb = (hex: string): Rgb => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as Rgb
const hex = (c: number[]) => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')

/** 픽셀(rgba)의 평균 */
export function averageColor(pixels: ArrayLike<number>) {
  const sum = [0, 0, 0]
  for (let i = 0; i < pixels.length; i++) if (i % 4 < 3) sum[i % 4] += pixels[i]
  return hex(sum.map(v => v / (pixels.length / 4)))
}

/** a를 weight만큼, b를 나머지만큼 섞는다 */
export function mix(a: string, b: string, weight: number) {
  const other = rgb(b)
  return hex(rgb(a).map((v, i) => v * weight + other[i] * (1 - weight)))
}
function luminance(color: string) {
  const [r, g, b] = rgb(color).map(v => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].toSorted((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
/** 바탕 위에서 읽힐 때까지 색을 toward 쪽으로 조금씩 옮긴다 */
export function readable(color: string, on: string, toward: string, ratio: number) {
  for (let weight = 1; weight > 0; weight -= 0.05) {
    const next = mix(color, toward, weight)
    if (contrast(next, on) >= ratio) return next
  }
  return toward
}

/** 브라우저는 transparent 뒤에 나머지 비율을 붙여 돌려주기도 한다 */
const FADED = /^color-mix\(in srgb, (.+) ([\d.]+)%, transparent(?: [\d.]+%)?\)$/
/** 색에 진하기(%)를 준다. 색 이름을 남겨 메인색을 바꾸면 함께 바뀐다 */
export const withAlpha = (color: string, alpha: number) =>
  alpha < 100 ? `color-mix(in srgb, ${color} ${alpha}%, transparent)` : color
export function splitAlpha(value: string) {
  const [, color = value, alpha = '100'] = FADED.exec(value) ?? []
  return { color, alpha: Number(alpha) }
}

/** 색 고르는 창의 좌표. h는 0~360, s와 v는 0~1 */
export interface Hsv {
  h: number
  s: number
  v: number
}
export function toHsv(color: string): Hsv {
  const [r, g, b] = rgb(color).map(c => c / 255)
  const v = Math.max(r, g, b)
  const range = v - Math.min(r, g, b)
  if (!range) return { h: 0, s: 0, v }
  const sector = v === r ? ((g - b) / range + 6) % 6 : v === g ? (b - r) / range + 2 : (r - g) / range + 4
  return { h: sector * 60, s: range / v, v }
}
export function fromHsv({ h, s, v }: Hsv) {
  const channel = (offset: number) => {
    const k = (offset + h / 60) % 6
    return 255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))
  }
  return hex([5, 3, 1].map(channel))
}

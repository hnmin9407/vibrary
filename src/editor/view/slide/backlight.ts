/** 로고 뒤를 작게 그려 보고, 어두우면 흰 로고를, 밝으면 어두운 로고를 고른다 */
import { useEffect, useState } from 'react'
import { DEFAULT_REACH, FADE_SOLID } from '../../config'
import type { Blend, ImageEl, Rect, Side, Slide } from '../../model/types'
import type { Size } from '../../model/geometry'
import { wholeBackdrop } from '../../model/create'
import { pictureSize } from '../../model/photoFit'
import { shadeStops, type Stops } from '../../model/shade'
import { averageColor, color, paint, prefersWhite, withAlpha, type Theme } from '../../model/theme'
import { loadPicture, naturalSize } from '../pictures'

/** 그려 볼 크기 */
const SAMPLE = { w: 32, h: 8 }
const SOLID_AT = FADE_SOLID / 100

const sourcesOf = (s: Slide) =>
  [s.bgPhoto?.src, ...s.els.map(e => (e.type === 'image' && !e.logo ? e.src : null))].filter(src => src != null)

type Fitted = Rect & Pick<ImageEl, 'fit' | 'px' | 'py' | 'zoom'>
/** CSS의 object-fit, object-position과 같은 자리에 그린다 */
function drawPhoto(ctx: CanvasRenderingContext2D, image: HTMLImageElement, box: Fitted) {
  const { w, h } = pictureSize(box, naturalSize(image))
  ctx.drawImage(image, box.x + (box.w - w) * (box.px / 100), box.y + (box.h - h) * (box.py / 100), w, h)
}

/** 로고 뒤만 그리는 작은 종이 */
function sheet(logo: Rect) {
  const canvas = Object.assign(document.createElement('canvas'), { width: SAMPLE.w, height: SAMPLE.h })
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.scale(SAMPLE.w / logo.w, SAMPLE.h / logo.h)
  ctx.translate(-logo.x, -logo.y)
  return ctx
}
/** 스며드는 쪽 끝과, 다 또렷해지는 곳 */
const FADE_LINE: Record<Side, (page: Size) => [number, number, number, number]> = {
  left: ({ w }) => [0, 0, w * SOLID_AT, 0],
  right: ({ w }) => [w, 0, w * (1 - SOLID_AT), 0],
  top: ({ h }) => [0, 0, 0, h * SOLID_AT],
  bottom: ({ h }) => [0, h, 0, h * (1 - SOLID_AT)]
}
/** 그려 둔 것을 한쪽으로 갈수록 투명하게 */
function fadeOut(ctx: CanvasRenderingContext2D, side: Side, page: Size) {
  const gradient = ctx.createLinearGradient(...FADE_LINE[side](page))
  gradient.addColorStop(0, 'transparent')
  gradient.addColorStop(1, '#000')
  ctx.globalCompositeOperation = 'destination-in'
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, page.w, page.h)
}

function toneOn(slide: Slide, logo: ImageEl, theme: Theme, page: Size, images: Map<string, HTMLImageElement | null>) {
  const ctx = sheet(logo)
  const fill = (r: Rect, value: string) => {
    ctx.fillStyle = paint(value, theme)
    ctx.fillRect(r.x, r.y, r.w, r.h)
  }
  /** over의 높이 가운데 clear(%)에서 투명하고 solid(%)에서 진한 색을 r에 칠한다 */
  const fade = (r: Rect, over: Rect, { clear, solid }: Stops, value: string) => {
    const gradient = ctx.createLinearGradient(0, over.y, 0, over.y + over.h)
    gradient.addColorStop(clear / 100, paint(withAlpha(value, 0), theme))
    gradient.addColorStop(solid / 100, paint(value, theme))
    ctx.fillStyle = gradient
    ctx.fillRect(r.x, r.y, r.w, r.h)
  }
  /** 그린 뒤 투명도, 섞는 방식, 자른 모양을 되돌린다 */
  const layer = (opacity: number, blend: Blend | undefined, draw: () => void) => {
    ctx.save()
    ctx.globalAlpha = opacity
    if (blend && blend !== 'normal') ctx.globalCompositeOperation = blend
    draw()
    ctx.restore()
  }

  const whole = { x: 0, y: 0, ...page }
  const { bgPhoto, bgTo, bgReach = DEFAULT_REACH } = slide
  const spread = (r: Rect) => bgTo && fade(r, whole, { clear: 100 - bgReach, solid: 100 }, bgTo)
  fill(whole, slide.bg)
  const ground = bgPhoto && images.get(bgPhoto.src)
  if (ground) {
    const own = sheet(logo)
    drawPhoto(own, ground, { ...wholeBackdrop(bgPhoto), ...whole, fit: 'cover' })
    if (bgPhoto.fade) fadeOut(own, bgPhoto.fade, page)
    layer(bgPhoto.opacity / 100, bgPhoto.blend, () => ctx.drawImage(own.canvas, logo.x, logo.y, logo.w, logo.h))
  }
  spread(whole)
  for (const el of slide.els.slice(0, slide.els.indexOf(logo))) {
    if (el.hidden) continue
    if (el.type === 'shape' && el.fill) layer(el.opacity, undefined, () => fill(el, el.fill!))
    if (el.type !== 'image' || el.logo) continue
    const image = el.src && images.get(el.src)
    layer(el.opacity, el.blend, () => {
      ctx.beginPath()
      ctx.rect(el.x, el.y, el.w, el.h)
      ctx.clip()
      if (image) drawPhoto(ctx, image, el)
      else fill(el, color('photo'))
      ctx.globalAlpha = el.opacity * (el.dark / 100)
      const tone = el.tone ?? '#000000'
      if (el.shade) fade(el, el, shadeStops(el.shade, el.reach), tone)
      else fill(el, tone)
      ctx.globalAlpha = el.opacity
      if (slide.bgOver) spread(el)
    })
  }
  return prefersWhite(averageColor(ctx.getImageData(0, 0, SAMPLE.w, SAMPLE.h).data)) ? 'white' : 'dark'
}

const autoLogoOf = (s: Slide) => s.els.find((e): e is ImageEl => e.type === 'image' && e.logoTone === 'auto')
const toned = (s: Slide, logo: ImageEl, logoTone: 'white' | 'dark'): Slide => ({
  ...s,
  els: s.els.map(e => (e === logo ? { ...logo, logoTone } : e))
})
async function toneFor(slide: Slide, logo: ImageEl, theme: Theme, page: Size) {
  const sources = sourcesOf(slide)
  const images = await Promise.all(sources.map(loadPicture))
  return toneOn(slide, logo, theme, page, new Map(sources.map((src, i) => [src, images[i]])))
}
/** 로고의 색까지 정해진 슬라이드. 이미지로 저장할 때 쓴다 */
export async function settleLogo(slide: Slide, theme: Theme, page: Size) {
  const logo = autoLogoOf(slide)
  return logo ? toned(slide, logo, await toneFor(slide, logo, theme, page)) : slide
}
/** 색을 자동으로 정하는 로고가 있으면 지금 어울리는 색으로 바꾼 슬라이드 */
export function useAutoLogo(slide: Slide, theme: Theme, w: number, h: number): Slide {
  const [tone, setTone] = useState<'white' | 'dark'>('dark')
  const logo = autoLogoOf(slide)
  useEffect(() => {
    if (!logo) return
    let live = true
    void toneFor(slide, logo, theme, { w, h }).then(next => {
      if (live) setTone(next)
    })
    return () => {
      live = false
    }
  }, [slide, logo, theme, w, h])
  return logo ? toned(slide, logo, tone) : slide
}

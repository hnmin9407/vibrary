/** 요소 넣기 */
import { OFFSET, PHOTO_CENTER } from '../config'
import type { El } from '../model/types'
import { elOf } from '../model/groups'
import { LOGO_SLOT, withLogo } from '../model/layout'
import { born, patchEl } from '../model/ops'
import type { Picture } from '../model/theme'
import { newImage, newParagraph, type Piece } from '../model/presets'
import { commit, envOf, finishEdit, get, requestFit, size, slide, toast } from '../store'
import { escape } from '../richtext'
import { setTheme } from './design'
import type { Scope } from './scope'
import { setBackdrop } from './slide'
import { readImage } from '../../storage/imageFile'
import { pickFiles } from '../../storage/pickFiles'

/** 비켜 놓기를 멈추는 아래쪽 여백 */
const FLOOR = 160
/** 같은 자리에 겹쳐 넣지 않게 조금씩 비켜 놓는다 */
function avoidOverlap(el: El): El {
  const taken = (x: number, y: number) => slide().els.some(o => Math.abs(o.x - x) < 2 && Math.abs(o.y - y) < 2)
  let { x, y } = el
  while (taken(x, y) && y < size().h - FLOOR) {
    x += OFFSET
    y += OFFSET
  }
  return { ...el, x, y }
}
export function insert(piece: Piece) {
  finishEdit()
  const els = piece.els.length === 1 ? piece.els.map(avoidOverlap) : piece.els
  const s = slide()
  const next = { ...s, els: [...s.els, ...els], groups: { ...s.groups, ...piece.groups } }
  commit(born(next, [piece.unit]), { sel: [piece.unit] })
  els.forEach(e => e.type === 'text' && requestFit(e.id))
}
export function pasteText(raw: string) {
  const text = raw.trim()
  if (text) insert(newParagraph(escape(text), size()))
}

function insertLogo(picture: Picture) {
  const next = withLogo(slide(), picture, envOf(get().doc, slide()))
  commit(next, { sel: [next.els.find(e => e.slot === LOGO_SLOT)!.id] })
}

interface ImageOptions {
  /** 이 사진을 바꾼다. 없으면 새로 넣는다 */
  replace?: string
  /** 모든 슬라이드에 넣는 로고로 쓴다 */
  shared?: boolean
  /** 이 범위의 슬라이드에 바탕 이미지로 쓴다 */
  backdrop?: Scope
  /** 놓은 자리 */
  at?: { x: number; y: number }
  /** 이 슬라이드에만 로고로 넣는다 */
  logo?: boolean
}
/** 사진을 바꾸면 자리와 크기는 처음으로 돌아간다 */
const fresh = (src: string) => ({ src, px: PHOTO_CENTER, py: PHOTO_CENTER, zoom: undefined })
/** keep: 보이는 부분과 크기를 그대로 둔다. 만드는 동안 다른 슬라이드로 옮겨 갔어도 그 사진 칸에 넣는다. 칸이 없어졌으면 false */
export function fillImage(id: string, src: string, { keep = false } = {}) {
  finishEdit()
  const { doc } = get()
  const at = doc.slides.findIndex(s => elOf(s, id))
  if (at < 0) return false
  commit({ ...doc, slides: doc.slides.with(at, patchEl(doc.slides[at], id, keep ? { src } : fresh(src))) })
  return true
}
export async function placeImage(file: File, { replace, at, logo, shared, backdrop }: ImageOptions = {}) {
  const { cur } = get()
  const picture = await readImage(file).catch(() => null)
  if (!picture) return toast('읽을 수 없는 이미지')
  if (shared) return setTheme({ logo: picture })
  // 읽는 동안 다른 슬라이드로 옮겨 갔으면 넣지 않는다
  if (get().cur !== cur) return
  finishEdit()
  if (backdrop) return setBackdrop(picture.src, backdrop)
  if (logo) return insertLogo(picture)
  const old = replace ? elOf(slide(), replace) : undefined
  if (old?.type !== 'image') return insert(newImage(picture, size(), at))
  commit(patchEl(slide(), old.id, fresh(picture.src)), {
    sel: [old.id]
  })
}
export async function pickFile(options?: ImageOptions) {
  const [file] = await pickFiles({ accept: 'image/*' })
  if (file) await placeImage(file, options)
}

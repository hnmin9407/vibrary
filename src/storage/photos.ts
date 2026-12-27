/** 사진은 작업과 따로 한 번만 저장한다. 작업에는 사진의 이름만 남는다 */
import { ask, transact } from './db'

const PREFIX = 'photo:'
const isName = (src: string) => src.startsWith(PREFIX)

/** 안에 든 모든 사진(src)을 바꾼 값 */
function mapSrc<T>(value: T, to: (src: string) => string): T {
  if (Array.isArray(value)) return value.map(v => mapSrc(v, to)) as T
  if (!value || typeof value !== 'object') return value
  const entries = Object.entries(value).map(([key, v]) => [
    key,
    key === 'src' && typeof v === 'string' ? to(v) : mapSrc(v, to)
  ])
  return Object.fromEntries(entries) as T
}
function srcsIn(value: unknown) {
  const found = new Set<string>()
  mapSrc(value, src => {
    found.add(src)
    return src
  })
  return found
}
/** 저장한 값에 쓰인 사진들의 이름 */
export const photosIn = (value: unknown) => [...srcsIn(value)].filter(isName)

const names = new Map<string, string>()
async function nameOf(src: string) {
  const known = names.get(src)
  if (known) return known
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(src))
  const name = PREFIX + [...new Uint8Array(hash)].map(byte => byte.toString(16).padStart(2, '0')).join('')
  names.set(src, name)
  return name
}

interface Packed<T> {
  value: T
  /** 이름과 사진 */
  photos: Map<string, string>
}
/** 사진을 이름으로 바꾼 값과 그 사진들 */
export async function pack<T>(value: T): Promise<Packed<T>> {
  const srcs = [...srcsIn(value)].filter(src => src && !isName(src))
  const named = new Map(await Promise.all(srcs.map(async src => [src, await nameOf(src)] as const)))
  return { value: mapSrc(value, src => named.get(src) ?? src), photos: new Map([...named].map(([s, n]) => [n, s])) }
}
/** 아직 없는 사진만 저장한다 */
export async function putPhotos(store: IDBObjectStore, photos: Map<string, string>) {
  for (const [name, src] of photos) if (!(await ask(store.getKey(name)))) store.put(src, name)
}
/** 이름을 다시 사진으로 바꾼다 */
export async function unpack<T>(value: T): Promise<T> {
  const wanted = photosIn(value)
  if (!wanted.length) return value
  const srcs = await transact(['photos'], 'readonly', ({ photos }) =>
    Promise.all(wanted.map(name => ask<string | undefined>(photos.get(name))))
  )
  const found = new Map(wanted.map((name, i) => [name, srcs[i]]))
  return mapSrc(value, src => found.get(src) ?? src)
}

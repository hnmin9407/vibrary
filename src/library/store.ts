/** 거래처와 작업의 목록, 그것을 바꾸는 동작 */
import { useSyncExternalStore } from 'react'
import { RATIOS } from '../editor/config'
import { renew, starterDoc } from '../editor/actions'
import { isPrompt } from '../editor/model/layout'
import { DEFAULT_THEME, followMains, mainsOf, startTheme } from '../editor/model/theme'
import type { Doc } from '../editor/model/types'
import { uid } from '../editor/model/uid'
import { plain } from '../editor/richtext'
import { titleIn } from '../manuscript/title'
import * as records from '../storage/records'
import type { Client, Folder, Part, Parts, Work } from '../storage/records'
import { NEW_BRIEF } from '../writing/config'
import type { Brief } from '../writing/types'
import { goClient, goWork } from './place'

export type { Client, ClinicPhoto, Folder, Part, Version, Work } from '../storage/records'

interface Library {
  clients: Client[]
  folders: Folder[]
  works: Work[]
  /** 고른 거래처. 읽을 때는 shownClient를 쓴다 */
  shown: string | null
  /** 열어 둔 폴더 */
  folder: string | null
  /** 방금 만들어 이름을 쓸 폴더 */
  fresh: string | null
  /** 끌고 있는 작업을 받을 폴더나 거래처 */
  over: string | null
  /** 다른 PC에서 고쳐 새로 받은 횟수. 열어 둔 편집 화면이 다시 읽는다 */
  pulls: Record<string, number>
}
/** 고른 거래처는 이 PC에만 기억한다 */
const SHOWN_KEY = 'client'
let state: Library = {
  clients: [],
  folders: [],
  works: [],
  shown: localStorage.getItem(SHOWN_KEY),
  folder: null,
  fresh: null,
  over: null,
  pulls: {}
}
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
const set = (patch: Partial<Library>) => {
  state = { ...state, ...patch }
  for (const listener of listeners) listener()
}
export const library = () => state
export const useLibrary = <T>(pick: (s: Library) => T): T => useSyncExternalStore(subscribe, () => pick(state))
/** 보고 있는 거래처. 고른 것이 지워졌으면 첫 거래처 */
export const shownClient = ({ clients, shown }: Library): Client | undefined =>
  clients.find(c => c.id === shown) ?? clients[0]
export function show(shown: string) {
  localStorage.setItem(SHOWN_KEY, shown)
  set({ shown, folder: null, fresh: null })
}
export function aim(over: string | null) {
  if (over !== state.over) set({ over })
}
export const openFolder = (folder: string | null) => set({ folder, fresh: null })

export const clientOf = (id: string) => state.clients.find(c => c.id === id)
export const workOf = (id: string) => state.works.find(w => w.id === id)
const swap = <T extends { id: string }>(list: T[], next: T) => list.map(o => (o.id === next.id ? next : o))

const UNTITLED = '제목 없음'
/** 직접 쓴 제목이 없으면 원고의 제목, 그것도 없으면 첫 슬라이드에 쓴 제목 */
export function titleOf({
  title,
  manuscript,
  doc,
  unstarted
}: Pick<Work, 'title' | 'manuscript' | 'doc' | 'unstarted'>) {
  const first = !unstarted && doc.slides[0].els.find(e => e.type === 'text' && e.slot === 'title')
  const text =
    first && first.type === 'text' && !isPrompt(first.html) ? plain(first.html).replace(/\s+/g, ' ').trim() : ''
  return title ?? (titleIn(manuscript) || text || UNTITLED)
}

/** 마지막으로 고친 쪽 */
export const lastPart = ({ savedAt }: Work): Part =>
  (savedAt?.manuscript ?? 0) > (savedAt?.doc ?? 0) ? 'manuscript' : 'doc'

/* ---------- 거래처 ---------- */
const freshClient = (patch: Partial<Client>): Client => ({
  id: uid('c'),
  name: `거래처 ${state.clients.length + 1}`,
  theme: DEFAULT_THEME,
  w: RATIOS[0].w,
  h: RATIOS[0].h,
  favorites: [],
  createdAt: Date.now(),
  ...patch
})
export async function addClient() {
  const client = freshClient({})
  await records.putClient(client)
  set({ clients: [...state.clients, client] })
  show(client.id)
  goClient()
}
async function editClient(id: string, patch: Partial<Client>) {
  const client = clientOf(id)
  if (!client) return
  const next = { ...client, ...patch }
  set({ clients: swap(state.clients, next) })
  await records.putClient(next)
}
/** 작업의 모든 이미지를 이 색으로 본다 */
export async function showWorkIn(id: string, main: string) {
  await saving.catch(() => {})
  const { doc } = workOf(id)!
  await patchWork(id, { doc: { ...doc, theme: { ...doc.theme, main, mains: [...mainsOf(doc.theme)] } } })
}
/** 거래처의 색을 따르던 작업은 바뀐 색을 입는다 */
export async function saveClient(id: string, patch: Partial<Client>) {
  const { theme: before } = clientOf(id)!
  await editClient(id, patch)
  await saving.catch(() => {})
  const { theme: after } = clientOf(id)!
  for (const { id: work, clientId, doc } of state.works) {
    const theme = clientId === id ? followMains(doc.theme, before, after) : doc.theme
    if (theme !== doc.theme) await patchWork(work, { doc: { ...doc, theme } })
  }
}
/** 안에 든 폴더와 작업까지 지운다 */
export async function removeClient(id: string) {
  await records.dropClient(id)
  set({
    clients: state.clients.filter(c => c.id !== id),
    folders: state.folders.filter(f => f.clientId !== id),
    works: state.works.filter(w => w.clientId !== id)
  })
}
export function toggleFavorite(id: string, layout: string) {
  const { favorites } = clientOf(id)!
  const next = favorites.includes(layout) ? favorites.filter(f => f !== layout) : [...favorites, layout]
  return editClient(id, { favorites: next })
}

/* ---------- 폴더 ---------- */
async function makeFolder(clientId: string, name: string) {
  const now = Date.now()
  const folder: Folder = { id: uid('f'), clientId, name, createdAt: now, updatedAt: now }
  await records.putFolder(folder)
  set({ folders: [...state.folders, folder] })
  return folder.id
}
/** 폴더를 만들어 연다. works를 주면 그 작업들을 넣는다 */
export async function addFolder(clientId: string, works: Work[] = []) {
  const id = await makeFolder(clientId, '새 폴더')
  for (const work of works) await moveWork(work.id, id)
  set({ folder: id, fresh: id })
}
/** 안에 든 작업까지 복사한다 */
export async function copyFolder({ id, name, clientId }: Folder, to = clientId) {
  const inside = state.works.filter(w => w.folderId === id)
  const folderId = await makeFolder(to, to === clientId ? copyName(name) : name)
  for (const work of inside) await copyWork(work, { clientId: to, folderId })
  return folderId
}
export async function editFolder(folder: Folder, patch: Partial<Pick<Folder, 'name' | 'starred'>>) {
  const next = { ...folder, ...patch, updatedAt: Date.now() }
  set({ folders: swap(state.folders, next) })
  await records.putFolder(next)
}
/** 안에 있던 작업은 거래처에 남는다 */
export async function removeFolder(id: string) {
  await records.dropFolder(id)
  set({
    folders: state.folders.filter(f => f.id !== id),
    works: state.works.map(w => (w.folderId === id ? { ...w, folderId: undefined } : w))
  })
  openFolder(null)
}

/* ---------- 작업 ---------- */
export async function addWork(clientId: string, folderId?: string) {
  const { theme, w, h } = clientOf(clientId)!
  const work = await records.createWork({
    clientId,
    folderId,
    title: null,
    doc: await starterDoc(startTheme(theme), { w, h }),
    unstarted: true
  })
  // 먼저 옮겨 두어, 새 작업이 보관함에 보이기 전에 창이 뜨게 한다
  goWork(work.id, 'manuscript')
  set({ works: [...state.works, work] })
}
const copyName = (name: string) => `${name} 복사본`
/** 같은 곳에 복사할 때만 이름을 다르게 한다 */
export async function copyWork(work: Work, to: Pick<Work, 'clientId' | 'folderId'> = work) {
  const { doc, manuscript, brief, unstarted } = work
  const { clientId, folderId } = to
  const same = clientId === work.clientId && folderId === work.folderId
  const title = same ? copyName(titleOf(work)) : work.title
  const copy = await records.createWork({ clientId, folderId, doc, manuscript, brief, unstarted, title })
  set({ works: [...state.works, copy] })
  return copy.id
}
export async function removeWork(id: string) {
  await records.dropWork(id)
  set({ works: state.works.filter(w => w.id !== id) })
}
/** 비우면 다시 원고나 첫 슬라이드의 제목을 따른다 */
export async function renameWork(id: string, text: string) {
  await patchWork(id, { title: text.trim() || null })
}
/** 폴더에 넣는다. 폴더가 없으면 꺼낸다 */
export const moveWork = (id: string, folderId?: string) => patchWork(id, { folderId })
export const editBrief = (id: string, patch: Partial<Brief>) =>
  patchWork(id, { brief: { ...(workOf(id)!.brief ?? NEW_BRIEF), ...patch } })
/** 원고 없이 이미지부터 만든다 */
export const startImages = (id: string) => patchWork(id, { unstarted: false })
async function patchWork(id: string, patch: Parameters<typeof records.patchWork>[1]) {
  set({ works: state.works.map(w => (w.id === id ? { ...w, ...patch } : w)) })
  await records.patchWork(id, patch)
}
export const openDoc = (doc: Doc) => records.openDoc(doc, renew)
/** 첫 슬라이드만 남긴 글 */
export const openCover = (doc: Doc) => openDoc({ ...doc, slides: doc.slides.slice(0, 1) })
/** 마지막 저장. 저장은 차례로 하고, 작업은 저장이 끝난 뒤에 읽는다 */
let saving: Promise<unknown> = Promise.resolve()
export function saveWork<P extends Part>(id: string, part: P, value: Parts[P], options?: { keep: boolean }) {
  const save = async () => {
    const saved = await records.savePart(id, part, value, options)
    const now = workOf(id)
    // 저장하는 동안 바뀐 폴더와 제목, 원고 준비는 지금 것을 지킨다
    if (saved && now)
      set({
        works: swap(state.works, {
          ...saved,
          folderId: now.folderId,
          title: now.title,
          brief: now.brief,
          unstarted: saved.unstarted && now.unstarted
        })
      })
  }
  const next = saving.then(save, save)
  saving = next
  return next
}
export async function openWork(id: string) {
  await saving.catch(() => {})
  return openDoc(workOf(id)!.doc)
}
export async function openManuscript(id: string) {
  await saving.catch(() => {})
  return workOf(id)!.manuscript
}
export const versionsOf = records.readVersions

/* ---------- 처음 열 때 ---------- */
/** 보관함이 없던 때의 작업을 첫 작업으로 옮긴다 */
async function adoptDraft() {
  const draft = await records.readDraft()
  if (!draft) return
  const doc = await records.openDoc(draft, renew)
  const client = freshClient({ theme: doc.theme, w: doc.w, h: doc.h })
  const work = await records.createWork({ clientId: client.id, title: null, doc }, client)
  set({ clients: [...state.clients, client], works: [...state.works, work] })
  show(client.id)
  goWork(work.id, 'doc')
}
const byMade = (a: Client | Folder, b: Client | Folder) => a.createdAt - b.createdAt
export async function reload(more: Partial<Library> = {}) {
  const { clients, folders, works } = await records.readAll()
  set({ clients: clients.toSorted(byMade), folders: folders.toSorted(byMade), works, ...more })
}
/** 서버에서 받은 것을 보인다 */
export async function pullWorks(ids: string[]) {
  await saving.catch(() => {})
  const { pulls } = state
  // 지운 작업의 편집 화면이 함께 닫히게 한 번에 바꾼다
  await reload({ pulls: { ...pulls, ...Object.fromEntries(ids.map(id => [id, (pulls[id] ?? 0) + 1])) } })
}
export async function openLibrary() {
  await reload()
  await adoptDraft()
  await records.sweepPhotos()
}

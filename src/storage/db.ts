/** 이 PC의 저장소. 서버에 올릴 것은 바꿀 때마다 outbox에 함께 적어 둔다 */
const NAME = 'blog-studio'
const VERSION = 4

/** draft: 보관함이 없던 때에 작업 하나를 두던 곳 */
type StoreName = 'kv' | 'clients' | 'folders' | 'works' | 'versions' | 'photos'
/** 서버와 백업 파일에도 두는 것 */
export const KINDS = ['clients', 'folders', 'works', 'versions', 'photos'] satisfies StoreName[]
export type Kind = (typeof KINDS)[number]
const isKind = (name: StoreName): name is Kind => (KINDS as StoreName[]).includes(name)

/** 서버에 아직 올리지 않은 것 하나 */
export interface Waiting {
  kind: Kind
  id: string
  /** 고친 때 */
  at: number
}
export const keyOf = ({ kind, id }: Pick<Waiting, 'kind' | 'id'>) => `${kind}:${id}`
export const note = (outbox: IDBObjectStore, waiting: Waiting) => outbox.put(waiting, keyOf(waiting))

/** 언제 고친 기록인지 */
export const timeOf = (value: unknown) => {
  const { updatedAt = 0, createdAt = 0, at = 0 } = value as Record<string, number | undefined>
  return Math.max(updatedAt, createdAt, at)
}

function build({ result: db, transaction }: IDBOpenDBRequest, from: number) {
  if (from < 1) db.createObjectStore('kv')
  if (from < 2) {
    db.createObjectStore('clients', { keyPath: 'id' })
    db.createObjectStore('works', { keyPath: 'id' })
    db.createObjectStore('versions', { keyPath: 'id' }).createIndex('workId', 'workId')
    db.createObjectStore('photos')
  }
  if (from < 3) db.createObjectStore('folders', { keyPath: 'id' })
  if (from < 4) {
    // 서버가 없던 때에 만든 것도 모두 올린다
    const outbox = db.createObjectStore('outbox')
    for (const kind of KINDS)
      transaction!.objectStore(kind).openCursor().onsuccess = e => {
        const cursor = (e.target as IDBRequest<IDBCursorWithValue | null>).result
        if (!cursor) return
        note(outbox, { kind, id: String(cursor.primaryKey), at: kind === 'photos' ? 0 : timeOf(cursor.value) })
        cursor.continue()
      }
  }
}
const open = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(NAME, VERSION)
    request.onupgradeneeded = e => build(request, e.oldVersion)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

/** 요청 하나의 결과 */
export const ask = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

type Stores = Record<StoreName | 'outbox', IDBObjectStore>
/** 넣고 지울 때마다 서버에 올릴 것으로 적는 저장소 */
function tracked(store: IDBObjectStore, kind: Kind, outbox: IDBObjectStore) {
  const mark = (id: IDBValidKey) => note(outbox, { kind, id: String(id), at: Date.now() })
  const changes: Partial<IDBObjectStore> = {
    put(value: unknown, key?: IDBValidKey) {
      mark(key ?? (value as { id: string }).id)
      return store.put(value, key)
    },
    delete(key: IDBValidKey) {
      mark(key)
      return store.delete(key)
    }
  }
  return new Proxy(store, {
    get(target, name) {
      const own = changes[name as keyof IDBObjectStore] ?? Reflect.get(target, name, target)
      return typeof own === 'function' ? own.bind(target) : own
    }
  })
}
let changed = () => {}
/** 서버에 올릴 것이 생길 때마다 부른다 */
export const onChange = (listener: () => void) => void (changed = listener)

interface TransactOptions {
  /** 서버에서 받은 것을 넣을 때처럼, 다시 올리지 않는다 */
  quiet?: boolean
}
/** 모두 저장되거나 하나도 저장되지 않는다. work에서는 저장소의 요청만 기다린다 */
export async function transact<T>(
  names: StoreName[],
  mode: IDBTransactionMode,
  work: (s: Stores) => Promise<T>,
  { quiet = false }: TransactOptions = {}
) {
  const db = await open()
  try {
    const transaction = db.transaction([...names, 'outbox'], mode)
    const done = new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve()
      transaction.onerror = transaction.onabort = () => reject(transaction.error)
    })
    const outbox = transaction.objectStore('outbox')
    const tracks = mode === 'readwrite' && !quiet
    const storeOf = (name: StoreName) => {
      const store = transaction.objectStore(name)
      return tracks && isKind(name) ? tracked(store, name, outbox) : store
    }
    const stores = Object.fromEntries([['outbox', outbox], ...names.map(name => [name, storeOf(name)])]) as Stores
    const worked = work(stores).catch(e => {
      transaction.abort()
      throw e
    })
    const [result] = await Promise.all([worked, done])
    if (tracks && names.some(isKind)) changed()
    return result
  } finally {
    db.close()
  }
}

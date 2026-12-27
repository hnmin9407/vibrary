/** 이 PC의 저장소. 보관함을 서버로 옮기면 이 폴더만 바꾼다 */
const NAME = 'blog-studio'
const VERSION = 3

/** draft: 보관함이 없던 때에 작업 하나를 두던 곳 */
export type StoreName = 'kv' | 'clients' | 'folders' | 'works' | 'versions' | 'photos'

function build(db: IDBDatabase, from: number) {
  if (from < 1) db.createObjectStore('kv')
  if (from < 2) {
    db.createObjectStore('clients', { keyPath: 'id' })
    db.createObjectStore('works', { keyPath: 'id' })
    db.createObjectStore('versions', { keyPath: 'id' }).createIndex('workId', 'workId')
    db.createObjectStore('photos')
  }
  if (from < 3) db.createObjectStore('folders', { keyPath: 'id' })
}
const open = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(NAME, VERSION)
    request.onupgradeneeded = e => build(request.result, e.oldVersion)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

/** 요청 하나의 결과 */
export const ask = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

type Stores = Record<StoreName, IDBObjectStore>
/** 모두 저장되거나 하나도 저장되지 않는다. work에서는 저장소의 요청만 기다린다 */
export async function transact<T>(names: StoreName[], mode: IDBTransactionMode, work: (s: Stores) => Promise<T>) {
  const db = await open()
  try {
    const transaction = db.transaction(names, mode)
    const done = new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve()
      transaction.onerror = transaction.onabort = () => reject(transaction.error)
    })
    const stores = Object.fromEntries(names.map(name => [name, transaction.objectStore(name)])) as Stores
    const worked = work(stores).catch(e => {
      transaction.abort()
      throw e
    })
    const [result] = await Promise.all([worked, done])
    return result
  } finally {
    db.close()
  }
}

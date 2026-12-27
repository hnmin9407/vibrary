/** Firebase와 잇는다. 로그인, 기록(Firestore), 사진(Cloud Storage) */
import { gunzipSync, gzipSync, strFromU8, strToU8 } from 'fflate'
import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth'
import {
  Bytes,
  collection,
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where
} from 'firebase/firestore'
import { deleteObject, getBytes, getStorage, ref, uploadBytes } from 'firebase/storage'
import { keyOf } from '../storage/db'
import type { Cloud, Row } from '../storage/sync'
import { API_KEY, PROJECT } from './config'

const app = initializeApp({
  apiKey: API_KEY,
  projectId: PROJECT,
  authDomain: `${PROJECT}.firebaseapp.com`,
  storageBucket: `${PROJECT}.firebasestorage.app`
})
const auth = getAuth(app)
const db = getFirestore(app)
const storage = getStorage(app)
/** 거의 같은 때에 적힌 것을 빠뜨리지 않게 겹쳐 받는 시간 */
const OVERLAP_MS = 60_000

export const watchUser = (listener: (user: User | null) => void) => onAuthStateChanged(auth, listener)
export function login() {
  const google = new GoogleAuthProvider()
  google.setCustomParameters({ prompt: 'select_account' })
  return signInWithPopup(auth, google)
}
export const logout = () => signOut(auth)

const codeOf = (e: unknown) => (e as { code?: string }).code
/** 쓸 수 있게 허용한 계정인지 */
export async function isMember({ email }: User) {
  try {
    return !!email && (await getDoc(doc(db, 'members', email))).exists()
  } catch (e) {
    if (codeOf(e) === 'permission-denied') return false
    throw e
  }
}

/** 기록 하나의 크기에 한도(1MiB)가 있어 줄여서 적는다 */
const squeeze = (value: unknown) => Bytes.fromUint8Array(gzipSync(strToU8(JSON.stringify(value))))
const unsqueeze = (bytes: Bytes) => JSON.parse(strFromU8(gunzipSync(bytes.toUint8Array()))) as unknown

export function cloudOf(uid: string): Cloud {
  const records = collection(db, 'users', uid, 'records')
  const photo = (name: string) => ref(storage, `users/${uid}/photos/${name.replace(':', '-')}`)
  return {
    write: ({ body, ...row }) =>
      setDoc(doc(records, keyOf(row)), { ...row, body: body && squeeze(body), changedAt: serverTimestamp() }),
    follow: (since, tell, fail) =>
      onSnapshot(
        query(
          records,
          where('changedAt', '>', Timestamp.fromMillis(Math.max(0, since - OVERLAP_MS))),
          orderBy('changedAt')
        ),
        { includeMetadataChanges: true },
        snapshot => {
          const docs = snapshot
            .docChanges()
            .filter(({ type, doc }) => type !== 'removed' && !doc.metadata.hasPendingWrites)
            .map(({ doc }) => doc.data())
          const rows = docs.map(({ kind, id, at, device, body }) => ({
            ...({ kind, id, at, device } as Omit<Row, 'body'>),
            body: body && unsqueeze(body as Bytes)
          }))
          const until = Math.max(0, ...docs.map(({ changedAt }) => (changedAt as Timestamp).toMillis()))
          const settled = !snapshot.metadata.fromCache
          if (rows.length || settled) tell(rows, until, settled)
        },
        fail
      ),
    putPhoto: async (name, src) => void (await uploadBytes(photo(name), gzipSync(strToU8(src)))),
    getPhoto: async name => {
      try {
        return strFromU8(gunzipSync(new Uint8Array(await getBytes(photo(name)))))
      } catch (e) {
        if (codeOf(e) === 'storage/object-not-found') return
        throw e
      }
    },
    dropPhoto: name =>
      deleteObject(photo(name)).catch(e => {
        if (codeOf(e) !== 'storage/object-not-found') throw e
      })
  }
}

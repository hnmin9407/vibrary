/** 보관함을 파일로 저장하고 불러오기 */
import { readBackup, writeBackup, writeBackupTime } from '../storage/backup'
import { download } from '../storage/download'
import { pickFiles } from '../storage/pickFiles'
import { reload } from './store'

const EXTENSION = '.vibrary'

/** 저장한 때를 돌려준다 */
export async function saveBackup() {
  const now = Date.now()
  const day = new Intl.DateTimeFormat('sv').format(now)
  download(`Vibrary Studio ${day}${EXTENSION}`, await writeBackup())
  await writeBackupTime(now)
  return now
}
/** 파일을 고르지 않았으면 false */
export async function loadBackup() {
  const [file] = await pickFiles({ accept: EXTENSION })
  if (!file) return false
  await readBackup(file)
  await reload()
  return true
}

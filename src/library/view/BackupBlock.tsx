/** 설정의 백업: 보관함 전체를 파일로 저장하고 불러온다 */
import { useEffect, useState } from 'react'
import { DatabaseBackup } from 'lucide-react'
import { toast } from '../../editor/store'
import { readBackupTime } from '../../storage/backup'
import { loadBackup, saveBackup } from '../backup'
import { Row } from './client/Row'

const WHEN = new Intl.DateTimeFormat('ko', { dateStyle: 'long', timeStyle: 'short' })
const guard = (run: () => Promise<unknown>, problem: string) => void run().catch(() => toast(problem))

export function BackupBlock() {
  /** null: 아직 읽지 않음, undefined: 백업한 적 없음 */
  const [last, setLast] = useState<number | null | undefined>(null)
  useEffect(() => guard(async () => setLast(await readBackupTime()), '불러오지 못함'), [])
  const save = async () => setLast(await saveBackup())
  const restore = async () => {
    if (await loadBackup()) toast('불러옴')
  }
  if (last === null) return null
  return (
    <section>
      <h3>백업</h3>
      <Row
        Icon={DatabaseBackup}
        label="마지막 백업"
        note={last ? WHEN.format(last) : '없음'}
        aside={
          <div className="row-actions">
            <button type="button" className="btn" onClick={() => guard(save, '저장하지 못함')}>
              백업 저장
            </button>
            <button type="button" className="btn" onClick={() => guard(restore, '불러오지 못함')}>
              백업 불러오기
            </button>
          </div>
        }
      />
    </section>
  )
}

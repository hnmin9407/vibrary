import { useEffect, useState } from 'react'
import { useOpenWork } from './open'
import { versionsOf, type Part, type Version } from './store'

/** 열려 있는 작업의 지난 모습들. 저장할 때마다 새로 읽는다 */
export function useVersions<P extends Part>(part: P) {
  const work = useOpenWork()
  const [versions, setVersions] = useState<Version<P>[]>([])
  useEffect(() => {
    let live = true
    void versionsOf(work.id, part).then(list => {
      if (live) setVersions(list)
    })
    return () => {
      live = false
    }
  }, [work, part])
  return versions
}
const WHEN = new Intl.DateTimeFormat('ko', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })
export const whenOf = ({ at }: { at: number }) => WHEN.format(at)

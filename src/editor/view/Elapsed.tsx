/** 시작한 뒤로 지난 시간. 1초마다 올라간다 */
import { useEffect, useState } from 'react'

const SECOND = 1000
const secondsFrom = (since: number) => Math.max(0, Math.floor((Date.now() - since) / SECOND))

export function Elapsed({ since }: { since: number }) {
  const [seconds, setSeconds] = useState(() => secondsFrom(since))
  useEffect(() => {
    const timer = setInterval(() => setSeconds(secondsFrom(since)), SECOND)
    return () => clearInterval(timer)
  }, [since])
  return (
    <time className="elapsed">
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
    </time>
  )
}

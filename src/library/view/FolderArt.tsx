import { useId } from 'react'
import { Sheet } from './Sheet'

const FRONT =
  'M28 131H258Q284 131 299 150L326 185Q341 204 366 204H500Q530 204 528 234L514 428Q511 458 481 458H50Q20 458 18 428L0 162Q-1 131 28 131Z'

/** 꽂힌 종이. 앞장에만 글이 있다 */
const Sheets = () => (
  <>
    <rect className="doc-behind" width={180} height={320} rx={36} transform="translate(300 72) rotate(7)" />
    <rect className="doc-behind" width={188} height={320} rx={36} transform="translate(212 42) rotate(2)" />
    <g transform="translate(40 72) rotate(-14) scale(1.29)">
      <Sheet h={248} />
    </g>
  </>
)

/** 앞면이 유리인 폴더. 든 작업이 있으면 종이가 꽂혀 있고 앞면에 흐리게 비친다 */
export function FolderArt({ filled }: { filled: boolean }) {
  const id = useId()
  return (
    <svg className="folder-art" viewBox="0 0 529 460" data-filled={filled} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}front`} x2="0" y2="1">
          <stop className="top" />
          <stop className="bottom" offset="1" />
        </linearGradient>
        <filter id={`${id}blur`}>
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <clipPath id={`${id}clip`}>
          <path d={FRONT} />
        </clipPath>
      </defs>
      <rect className="back" x="20" y="31" width="490" height="400" rx="30" />
      {filled && <Sheets />}
      <g className="front" clipPath={`url(#${id}clip)`}>
        <path d={FRONT} fill={`url(#${id}front)`} />
        {filled && (
          <g className="through" filter={`url(#${id}blur)`}>
            <Sheets />
          </g>
        )}
        <path className="rim" d={FRONT} />
      </g>
    </svg>
  )
}

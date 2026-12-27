import { Sheet, SHEET_ROUND, SHEET_W } from './Sheet'

const H = 278
/** 뒷장이 앞장 위로 나오지 않게 낮춘 높이 */
const DROP = 44

/** 뒤에 한 장이 비스듬히 겹친 문서 */
export const DocumentArt = () => (
  <svg className="document-art" viewBox={`0 0 ${SHEET_W + 50} ${H}`} aria-hidden="true">
    <rect
      className="doc-behind"
      y={DROP}
      width={SHEET_W}
      height={H - DROP}
      rx={SHEET_ROUND}
      transform={`rotate(11 ${SHEET_W} ${H})`}
    />
    <Sheet h={H} />
  </svg>
)

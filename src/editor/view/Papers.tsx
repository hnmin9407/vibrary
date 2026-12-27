/** 비치는 종이 두 장. 빈 화면과 기다리는 화면의 그림 */
export const Papers = () => (
  <svg viewBox="0 0 96 80" aria-hidden="true">
    <rect className="behind" x="46" y="9" width="40" height="60" rx="7" transform="rotate(14 66 39)" />
    <rect className="front" x="10" y="4" width="54" height="68" rx="8" />
    <path pathLength={1} d="M21 22h32" />
    <path pathLength={1} d="M21 36h20" />
  </svg>
)

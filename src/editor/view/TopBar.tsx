import type { ReactNode } from 'react'

interface TopBarProps {
  problem?: string | null
  /** 왼쪽에 보이는 이름 */
  start: ReactNode
  middle?: ReactNode
  children?: ReactNode
}
export const TopBar = ({ problem, start, middle, children }: TopBarProps) => (
  <header className="topbar">
    <div>{start}</div>
    <div>{middle}</div>
    <div>
      <span className="problem" role="status">
        {problem}
      </span>
      {children}
    </div>
  </header>
)

/** 편집 창 바깥의 화면 틀 */
import type { ReactNode } from 'react'
import { useOpenedPlace } from '../open'
import { SideMenu, type Screen } from './SideMenu'

export function Frame({ screen, children }: { screen: Screen; children: ReactNode }) {
  const covered = !!useOpenedPlace()
  return (
    <div className="app library" inert={covered}>
      <SideMenu screen={screen} />
      {children}
    </div>
  )
}

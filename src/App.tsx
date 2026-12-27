/** 로그인을 확인하고, 보관함을 읽고, 주소에 적힌 곳을 연다 */
import { useEffect, useState } from 'react'
import { join, useSession, watchSession } from './cloud/session'
import { LoginScreen } from './cloud/view/LoginScreen'
import { loadHeld } from './editor/fonts'
import { Toast } from './editor/view/Toast'
import { Tooltip } from './editor/view/Tooltip'
import { useOpenedPlace } from './library/open'
import { usePlace, type Place } from './library/place'
import { openLibrary } from './library/store'
import { ClientScreen } from './library/view/ClientScreen'
import { Frame } from './library/view/Frame'
import { LibraryScreen } from './library/view/LibraryScreen'
import { SettingsScreen } from './library/view/SettingsScreen'
import { WorkWindow } from './library/view/WorkWindow'

/** 로그인해야 보관함을 연다 */
export function App() {
  const { at } = useSession()
  useEffect(() => void watchSession(), [])
  if (at === 'checking') return null
  return at === 'out' ? <LoginScreen /> : <Library />
}

function Library() {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const place = usePlace()
  const opened = useOpenedPlace()
  useEffect(() => {
    join()
      .then(openLibrary)
      .then(
        () => setState('ready'),
        () => setState('failed')
      )
      .then(loadHeld)
  }, [])
  if (state === 'loading') return null
  if (state === 'failed') return <p className="failed">불러오지 못함</p>
  return (
    <>
      <Frame menu={place.at === 'client' || place.at === 'settings' ? place.at : 'blog'}>
        <Screen place={place} />
      </Frame>
      <WorkWindow place={opened} />
      <Toast />
      <Tooltip />
    </>
  )
}

function Screen({ place }: { place: Place }) {
  if (place.at === 'client') return <ClientScreen id={place.id} />
  return place.at === 'settings' ? <SettingsScreen /> : <LibraryScreen />
}

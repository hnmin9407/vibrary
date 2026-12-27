/** 거래처의 로고. 이미지에 쓰이는 세 가지 색으로 보인다 */
import { Plus, RefreshCw, Stamp } from 'lucide-react'
import { pickFile, setTheme } from '../../../editor/actions'
import { LOGO_TONES } from '../../../editor/model/theme'
import { useEditor } from '../../../editor/store'
import { LOGO_FILTER } from '../../../editor/view/slide/shapes'
import { RemoveButton } from '../RemoveButton'
import { Row } from './Row'

/** 바탕에 따라 정해지는 자동은 빼고 보인다 */
const TONES = LOGO_TONES.filter(({ value }) => value !== 'auto')

export function LogoRow() {
  const logo = useEditor(s => s.doc.theme.logo)
  const Icon = logo ? RefreshCw : Plus
  const actions = (
    <span className="row-actions">
      <button type="button" className="btn" onClick={() => pickFile({ shared: true })}>
        <Icon size={15} />
        {logo ? '로고 바꾸기' : '로고 추가'}
      </button>
      {logo && <RemoveButton label="로고 삭제" remove={() => setTheme({ logo: null })} />}
    </span>
  )
  return (
    <Row Icon={Stamp} label="로고" note="새로 만드는 이미지에 자동으로 들어갑니다." aside={actions}>
      {logo && (
        <div className="logo-tones">
          {TONES.map(({ value, name }) => (
            <figure key={value}>
              <div data-tone={value}>
                <img src={logo.src} alt="" style={{ filter: LOGO_FILTER[value] }} />
              </div>
              <figcaption>{name}</figcaption>
            </figure>
          ))}
        </div>
      )}
    </Row>
  )
}

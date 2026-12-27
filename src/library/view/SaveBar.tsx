/** 설정 화면의 아래에 늘 보이는 저장 줄 */
interface SaveBarProps {
  /** 저장하지 않은 것이 있는지 */
  unsaved: boolean
  disabled?: boolean
  save: () => void
}
export const SaveBar = ({ unsaved, disabled, save }: SaveBarProps) => (
  <footer>
    <span role="status">{unsaved && '저장 안 됨'}</span>
    <button type="button" className="btn main" disabled={disabled} onClick={save}>
      저장
    </button>
  </footer>
)

/** 진행 바. 얼마나 되었는지 모르면 움직이기만 한다 */
interface ProgressBarProps {
  label: string
  done?: number
  total?: number
}
export const ProgressBar = ({ label, done = 0, total }: ProgressBarProps) => (
  <div className="progress" role="progressbar" aria-label={label} aria-valuemax={total} aria-valuenow={total && done}>
    {total && <i style={{ width: `${(done / total) * 100}%` }} />}
  </div>
)

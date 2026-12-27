import { useEditor } from '../store'

export function Toast() {
  const message = useEditor(s => s.toast)
  return (
    <div className="toast" role="status" aria-live="polite" data-on={!!message}>
      {message}
    </div>
  )
}

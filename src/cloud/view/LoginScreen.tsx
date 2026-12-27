/** 로그인 화면 */
import { useState } from 'react'
import { signIn, useSession } from '../session'

export function LoginScreen() {
  const { problem } = useSession()
  const [busy, setBusy] = useState(false)
  const start = async () => {
    setBusy(true)
    await signIn()
    setBusy(false)
  }
  return (
    <main className="login">
      <h1 className="brand">
        Vibrary <small>STUDIO</small>
      </h1>
      <button className="btn" disabled={busy} onClick={start}>
        <GoogleMark />
        Google로 로그인
      </button>
      <p role="status">{problem}</p>
    </main>
  )
}
const GoogleMark = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
    <path
      fill="#4285F4"
      d="M45.1 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8a10.1 10.1 0 0 1-4.4 6.6v5.5h7.1c4.2-3.8 6.6-9.5 6.6-16.1z"
    />
    <path fill="#34A853" d="M24 46c6 0 11-2 14.6-5.4l-7.1-5.5a13.3 13.3 0 0 1-19.8-7H4.3v5.7A22 22 0 0 0 24 46z" />
    <path fill="#FBBC05" d="M11.7 28.1a13.2 13.2 0 0 1 0-8.2v-5.7H4.3a22 22 0 0 0 0 19.6z" />
    <path
      fill="#EA4335"
      d="M24 10.8c3.2 0 6.1 1.1 8.4 3.3l6.3-6.3A22 22 0 0 0 4.3 14.2l7.4 5.7A13.1 13.1 0 0 1 24 10.8z"
    />
  </svg>
)

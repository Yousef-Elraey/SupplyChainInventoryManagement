import { useState } from 'react'
import { Boxes, LogIn } from 'lucide-react'
import { useAuth } from '../auth.jsx'
import { Button, Field } from '../components/ui.jsx'

// Demo accounts created by the Flyway migration V2 (for the presentation only)
const DEMO = [
  ['admin', 'admin123', 'Admin'],
  ['owner', 'owner123', 'Owner'],
  ['wmanager', 'wm123', 'Warehouse manager'],
  ['wemployee', 'we123', 'Warehouse employee'],
  ['pmanager', 'pm123', 'Procurement manager'],
  ['pemployee', 'pe123', 'Procurement employee'],
]

export default function Login() {
  const { login, notice } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await login(username, password)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login">
      <section className="login-side">
        <div className="brand-mark" style={{ width: 46, height: 46 }}>
          <Boxes size={26} color="#fff" aria-hidden="true" />
        </div>
        <h1>Know what is in every warehouse.</h1>
        <ul>
          <li>Stock levels across all warehouses, always up to date</li>
          <li>Low-stock alerts with a suggested reorder quantity</li>
          <li>Purchase orders from request to goods receiving</li>
          <li>A full audit trail: who did what, and when</li>
        </ul>
      </section>
      <section className="login-main">
        <form className="login-card" onSubmit={submit}>
          <h2>Log in</h2>
          <p className="muted" style={{ marginTop: 0 }}>Use your account to continue.</p>
          {notice && !error && <div className="alert err" role="alert">{notice}</div>}
          {error && <div className="alert err" role="alert">{error}</div>}
          <Field label="Username">
            <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required autoFocus />
          </Field>
          <Field label="Password">
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          </Field>
          <Button icon={LogIn} disabled={busy} style={{ width: '100%' }}>{busy ? 'Logging in...' : 'Log in'}</Button>
          <div className="demo">
            <p>Demo accounts: click one to fill the form</p>
            <div className="chips">
              {DEMO.map(([u, p, label]) => (
                <button type="button" key={u} className="chip" onClick={() => { setUsername(u); setPassword(p) }}>
                  {label}
                </button>
              ))}
            </div>
          </div>
        </form>
      </section>
    </div>
  )
}

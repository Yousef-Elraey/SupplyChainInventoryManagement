import { useState } from 'react'
import { Boxes, LogIn } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../auth.jsx'
import { errorMessage, translateServerMessage } from '../i18n/errors.js'
import LanguageSwitcher from '../components/LanguageSwitcher.jsx'
import { Button, Field } from '../components/ui.jsx'

// Demo accounts created by the Flyway migration V2 (for the presentation only). Their names are in login.demo.<username>
const DEMO = [
  ['admin', 'admin123'],
  ['owner', 'owner123'],
  ['wmanager', 'wm123'],
  ['wemployee', 'we123'],
  ['pmanager', 'pm123'],
  ['pemployee', 'pe123'],
]
const FEATURES = ['stock', 'alerts', 'orders', 'audit']

export default function Login() {
  const { t } = useTranslation()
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
      setError(errorMessage(err))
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
        <h1>{t('login.heading')}</h1>
        <ul>
          {FEATURES.map((f) => <li key={f}>{t(`login.features.${f}`)}</li>)}
        </ul>
      </section>
      <section className="login-main">
        <div className="login-lang"><LanguageSwitcher /></div>
        <form className="login-card" onSubmit={submit}>
          <h2>{t('login.title')}</h2>
          <p className="muted" style={{ marginTop: 0 }}>{t('login.subtitle')}</p>
          {/* the notice is a backend message (for example "session expired"): shown in the active language */}
          {notice && !error && <div className="alert err" role="alert">{translateServerMessage(notice)}</div>}
          {error && <div className="alert err" role="alert">{error}</div>}
          <Field label={t('login.username')}>
            <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required autoFocus />
          </Field>
          <Field label={t('login.password')}>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          </Field>
          <Button icon={LogIn} flip disabled={busy} style={{ width: '100%' }}>{busy ? t('login.submitting') : t('login.submit')}</Button>
          <div className="demo">
            <p>{t('login.demoHint')}</p>
            <div className="chips">
              {DEMO.map(([u, p]) => (
                <button type="button" key={u} className="chip" onClick={() => { setUsername(u); setPassword(p) }}>
                  {t(`login.demo.${u}`)}
                </button>
              ))}
            </div>
          </div>
        </form>
      </section>
    </div>
  )
}

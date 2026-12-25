import { useState } from 'react'
import { api } from './api'

export default function Login({ onLogin }) {
  const [mode, setMode] = useState('login')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  async function submit(e) {
    e.preventDefault()
    const values = Object.fromEntries(new FormData(e.currentTarget))
    if (mode === 'register' && values.password !== values.confirmPassword) {
      setError('The passwords do not match.')
      return
    }

    setError('')
    setBusy(true)
    try {
      const path = mode === 'register' ? '/register' : '/login'
      const session = await api(path, {
        method: 'POST',
        body: { username: values.username.trim(), password: values.password },
      })
      onLogin(session)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode)
    setError('')
    setShowPassword(false)
  }

  const registering = mode === 'register'

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="brand-mark" aria-hidden="true">ET</div>
        <p className="eyebrow">EQUIPMENT OPERATIONS</p>
        <h1 id="auth-title">Equipment Tracker</h1>
        <p className="auth-subtitle">Keep your team and equipment in sync.</p>

        <div className="auth-tabs" role="tablist" aria-label="Account access">
          <button type="button" role="tab" aria-selected={!registering} className={!registering ? 'active' : ''}
            onClick={() => changeMode('login')}>Log in</button>
          <button type="button" role="tab" aria-selected={registering} className={registering ? 'active' : ''}
            onClick={() => changeMode('register')}>Create account</button>
        </div>

        <form className="auth-form" onSubmit={submit} key={mode}>
          <label htmlFor="username">Username</label>
          <input id="username" name="username" autoComplete="username" autoCapitalize="none" spellCheck="false"
            placeholder="Choose a username" minLength={registering ? 3 : 1} maxLength="32"
            pattern={registering ? '[A-Za-z0-9_.-]+' : undefined}
            title={registering ? 'Use letters, numbers, dots, underscores, or hyphens.' : undefined} required />

          <label htmlFor="password">Password</label>
          <input id="password" name="password" type={showPassword ? 'text' : 'password'}
            autoComplete={registering ? 'new-password' : 'current-password'} placeholder="Enter your password"
            minLength={registering ? 8 : 1} maxLength="128" required />

          {registering && <>
            <label htmlFor="confirmPassword">Confirm password</label>
            <input id="confirmPassword" name="confirmPassword" type={showPassword ? 'text' : 'password'}
              autoComplete="new-password" placeholder="Enter it again" minLength="8" maxLength="128" required />
            <p className="field-hint">Use at least 8 characters. Your password is stored as a secure hash.</p>
          </>}

          <button type="button" className="show-password" onClick={() => setShowPassword((visible) => !visible)}>
            {showPassword ? 'Hide password' : 'Show password'}
          </button>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary auth-submit" disabled={busy}>
            {busy ? 'Please wait…' : registering ? 'Create account' : 'Log in'}
          </button>
        </form>

        <p className="auth-note">{registering ? 'Your account is ready as soon as you sign up.' : 'Live equipment updates are shared across open tabs.'}</p>
      </section>
    </main>
  )
}

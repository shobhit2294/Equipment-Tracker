import { createRoot } from 'react-dom/client'
import { useCallback, useState } from 'react'
import Login from './Login'
import Dashboard from './Dashboard'
import './styles.css'

function readSession() {
  const token = localStorage.getItem('token')
  return token ? { token, username: localStorage.getItem('username') || 'operator' } : null
}

function App() {
  const [session, setSession] = useState(readSession)

  const saveSession = useCallback((next) => {
    if (next) {
      localStorage.setItem('token', next.token)
      localStorage.setItem('username', next.username)
      setSession(next)
    } else {
      localStorage.removeItem('token')
      localStorage.removeItem('username')
      setSession(null)
    }
  }, [])

  const logout = useCallback(() => saveSession(null), [saveSession])

  return session
    ? <Dashboard token={session.token} username={session.username} onLogout={logout} />
    : <Login onLogin={saveSession} />
}

createRoot(document.getElementById('root')).render(<App />)

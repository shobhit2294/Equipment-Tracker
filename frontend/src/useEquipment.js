import { useCallback, useEffect, useState } from 'react'
import { api } from './api'

export function useEquipment(token, onLogout) {
  const [items, setItems] = useState([])
  const [live, setLive] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const request = useCallback(async (path, options = {}) => {
    try {
      const data = await api(path, { token, ...options })
      setError('')
      return data ?? true
    } catch (err) {
      if (err.status === 401) onLogout()
      else setError(err.message)
      return undefined
    }
  }, [token, onLogout])

  const refresh = useCallback(async () => {
    const data = await request('/equipment')
    if (Array.isArray(data)) setItems(data)
    setLoading(false)
    return data
  }, [request])

  useEffect(() => {
    let socket
    let timer
    let closed = false

    function connect() {
      if (closed) return
      const protocol = location.protocol === 'https:' ? 'wss' : 'ws'
      socket = new WebSocket(`${protocol}://${location.host}/api/ws?token=${encodeURIComponent(token)}`)
      socket.onopen = () => {
        setLive(true)
        refresh()
      }
      socket.onmessage = () => refresh()
      socket.onerror = () => socket.close()
      socket.onclose = () => {
        setLive(false)
        if (!closed) timer = setTimeout(connect, 2000)
      }
    }

    refresh()
    connect()
    return () => {
      closed = true
      clearTimeout(timer)
      socket?.close()
    }
  }, [token, refresh])

  return { items, live, loading, error, request, refresh }
}

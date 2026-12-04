import { createContext, useCallback, useEffect, useMemo, useState } from 'react'

export const AuthContext = createContext(null)

const authApiUrl = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL.replace(/\/+$/, '')}/auth`
  : '/api/auth'

export default function AuthProvider({ children }) {
  const [token, setToken] = useState(() => window.localStorage.getItem('token') ?? '')
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)

  const clearSession = useCallback(() => {
    window.localStorage.removeItem('token')
    setToken('')
    setUser(null)
  }, [])

  useEffect(() => {
    let active = true

    if (!token) {
      setReady(true)
      return () => { active = false }
    }

    fetch(`${authApiUrl}/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (response) => {
        const payload = await response.json().catch(() => null)
        if (!response.ok) {
          if (response.status === 401) clearSession()
          return
        }
        if (active) setUser(payload.data)
      })
      .catch(() => {
        // Network failures must not destroy an otherwise valid stored session.
      })
      .finally(() => {
        if (active) setReady(true)
      })

    return () => { active = false }
  }, [token, clearSession])

  useEffect(() => {
    const handleUnauthorized = (event) => {
      if (event.detail?.hadToken) clearSession()
    }
    window.addEventListener('auth:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized)
  }, [clearSession])

  const login = useCallback(async (username, password) => {
    const response = await fetch(`${authApiUrl}/login`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ username, password }),
    })
    const payload = await response.json().catch(() => null)
    if (!response.ok) throw new Error(payload?.message ?? 'Login gagal.')

    window.localStorage.setItem('token', payload.token)
    setToken(payload.token)
    setUser(payload.user)
    return payload.user
  }, [])

  const register = useCallback(async ({ name, username, password }) => {
    const response = await fetch(`${authApiUrl}/register`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name, username, password }),
    })
    const payload = await response.json().catch(() => null)
    if (!response.ok) throw new Error(payload?.message ?? 'Registrasi gagal.')
    return payload
  }, [])

  const logout = useCallback(() => clearSession(), [clearSession])

  const value = useMemo(() => ({
    token,
    user,
    ready,
    login,
    register,
    logout,
  }), [token, user, ready, login, register, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import useAuth from '../context/useAuth.js'
import PasswordInput from '../components/PasswordInput.jsx'

export default function LoginPage() {
  const { user, login } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [username, setUsername] = useState(location.state?.username ?? '')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const registered = Boolean(location.state?.registered)

  if (user) return <Navigate to={location.state?.from ?? '/'} replace />

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(username, password)
      navigate(location.state?.from ?? '/', { replace: true })
    } catch (loginError) {
      setError(loginError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="page-section manage-section">
      <div className="manage-access">
        <span className="section-kicker">AKUN TOKO HAKIM</span>
        <h1>Masuk <em>ke akun.</em></h1>
        <p>Masukkan username dan password Anda.</p>
        {registered && (
          <p className="form-success" role="status">Registrasi berhasil. Silakan masuk menggunakan akun baru Anda.</p>
        )}
        <form onSubmit={submit}>
          <label>
            Username
            <input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" required />
          </label>
          <label>
            Password
            <PasswordInput
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
            />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary" type="submit" disabled={submitting}>
            {submitting ? 'Memproses...' : 'Masuk'} <span>↗</span>
          </button>
        </form>
        <p>Belum punya akun? <Link className="text-button" to="/register">Daftar sekarang</Link></p>
        <Link className="text-button" to="/">← Kembali ke katalog</Link>
      </div>
    </section>
  )
}

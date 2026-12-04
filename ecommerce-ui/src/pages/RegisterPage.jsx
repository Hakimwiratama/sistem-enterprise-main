import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import useAuth from '../context/useAuth.js'
import PasswordInput from '../components/PasswordInput.jsx'

export default function RegisterPage() {
  const { user, register } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to="/" replace />

  const checks = {
    length: password.length >= 8,
    lower: /[a-z]/.test(password),
    upper: /[A-Z]/.test(password),
    number: /\d/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
  }
  const score = Object.values(checks).filter(Boolean).length
  const strength = !password
    ? { label: '', tone: '' }
    : score <= 2
      ? { label: 'Lemah', tone: 'weak' }
      : score <= 4
        ? { label: 'Sedang', tone: 'medium' }
        : { label: 'Kuat', tone: 'strong' }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await register({ name, username, password })
      navigate('/login', {
        replace: true,
        state: { registered: true, username },
      })
    } catch (registerError) {
      setError(registerError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="page-section manage-section">
      <div className="manage-access">
        <span className="section-kicker">BUAT AKUN BARU</span>
        <h1>Daftar <em>di Toko Hakim.</em></h1>
        <form onSubmit={submit}>
          <label>
            Nama
            <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required />
          </label>
          <label>
            Username
            <input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" required />
          </label>
          <label>
            Password
            <PasswordInput
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              minLength={8}
            />
          </label>
          {password && (
            <div className={`password-strength password-${strength.tone}`} aria-live="polite">
              <div className="password-strength-bar">
                <span />
              </div>
              <strong>Kekuatan: {strength.label}</strong>
              <ul>
                <li className={checks.length ? 'is-met' : ''}>Minimal 8 karakter</li>
                <li className={checks.lower ? 'is-met' : ''}>Huruf kecil</li>
                <li className={checks.upper ? 'is-met' : ''}>Huruf kapital</li>
                <li className={checks.number ? 'is-met' : ''}>Angka</li>
                <li className={checks.symbol ? 'is-met' : ''}>Simbol</li>
              </ul>
            </div>
          )}
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary" type="submit" disabled={submitting}>
            {submitting ? 'Mendaftarkan...' : 'Daftar'} <span>↗</span>
          </button>
        </form>
        <p>Sudah punya akun? <Link className="text-button" to="/login">Masuk</Link></p>
      </div>
    </section>
  )
}

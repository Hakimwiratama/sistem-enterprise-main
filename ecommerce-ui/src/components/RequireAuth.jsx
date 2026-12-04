import { Navigate, useLocation } from 'react-router-dom'
import useAuth from '../context/useAuth.js'

export default function RequireAuth({ children, roles }) {
  const { user, ready } = useAuth()
  const location = useLocation()

  if (!ready) return <div className="async-state" role="status">Memuat sesi...</div>
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />
  return children
}

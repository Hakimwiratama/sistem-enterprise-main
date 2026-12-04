import { useState } from 'react'
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import useStore from '../context/useStore.js'
import useAuth from '../context/useAuth.js'

export default function AppHeader({ cartQuantity }) {
  const { accessClaims } = useStore()
  const { user, logout } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const search = searchParams.get('q') ?? ''
  const [accountOpen, setAccountOpen] = useState(false)

  function handleLogout() {
    const confirmed = window.confirm('Apakah Anda yakin ingin logout dari akun ini?')
    if (!confirmed) return

    setAccountOpen(false)
    logout()
    navigate('/login', { replace: true })
  }

  function updateSearch(value) {
    const nextParams = new URLSearchParams(searchParams)
    if (value.trim()) nextParams.set('q', value)
    else nextParams.delete('q')

    if (location.pathname !== '/') {
      navigate({ pathname: '/', search: nextParams.toString() }, { replace: true })
      return
    }

    setSearchParams(nextParams, { replace: true })
  }

  return (
    <>
      <div className="announcement">
        <span className="announcement-dot" />
        Pilihan baik untuk hari-hari yang lebih menyenangkan
      </div>

      <header className="site-header">
        <Link className="brand" to="/" aria-label="Kembali ke beranda">
          <span className="brand-mark">H</span>
          <span>Toko Hakim<span className="brand-period">.</span></span>
        </Link>

        <label className="search-box">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="10.8" cy="10.8" r="6.8" />
            <path d="m16 16 4.5 4.5" />
          </svg>
          <input
            type="search"
            value={search}
            onChange={(event) => updateSearch(event.target.value)}
            placeholder="Cari produk favoritmu..."
            aria-label="Cari produk"
          />
          <kbd>⌘ K</kbd>
        </label>

        <nav className="main-nav" aria-label="Navigasi utama">
          <NavLink className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`} to="/">
            Belanja
          </NavLink>
          <NavLink className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`} to="/orders">
            Pesanan
          </NavLink>
          {['admin', 'seller'].includes(accessClaims?.role) && (
            <NavLink className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`} to="/manage/products">
              Kelola
            </NavLink>
          )}
          <NavLink
            className={({ isActive }) => `cart-link ${isActive ? 'is-active' : ''}`}
            to="/cart"
            aria-label={`Buka keranjang, ${cartQuantity} item`}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 5h2l2.2 10.1a2 2 0 0 0 2 1.6h7.9a2 2 0 0 0 1.9-1.4L21 9H6" />
              <circle cx="9.5" cy="20" r="1.2" />
              <circle cx="17.5" cy="20" r="1.2" />
            </svg>
            <span>Keranjang</span>
            {cartQuantity > 0 && <span className="cart-count">{cartQuantity}</span>}
          </NavLink>
          {user ? (
            <div className="account-menu">
              <button
                type="button"
                className="user-chip"
                onClick={() => setAccountOpen((current) => !current)}
                aria-expanded={accountOpen}
                aria-haspopup="dialog"
                title="Informasi akun"
              >
                <span className="user-avatar">{user.name?.charAt(0).toUpperCase()}</span>
                <span>{user.name}</span>
              </button>
              {accountOpen && (
                <div className="account-panel" role="dialog" aria-label="Informasi akun">
                  <div className="account-profile">
                    <span className="account-avatar">{user.name?.charAt(0).toUpperCase()}</span>
                    <div>
                      <strong>{user.name}</strong>
                      <span>@{user.username}</span>
                    </div>
                  </div>
                  <div className="account-detail">
                    <span>ID pengguna</span>
                    <strong>{user.id}</strong>
                  </div>
                  <div className="account-detail">
                    <span>Peran</span>
                    <strong>{user.role === 'admin' ? 'Administrator' : user.role === 'seller' ? 'Penjual' : 'Pelanggan'}</strong>
                  </div>
                  <button type="button" className="account-logout" onClick={handleLogout}>
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <NavLink className="user-chip" to="/login">Masuk</NavLink>
          )}
        </nav>
      </header>
    </>
  )
}

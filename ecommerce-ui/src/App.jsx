import { useEffect } from 'react'
import { Link, Route, Routes } from 'react-router-dom'
import AppHeader from './components/AppHeader.jsx'
import StoreProvider from './context/StoreProvider.jsx'
import useStore from './context/useStore.js'
import CartPage from './pages/CartPage.jsx'
import OrdersPage from './pages/OrdersPage.jsx'
import ProductDetailPage from './pages/ProductDetailPage.jsx'
import ProductListPage from './pages/ProductListPage.jsx'
import ProductManagementPage from './pages/ProductManagementPage.jsx'
import ProductFormPage from './pages/ProductFormPage.jsx'
import StartingPage from './pages/StartingPage.jsx'
import AuthProvider from './context/AuthProvider.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RequireAuth from './components/RequireAuth.jsx'
import RegisterPage from './pages/RegisterPage.jsx'

function Toast() {
  const { notice, setNotice } = useStore()
  if (!notice) return null

  return (
    <div className={`toast toast-${notice.tone}`} role={notice.tone === 'error' ? 'alert' : 'status'}>
      <span>{notice.tone === 'success' ? '✓' : '!'}</span>
      {notice.message}
      <button type="button" aria-label="Tutup notifikasi" onClick={() => setNotice(null)}>×</button>
    </div>
  )
}

function Storefront() {
  const { cartQuantity, notice, setNotice } = useStore()

  useEffect(() => {
    if (!notice) return undefined
    const timer = window.setTimeout(() => setNotice(null), 4200)
    return () => window.clearTimeout(timer)
  }, [notice, setNotice])

  return (
    <div className="app-shell">
      <AppHeader
        cartQuantity={cartQuantity}
      />
      <main>
        <Routes>
          <Route path="/" element={<RequireAuth><ProductListPage /></RequireAuth>} />
          <Route path="/products/:productId" element={<RequireAuth><ProductDetailPage /></RequireAuth>} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/manage/products" element={<RequireAuth roles={['admin', 'seller']}><ProductManagementPage /></RequireAuth>} />
          <Route path="/manage/products/new" element={<RequireAuth roles={['admin', 'seller']}><ProductFormPage /></RequireAuth>} />
          <Route path="/manage/products/:productId/edit" element={<RequireAuth roles={['admin', 'seller']}><ProductFormPage /></RequireAuth>} />
          <Route path="/cart" element={<RequireAuth><CartPage /></RequireAuth>} />
          <Route path="/orders" element={<RequireAuth><OrdersPage /></RequireAuth>} />
          <Route path="*" element={<StartingPage />} />
        </Routes>
      </main>
      <footer className="site-footer">
        <Link className="brand footer-brand" to="/">
          <span className="brand-mark">H</span>
          <span>Toko Hakim<span className="brand-period">.</span></span>
        </Link>
        <p>Menemukan hal baik, untuk keseharian yang lebih berarti.</p>
        <span className="footer-copy">© 2026 Toko Hakim. Dibuat dengan hati <b>♡</b></span>
      </footer>
      <Toast />
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <StoreProvider>
        <Storefront />
      </StoreProvider>
    </AuthProvider>
  )
}

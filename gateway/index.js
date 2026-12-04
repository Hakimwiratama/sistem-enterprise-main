
import express from 'express'
import cors from 'cors'
import rateLimit from 'express-rate-limit'
import { createProxyMiddleware, fixRequestBody } from 'http-proxy-middleware'
import { login, verifyToken } from './auth.js'
import { authorize } from './policy.js'
import { findUserById, registerUser } from './users.js'

const PORT = process.env.PORT ?? 8080

const PRODUCT_URL = process.env.PRODUCT_URL ?? 'http://localhost:3000'
const CART_URL = process.env.CART_URL ?? 'http://localhost:3001'
const REVIEW_URL = process.env.REVIEW_URL ?? 'http://localhost:3002'
const ORDER_URL = process.env.ORDER_URL ?? 'http://localhost:3003'
const allowedOrigins = (process.env.CORS_ORIGINS ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

if (process.env.NODE_ENV === 'production' && allowedOrigins.length === 0) {
  throw new Error('CORS_ORIGINS wajib diatur di lingkungan production.')
}

const app = express()

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
      return callback(null, true)
    }
    return callback(null, false)
  },
}))
app.use(express.json({ limit: '10mb' }))

const loginLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: Number(process.env.LOGIN_LIMIT ?? 10),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Terlalu banyak percobaan login. Coba lagi setelah satu menit.' },
})

function authenticate(req, _res, next) {
  req.user = null
  const authorization = req.get('authorization')
  if (!authorization?.startsWith('Bearer ')) return next()

  try {
    const payload = verifyToken(authorization.slice(7))
    req.user = {
      id: Number(payload.sub),
      name: payload.name,
      role: payload.role,
    }
  } catch {
    req.authError = 'Token tidak valid atau sudah kedaluwarsa.'
  }
  return next()
}

function authorizationMiddleware(req, res, next) {
  if (req.authError && req.path !== '/auth/login') {
    return res.status(401).json({ message: req.authError })
  }
  const decision = authorize(req)
  if (!decision.allow) {
    return res.status(decision.status ?? 403).json({
      message: decision.status === 401
        ? 'Autentikasi diperlukan.'
        : decision.status === 404
          ? 'Endpoint tidak ditemukan.'
          : 'Akses ditolak.',
    })
  }
  return next()
}

app.use(authenticate)
app.use(authorizationMiddleware)

app.post('/auth/login', loginLimiter, async (req, res) => {
  const username = String(req.body?.username ?? '').trim()
  const password = String(req.body?.password ?? '')
  if (!username || !password) {
    return res.status(400).json({ message: 'Username dan password wajib diisi.' })
  }

  const result = await login(username, password)
  if (!result) return res.status(401).json({ message: 'Username atau password salah.' })
  return res.json(result)
})

app.post('/auth/register', loginLimiter, async (req, res) => {
  const result = await registerUser({
    username: String(req.body?.username ?? ''),
    name: String(req.body?.name ?? ''),
    password: String(req.body?.password ?? ''),
  })

  if (result.error) {
    return res.status(result.status).json({ message: result.error })
  }

  return res.status(201).json({
    message: 'Akun berhasil dibuat.',
    user: {
      id: result.user.id,
      username: result.user.username,
      name: result.user.name,
      role: result.user.role,
    },
  })
})

app.get('/auth/me', (req, res) => {
  const user = findUserById(req.user.id)
  if (!user) return res.status(401).json({ message: 'Sesi tidak valid.' })
  return res.json({
    data: {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
    },
  })
})

const fallbackReviews = [
  { id: '1', product_id: 1, user_id: 1, rating: 5, comment: 'Laptop ringan, performanya cepat, dan cocok untuk kerja.', created_at: '2026-12-01T10:00:00.000Z' },
  { id: '2', product_id: 1, user_id: 2, rating: 4, comment: 'Layarnya nyaman dan pengiriman sangat cepat.', created_at: '2026-12-02T10:00:00.000Z' },
  { id: '3', product_id: 2, user_id: 2, rating: 5, comment: 'Tombolnya responsif dan baterainya tahan lama.', created_at: '2026-12-02T12:00:00.000Z' },
  { id: '4', product_id: 4, user_id: 1, rating: 5, comment: 'Suara headset jernih dan bantalan terasa nyaman.', created_at: '2026-12-03T08:00:00.000Z' },
]

app.get('/reviews/product/:productId', (req, res) => {
  const productId = Number(req.params.productId)
  const reviews = fallbackReviews.filter((review) => review.product_id === productId)
  const average = reviews.length
    ? reviews.reduce((total, review) => total + review.rating, 0) / reviews.length
    : 0
  return res.json({
    message: 'Berhasil mengambil review produk',
    data: {
      product_id: productId,
      summary: {
        average_rating: Number(average.toFixed(2)),
        total_reviews: reviews.length,
      },
      reviews,
    },
  })
})

app.post('/reviews', (req, res) => {
  const productId = Number(req.body?.product_id)
  const rating = Number(req.body?.rating)
  const comment = String(req.body?.comment ?? '').trim()

  if (!Number.isInteger(productId) || rating < 1 || rating > 5) {
    return res.status(422).json({ message: 'Data ulasan tidak valid.' })
  }
  if (fallbackReviews.some((review) =>
    review.product_id === productId && review.user_id === req.user.id)) {
    return res.status(409).json({ message: 'Anda sudah memberi ulasan untuk produk ini.' })
  }

  const review = {
    id: String(Date.now()),
    product_id: productId,
    user_id: req.user.id,
    rating,
    comment,
    created_at: new Date().toISOString(),
  }
  fallbackReviews.push(review)
  return res.status(201).json({ message: 'Ulasan berhasil dibuat.', data: review })
})

const fallbackCarts = new Map()

function getFallbackCart(userId) {
  if (!fallbackCarts.has(userId)) {
    fallbackCarts.set(userId, { items: [], total_quantity: 0 })
  }
  return fallbackCarts.get(userId)
}

function recalculateCart(cart) {
  cart.total_quantity = cart.items.reduce(
    (total, item) => total + Number(item.quantity),
    0,
  )
}

app.get('/carts/:userId', async (req, res) => {
  const cart = getFallbackCart(Number(req.params.userId))

  try {
    const response = await fetch(`${PRODUCT_URL}/products`)
    if (response.ok) {
      const payload = await response.json()
      const products = payload?.data ?? []
      cart.items = cart.items.map((item) => {
        const product = products.find((candidate) => Number(candidate.id) === Number(item.product_id))
        return product
          ? {
              ...item,
              product_name: product.name,
              price: product.price,
              image: product.image,
            }
          : item
      })
    }
  } catch (error) {
    console.warn('Tidak dapat memuat detail produk untuk keranjang:', error.message)
  }

  recalculateCart(cart)
  return res.json({
    message: 'Berhasil mengambil keranjang',
    data: cart,
  })
})

app.post('/carts', async (req, res) => {
  const userId = req.user.id
  const productId = Number(req.body?.product_id)
  const quantity = Number(req.body?.quantity ?? 1)
  if (!Number.isInteger(productId) || !Number.isInteger(quantity) || quantity < 1) {
    return res.status(422).json({ message: 'Data item keranjang tidak valid.' })
  }

  const cart = getFallbackCart(userId)
  const existing = cart.items.find((item) => Number(item.product_id) === productId)
  if (existing) existing.quantity = Number(existing.quantity) + quantity
  else {
    let product = null
    try {
      const response = await fetch(`${PRODUCT_URL}/products/${productId}`)
      if (response.ok) {
        const payload = await response.json()
        product = payload?.data ?? null
      }
    } catch {
      // Cart tetap dapat menyimpan item meski detail produk sementara tidak tersedia.
    }
    cart.items.push({
      id: cart.items.length + 1,
      user_id: userId,
      product_id: productId,
      quantity,
      product_name: product?.name,
      price: product?.price,
      image: product?.image,
    })
  }
  recalculateCart(cart)
  return res.status(201).json({
    message: 'Produk ditambahkan ke keranjang',
    data: cart,
  })
})

app.put('/carts/items/:itemId', (req, res) => {
  const userId = req.user.id
  const itemId = Number(req.params.itemId)
  const quantity = Number(req.body?.quantity)
  const cart = getFallbackCart(userId)
  const item = cart.items.find((candidate) => Number(candidate.id) === itemId)
  if (!item) return res.status(404).json({ message: 'Item keranjang tidak ditemukan.' })
  if (!Number.isInteger(quantity) || quantity < 1) {
    return res.status(422).json({ message: 'Jumlah produk tidak valid.' })
  }
  item.quantity = quantity
  recalculateCart(cart)
  return res.json({ message: 'Keranjang diperbarui', data: item })
})

app.delete('/carts/items/:itemId', (req, res) => {
  const userId = req.user.id
  const itemId = Number(req.params.itemId)
  const cart = getFallbackCart(userId)
  cart.items = cart.items.filter((item) => Number(item.id) !== itemId)
  recalculateCart(cart)
  return res.json({ message: 'Item keranjang dihapus', data: cart })
})

app.delete('/carts/:userId', (req, res) => {
  fallbackCarts.set(req.user.id, { items: [], total_quantity: 0 })
  return res.json({ message: 'Keranjang dikosongkan', data: getFallbackCart(req.user.id) })
})

const fallbackOrders = new Map()

app.get('/orders/user/:userId', (req, res) => {
  const userId = Number(req.params.userId)
  return res.json({
    message: 'Berhasil mengambil pesanan',
    data: fallbackOrders.get(userId) ?? [],
  })
})

app.post('/orders', (req, res) => {
  const userId = req.user.id
  const cart = getFallbackCart(userId)
  if (!cart.items.length) {
    return res.status(422).json({ message: 'Keranjang masih kosong.' })
  }

  const totalAmount = cart.items.reduce(
    (total, item) => total + Number(item.price ?? 0) * Number(item.quantity),
    0,
  )
  const orderId = Date.now()
  const order = {
    id: orderId,
    user_id: userId,
    status: 'PENDING',
    total_amount: totalAmount,
    created_at: new Date().toISOString(),
    items: cart.items.map((item) => ({
      product_id: item.product_id,
      product_name: item.product_name ?? `Produk #${item.product_id}`,
      quantity: item.quantity,
      price: Number(item.price ?? 0),
      subtotal: Number(item.price ?? 0) * Number(item.quantity),
    })),
  }
  const orders = fallbackOrders.get(userId) ?? []
  fallbackOrders.set(userId, [order, ...orders])
  fallbackCarts.set(userId, { items: [], total_quantity: 0 })
  return res.status(201).json({ message: 'Pesanan berhasil dibuat.', data: order })
})

app.get('/orders/:orderId', (req, res) => {
  const orderId = Number(req.params.orderId)
  for (const orders of fallbackOrders.values()) {
    const order = orders.find((candidate) => Number(candidate.id) === orderId)
    if (order) return res.json({ message: 'Berhasil mengambil pesanan.', data: order })
  }
  return res.status(404).json({ message: 'Pesanan tidak ditemukan.' })
})

app.patch('/orders/:orderId/pay', (req, res) => {
  const orderId = Number(req.params.orderId)
  for (const [userId, orders] of fallbackOrders.entries()) {
    const order = orders.find((candidate) => Number(candidate.id) === orderId)
    if (order) {
      order.status = 'PAID'
      fallbackOrders.set(userId, orders)
      return res.json({ message: 'Pembayaran berhasil dicatat.', data: order })
    }
  }
  return res.status(404).json({ message: 'Pesanan tidak ditemukan.' })
})

app.put('/orders/:orderId/cancel', (req, res) => {
  const orderId = Number(req.params.orderId)
  for (const [userId, orders] of fallbackOrders.entries()) {
    const order = orders.find((candidate) => Number(candidate.id) === orderId)
    if (order) {
      order.status = 'CANCELLED'
      fallbackOrders.set(userId, orders)
      return res.json({ message: 'Pesanan dibatalkan.', data: order })
    }
  }
  return res.status(404).json({ message: 'Pesanan tidak ditemukan.' })
})

app.delete('/orders/:orderId', (req, res) => {
  const orderId = Number(req.params.orderId)
  for (const [userId, orders] of fallbackOrders.entries()) {
    const remaining = orders.filter((order) => Number(order.id) !== orderId)
    if (remaining.length !== orders.length) {
      fallbackOrders.set(userId, remaining)
      return res.json({ message: 'Pesanan dihapus.', data: null })
    }
  }
  return res.status(404).json({ message: 'Pesanan tidak ditemukan.' })
})

app.get('/catalog', async (_req, res) => {
  let products
  try {
    const response = await fetch(`${PRODUCT_URL}/products`)
    if (!response.ok) {
      return res.status(503).json({ message: 'Product service tidak tersedia' })
    }

    const payload = await response.json()
    if (!Array.isArray(payload?.data)) {
      return res.status(502).json({ message: 'Respons Product Service tidak valid' })
    }
    products = payload.data
  } catch (error) {
    console.error('Gagal mengambil katalog produk:', error)
    return res.status(503).json({ message: 'Product service tidak dapat dihubungi' })
  }

  const catalog = await Promise.all(products.map(async (product) => {
    try {
      const response = await fetch(`${REVIEW_URL}/reviews/product/${product.id}`)
      if (!response.ok) {
        console.warn(`Review service gagal untuk produk ${product.id}: HTTP ${response.status}`)
        return { ...product, rating: null }
      }

      const payload = await response.json()
      return {
        ...product,
        rating: payload?.data?.summary?.average_rating ?? null,
      }
    } catch (error) {
      console.warn(`Review service tidak tersedia untuk produk ${product.id}:`, error)
      return { ...product, rating: null }
    }
  }))

  return res.json({ data: catalog })
})

const routes = {
  '/products': PRODUCT_URL,
  '/uploads': PRODUCT_URL,
  '/carts': CART_URL,
  '/reviews': REVIEW_URL,
  '/orders': ORDER_URL,
}

for (const [path, target] of Object.entries(routes)) {
  app.use(
    createProxyMiddleware({
      target,
      changeOrigin: true,
      pathFilter: path,
      onProxyReq(proxyReq, req) {
        proxyReq.removeHeader('authorization')
        proxyReq.removeHeader('x-user-id')
        proxyReq.removeHeader('x-user-role')
        if (req.get('authorization')?.startsWith('Bearer ')) {
          proxyReq.setHeader('authorization', req.get('authorization'))
        }
        if (req.user) {
          proxyReq.setHeader('x-user-id', String(req.user.id))
          proxyReq.setHeader('x-user-role', req.user.role)
        }
        if (req.body) fixRequestBody(proxyReq, req)
      },
    })
  )
}

app.listen(PORT, (error) => {
  if (error) {
    console.error(`Gateway gagal berjalan: ${error.message}`)
    process.exit(1)
  }

  console.log(`Gateway berjalan di http://localhost:${PORT}`)
})

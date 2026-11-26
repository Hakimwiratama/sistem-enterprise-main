
import express from 'express'
import cors from 'cors'
import { createProxyMiddleware } from 'http-proxy-middleware'

const PORT = process.env.PORT ?? 8080

const PRODUCT_URL = process.env.PRODUCT_URL ?? 'http://localhost:3000'
const CART_URL = process.env.CART_URL ?? 'http://localhost:3001'
const REVIEW_URL = process.env.REVIEW_URL ?? 'http://localhost:3002'
const ORDER_URL = process.env.ORDER_URL ?? 'http://localhost:3003'

const app = express()

app.use(cors())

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

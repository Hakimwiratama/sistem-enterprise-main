export function authorize(req) {
  const path = req.path
  const method = req.method

  if (path === '/auth/login' && method === 'POST') return { allow: true }
  if (path === '/auth/register' && method === 'POST') return { allow: true }
  if (path === '/catalog' && method === 'GET') return { allow: true }
  if (path.startsWith('/products') || path.startsWith('/uploads')) {
    if (method === 'GET') return { allow: true }
    if (method === 'DELETE' && req.user?.role !== 'admin') {
      return req.user ? { allow: false, status: 403 } : { allow: false, status: 401 }
    }
    if (req.user?.role === 'admin' || req.user?.role === 'seller') {
      return { allow: true }
    }
    return req.user ? { allow: false, status: 403 } : { allow: false, status: 401 }
  }
  if (path.startsWith('/reviews') && method === 'GET') return { allow: true }

  if (path === '/auth/me') {
    return req.user ? { allow: true } : { allow: false, status: 401 }
  }

  if (path.startsWith('/carts') || path.startsWith('/orders') || (path.startsWith('/reviews') && method !== 'GET')) {
    if (!req.user) return { allow: false, status: 401 }

    const cartMatch = path.match(/^\/carts\/(\d+)$/)
    const orderUserMatch = path.match(/^\/orders\/user\/(\d+)$/)
    if (req.user.role !== 'admin') {
      if (cartMatch && Number(cartMatch[1]) !== req.user.id) return { allow: false, status: 403 }
      if (orderUserMatch && Number(orderUserMatch[1]) !== req.user.id) return { allow: false, status: 403 }
    }
    if (method === 'POST' || method === 'PUT' || method === 'PATCH') {
      if (req.body && typeof req.body === 'object') {
        if (path === '/carts' || path === '/orders') req.body.user_id = req.user.id
        if (path === '/reviews') req.body.user_id = req.user.id
      }
    }
    return { allow: true }
  }

  return { allow: false, status: 404 }
}

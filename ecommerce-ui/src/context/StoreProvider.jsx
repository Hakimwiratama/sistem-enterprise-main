import { useCallback, useMemo, useState } from 'react'
import useCart from '../hooks/useCart.js'
import useOrders from '../hooks/useOrders.js'
import useProducts from '../hooks/useProducts.js'
import { formatError } from '../utils/format.js'
import StoreContext from './storeContext.js'
import useAuth from './useAuth.js'

export default function StoreProvider({ children }) {
  const { user, token, logout } = useAuth()
  const userId = Number(user?.id ?? 0)
  const [notice, setNotice] = useState(null)
  const [busyActions, setBusyActions] = useState({})
  const products = useProducts()
  const cart = useCart(userId)
  const orders = useOrders(userId)

  const accessToken = token
  const accessClaims = user ? { sub: String(user.id), role: user.role, name: user.name } : null
  const saveAccessToken = useCallback((value) => {
    if (!value) logout()
  }, [logout])

  const runAction = useCallback(async (key, operation, successMessage) => {
    setBusyActions((current) => ({ ...current, [key]: true }))
    try {
      const result = await operation()
      if (successMessage) setNotice({ message: successMessage, tone: 'success' })
      return result
    } catch (error) {
      setNotice({ message: formatError(error), tone: 'error' })
      return null
    } finally {
      setBusyActions((current) => ({ ...current, [key]: false }))
    }
  }, [])

  const cartQuantity = cart.data.items.reduce(
    (total, item) => total + Number(item.quantity),
    0,
  )
  const productById = useMemo(
    () => new Map(products.data.map((product) => [Number(product.id), product])),
    [products.data],
  )
  const cartTotal = cart.data.items.reduce((total, item) => {
    const product = productById.get(Number(item.product_id))
    const price = product?.price ?? item.price
    return total + (price ? Number(price) * Number(item.quantity) : 0)
  }, 0)

  const value = {
    userId,
    accessToken,
    accessClaims,
    saveAccessToken,
    products,
    cart,
    cartQuantity,
    cartTotal,
    productById,
    orders,
    notice,
    setNotice,
    busyActions,
    runAction,
  }

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

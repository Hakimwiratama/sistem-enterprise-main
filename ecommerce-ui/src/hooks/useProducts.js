import { useCallback, useEffect, useRef } from 'react'
import { productApi } from '../api/productApi.js'
import useAsync from './useAsync.js'

export default function useProducts() {
  const loadProducts = useCallback(() => productApi.list(), [])
  const products = useAsync(loadProducts, { key: 'products', initialData: [] })
  const reload = useRef(products.reload)

  useEffect(() => {
    reload.current = products.reload
  }, [products.reload])

  useEffect(() => {
    const refreshProducts = () => {
      if (document.visibilityState === 'visible') {
        void reload.current({ silent: true })
      }
    }
    const intervalId = window.setInterval(refreshProducts, 15000)
    window.addEventListener('focus', refreshProducts)
    return () => {
      window.clearInterval(intervalId)
      window.removeEventListener('focus', refreshProducts)
    }
  }, [])

  return products
}

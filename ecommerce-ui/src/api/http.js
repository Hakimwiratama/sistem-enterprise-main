const TIMEOUT_MS = 5000

export class ApiError extends Error {
  constructor(message, { status = 0, errors = [] } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

const apiUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '')
const localApi = `${window.location.origin}/api`

export const services = {
  product: apiUrl || `${localApi}/product`,
  cart: apiUrl || `${localApi}/cart`,
  review: apiUrl || `${localApi}/review`,
  order: apiUrl || `${localApi}/order`,
}

export async function request(baseUrl, path, {
  method = 'GET',
  body,
  token,
} = {}) {
  const storedToken = window.localStorage.getItem('token') ?? ''
  const activeToken = token ?? storedToken
  const hadToken = Boolean(activeToken)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  const url = `${baseUrl.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData

  try {
    const response = await fetch(url, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined && !isFormData ? { 'Content-Type': 'application/json' } : {}),
        ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {}),
      },
      body: body !== undefined ? (isFormData ? body : JSON.stringify(body)) : undefined,
      signal: controller.signal,
    })

    const responseText = await response.text()
    let payload = null
    if (responseText) {
      try {
        payload = JSON.parse(responseText)
      } catch {
        if (response.ok) {
          throw new ApiError('Server mengirim respons yang tidak valid.', {
            status: response.status,
          })
        }
      }
    }

    if (!response.ok) {
      if (response.status === 401 && hadToken) {
        window.dispatchEvent(new CustomEvent('auth:unauthorized', {
          detail: { hadToken },
        }))
      }
      throw new ApiError(payload?.message ?? `Permintaan gagal (${response.status})`, {
        status: response.status,
        errors: payload?.errors ?? null,
      })
    }

    return payload
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (error?.name === 'AbortError') {
      throw new ApiError('Server terlalu lama menjawab. Coba lagi beberapa saat.')
    }
    throw new ApiError('Tidak dapat terhubung ke server. Pastikan layanan sedang aktif.')
  } finally {
    clearTimeout(timer)
  }
}

export function getData(payload, isValid, serviceName) {
  if (!payload || !isValid(payload.data)) {
    throw new ApiError(`Respons ${serviceName} tidak sesuai format yang diharapkan.`)
  }
  return payload.data
}

export function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

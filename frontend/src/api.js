// All calls to the Spring Boot backend go through this file.
export class ApiError extends Error {
  /**
   * @param message       English text, for logs and as a last resort
   * @param status        HTTP status (0 = the server could not be reached)
   * @param serverMessage the exact {"message"} the backend sent, or '' when there was none
   * @param network       true when the request never got an answer (server down, offline)
   * The UI does not show `message` directly: errorMessage() in i18n/errors.js translates it.
   */
  constructor(message, status, { serverMessage = '', network = false } = {}) {
    super(message)
    this.status = status
    this.serverMessage = serverMessage
    this.network = network
  }
}

// Normally empty: the dev-server proxy (or Spring Boot) serves /api on the same address.
// Set VITE_API_BASE (see .env.example) when the backend is on a different address.
const BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '')

// ---------- Login token (JWT) ----------
// Kept in localStorage so a page refresh keeps you logged in, and in memory in case the browser blocks storage.
const TOKEN_KEY = 'scim.token'
let token = null
try {
  token = localStorage.getItem(TOKEN_KEY)
} catch {
  /* storage not available: the token then only lives until the page is reloaded */
}

export const getToken = () => token

export function setToken(value) {
  token = value || null
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* ignore */
  }
}

// Another browser tab logged in or out (it changed localStorage): follow it, so this tab does not keep using an old
// token. Browsers only send this event to the OTHER tabs, never to the one that made the change.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== null && e.key !== TOKEN_KEY) return // e.key is null when the whole storage was cleared
    try {
      token = localStorage.getItem(TOKEN_KEY)
    } catch {
      token = null
    }
    window.dispatchEvent(new CustomEvent('auth:changed'))
  })
}

// ---------- Requests ----------
async function request(method, url, body) {
  const headers = {}
  if (body) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let res
  try {
    res = await fetch(BASE + url, { method, headers, body: body ? JSON.stringify(body) : undefined })
  } catch {
    throw new ApiError('Cannot reach the server', 0, { network: true })
  }
  let data = null
  try {
    data = await res.json()
  } catch {
    /* no body, for example 204 No Content */
  }
  // Any 2xx is a success: 200 OK, 201 Created (a new product, supplier, warehouse, user or order), 204 No Content.
  if (!res.ok) {
    // 401 = the token is missing, invalid or expired. A wrong password on the login form is also a 401, and so is a
    // logout with a token that is already dead; neither is a lost session, so those two calls are left out.
    if (res.status === 401 && url !== '/api/login' && url !== '/api/logout') {
      setToken(null)
      window.dispatchEvent(new CustomEvent('auth:expired', { detail: { message: data?.message } }))
    }
    throw new ApiError(data?.message || `Request failed (${res.status})`, res.status, { serverMessage: data?.message || '' })
  }
  return data
}

// ---------- Pagination ----------
// List endpoints return { content, page, size, totalElements, totalPages, first, last }. Pages start at 0.
const MAX_PAGE_SIZE = 100 // the backend never returns more than this per page

function withQuery(url, params) {
  const query = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.append(key, value)
  })
  const text = query.toString()
  return text ? url + (url.includes('?') ? '&' : '?') + text : url
}

export const api = {
  get: (url) => request('GET', url),
  post: (url, body) => request('POST', url, body ?? {}),
  put: (url, body) => request('PUT', url, body ?? {}),
  delete: (url) => request('DELETE', url), // e.g. DELETE /api/users/5 answers 204 No Content (no body)

  /** One page of a list endpoint. `sort` is optional, for example 'name,asc'. */
  getPage: (url, { page = 0, size = 20, sort } = {}) => request('GET', withQuery(url, { page, size, sort })),

  /**
   * Filter + sort + page in one call to a POST .../search endpoint. `filters` is an object such as
   * { keyword: 'bolt', status: 'SENT' }; empty values are left out. `sortBy` is a backend field name
   * ('name', 'product.name', ...) and `direction` is 'asc' or 'desc'. Returns one page.
   */
  search: (url, filters = {}, { page = 0, size = 10, sortBy, direction } = {}) =>
    request('POST', withQuery(url, { ...filters, page, size, sortBy, direction }), {}),

  /**
   * Every row of a list endpoint: reads all pages and returns one array.
   * Use it for reference data and small tables (products, warehouses, ...), where the screen needs the full list
   * for search, counts or dropdowns. For lists that keep growing (audit log, stock movements) use getPage instead.
   */
  async getAll(url, sort) {
    const first = await api.getPage(url, { page: 0, size: MAX_PAGE_SIZE, sort })
    if (first.totalPages <= 1) return first.content
    const rest = await Promise.all(
      Array.from({ length: first.totalPages - 1 }, (_, i) => api.getPage(url, { page: i + 1, size: MAX_PAGE_SIZE, sort })),
    )
    return [first, ...rest].flatMap((p) => p.content)
  },
}

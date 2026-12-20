// All calls to the Spring Boot backend go through this file.
export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

// Normally empty: the dev-server proxy (or Spring Boot) serves /api on the same address.
// Set VITE_API_BASE (see .env.example) when the backend is on a different address.
const BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '')

async function request(method, url, body) {
  const res = await fetch(BASE + url, {
    method,
    credentials: BASE ? 'include' : 'same-origin',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  })
  let data = null
  try {
    data = await res.json()
  } catch {
    /* empty body */
  }
  if (!res.ok) {
    if (res.status === 401) window.dispatchEvent(new Event('auth:expired'))
    throw new ApiError(data?.message || `Request failed (${res.status})`, res.status)
  }
  return data
}

export const api = {
  get: (url) => request('GET', url),
  post: (url, body) => request('POST', url, body ?? {}),
  put: (url, body) => request('PUT', url, body ?? {}),
}

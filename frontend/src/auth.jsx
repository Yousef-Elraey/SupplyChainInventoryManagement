import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api, getToken, setToken } from './api.js'

// Same names as the Java enum com.scim.model.Role
export const ROLE = {
  OWNER: 'OWNER',
  WAREHOUSE_MANAGER: 'WAREHOUSE_MANAGER',
  WAREHOUSE_EMPLOYEE: 'WAREHOUSE_EMPLOYEE',
  PROCUREMENT_MANAGER: 'PROCUREMENT_MANAGER',
  PROCUREMENT_EMPLOYEE: 'PROCUREMENT_EMPLOYEE',
  ADMIN: 'ADMIN',
}

// Which roles may do what. The backend enforces the same rules; the UI uses this to hide buttons.
export const PERM = {
  productWrite: [ROLE.WAREHOUSE_MANAGER],
  warehouseWrite: [ROLE.WAREHOUSE_MANAGER],
  supplierWrite: [ROLE.PROCUREMENT_EMPLOYEE, ROLE.PROCUREMENT_MANAGER],
  stockOps: [ROLE.WAREHOUSE_EMPLOYEE, ROLE.WAREHOUSE_MANAGER],
  poCreate: [ROLE.PROCUREMENT_EMPLOYEE, ROLE.PROCUREMENT_MANAGER],
  poDecide: [ROLE.PROCUREMENT_MANAGER, ROLE.OWNER],
  poSend: [ROLE.PROCUREMENT_EMPLOYEE, ROLE.PROCUREMENT_MANAGER],
  poReceive: [ROLE.WAREHOUSE_EMPLOYEE, ROLE.WAREHOUSE_MANAGER],
  audit: [ROLE.OWNER, ROLE.ADMIN, ROLE.WAREHOUSE_MANAGER],
  users: [ROLE.ADMIN],
}

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const { t } = useTranslation()
  const [user, setUser] = useState(null)
  const [roles, setRoles] = useState({})
  const [ready, setReady] = useState(false)
  // Why the user was sent back to the login page (for example: the session expired)
  const [notice, setNotice] = useState('')

  const loadRoles = useCallback(async () => {
    try {
      setRoles(await api.get('/api/roles'))
    } catch {
      setRoles({})
    }
  }, [])

  useEffect(() => {
    if (!getToken()) {
      setReady(true) // nobody is logged in
      return
    }
    api
      .get('/api/me')
      .then(async (u) => {
        setUser(u)
        await loadRoles()
      })
      .catch(() => setUser(null))
      .finally(() => setReady(true))
  }, [loadRoles])

  useEffect(() => {
    // api.js sends this event (and drops the token) when the backend answers 401: token expired or invalid
    const expired = (e) => {
      setUser(null)
      setNotice(e.detail?.message || 'Your session has expired, please log in again')
    }
    window.addEventListener('auth:expired', expired)
    return () => window.removeEventListener('auth:expired', expired)
  }, [])

  useEffect(() => {
    // Another tab logged in or out (api.js sends this event when localStorage changes): follow it
    const changed = () => {
      if (!getToken()) {
        setUser(null)
        setRoles({})
        setNotice('')
        return
      }
      api
        .get('/api/me')
        .then(async (u) => {
          setUser(u)
          await loadRoles()
        })
        .catch(() => {})
    }
    window.addEventListener('auth:changed', changed)
    return () => window.removeEventListener('auth:changed', changed)
  }, [loadRoles])

  const login = useCallback(
    async (username, password) => {
      const res = await api.post('/api/login', { username, password })
      setToken(res.token) // from now on api.js sends it with every request
      setNotice('')
      setUser(res.user)
      await loadRoles()
    },
    [loadRoles],
  )

  const logout = useCallback(() => {
    // The request is started first: api.js reads the token while it builds the request, so dropping the token on the
    // next line is safe. Nothing waits for the answer (the server may be slow or down); the server revokes the token
    // and writes the audit log.
    api.post('/api/logout').catch(() => {})
    setToken(null)
    setNotice('')
    setUser(null)
    setRoles({})
  }, [])

  const can = useCallback((perm) => !!user && PERM[perm].includes(user.role), [user])

  // The role name is shown from the translation files (roles.<ENUM>); the backend's English label is only a fallback
  const roleLabel = useCallback((r) => t(`roles.${r}`, { defaultValue: roles[r] || r }), [t, roles])

  const value = useMemo(
    () => ({ user, roles, ready, notice, login, logout, can, roleLabel }),
    [user, roles, ready, notice, login, logout, can, roleLabel],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

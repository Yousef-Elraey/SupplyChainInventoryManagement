import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './auth.jsx'
import { Spinner, ToastProvider } from './components/ui.jsx'
import Layout from './components/Layout.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Products from './pages/Products.jsx'
import Stock from './pages/Stock.jsx'
import Orders from './pages/Orders.jsx'
import Suppliers from './pages/Suppliers.jsx'
import Warehouses from './pages/Warehouses.jsx'
import Audit from './pages/Audit.jsx'
import UsersPage from './pages/Users.jsx'

function Guard({ perm, children }) {
  const { can } = useAuth()
  return perm && !can(perm) ? <Navigate to="/" replace /> : children
}

function Shell() {
  const { user, ready } = useAuth()
  if (!ready) return <Spinner />
  if (!user) return <Login />
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="products" element={<Products />} />
        <Route path="stock" element={<Stock />} />
        <Route path="orders" element={<Orders />} />
        <Route path="suppliers" element={<Suppliers />} />
        <Route path="warehouses" element={<Warehouses />} />
        <Route path="audit" element={<Guard perm="audit"><Audit /></Guard>} />
        <Route path="users" element={<Guard perm="users"><UsersPage /></Guard>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  // HashRouter keeps the URLs working when Spring Boot serves the built files (no server-side routing needed).
  return (
    <HashRouter>
      <ToastProvider>
        <AuthProvider>
          <Shell />
        </AuthProvider>
      </ToastProvider>
    </HashRouter>
  )
}

import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Boxes, ClipboardList, History, LayoutDashboard, LogOut, Menu, Package, Truck, Users, Warehouse } from 'lucide-react'
import { useAuth } from '../auth.jsx'

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/products', label: 'Products', icon: Package },
  { to: '/stock', label: 'Stock', icon: Boxes },
  { to: '/orders', label: 'Purchase orders', icon: ClipboardList },
  { to: '/suppliers', label: 'Suppliers', icon: Truck },
  { to: '/warehouses', label: 'Warehouses', icon: Warehouse },
  { to: '/audit', label: 'Audit log', icon: History, perm: 'audit' },
  { to: '/users', label: 'Users', icon: Users, perm: 'users' },
]

export default function Layout() {
  const { user, can, logout, roleLabel } = useAuth()
  const [open, setOpen] = useState(false)
  const location = useLocation()
  useEffect(() => setOpen(false), [location.pathname])

  return (
    <div className="app">
      <header className="topbar">
        <button className="icon-btn" style={{ color: '#fff' }} onClick={() => setOpen(true)} aria-label="Open menu">
          <Menu size={22} />
        </button>
        <b>Inventory Platform</b>
      </header>
      <aside className={'sidebar' + (open ? ' open' : '')}>
        <div className="brand">
          <div className="brand-mark">
            <Boxes size={20} color="#fff" aria-hidden="true" />
          </div>
          <div>
            <b>Inventory Platform</b>
            <small>Supply chain &amp; stock control</small>
          </div>
        </div>
        <nav className="nav" aria-label="Main">
          {NAV.filter((n) => !n.perm || can(n.perm)).map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end}>
              <Icon size={18} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="who">
          <b>{user.fullName || user.username}</b>
          <span>{roleLabel(user.role)}</span>
          <button className="btn ghost sm" onClick={logout}>
            <LogOut size={15} aria-hidden="true" /> Log out
          </button>
        </div>
      </aside>
      {open && <div className="backdrop" style={{ zIndex: 35, background: 'rgba(15,42,67,.4)' }} onClick={() => setOpen(false)} />}
      <main className="main">
        <Outlet />
      </main>
    </div>
  )
}

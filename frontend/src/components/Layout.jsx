import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Boxes, ClipboardList, History, LayoutDashboard, LogOut, Menu, Package, Truck, Users, Warehouse } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../auth.jsx'
import LanguageSwitcher from './LanguageSwitcher.jsx'

// labelKey: the text is looked up in the translation files (nav.<key>)
const NAV = [
  { to: '/', labelKey: 'dashboard', icon: LayoutDashboard, end: true },
  { to: '/products', labelKey: 'products', icon: Package },
  { to: '/stock', labelKey: 'stock', icon: Boxes },
  { to: '/orders', labelKey: 'orders', icon: ClipboardList },
  { to: '/suppliers', labelKey: 'suppliers', icon: Truck },
  { to: '/warehouses', labelKey: 'warehouses', icon: Warehouse },
  { to: '/audit', labelKey: 'audit', icon: History, perm: 'audit' },
  { to: '/users', labelKey: 'users', icon: Users, perm: 'users' },
]

export default function Layout() {
  const { t } = useTranslation()
  const { user, can, logout, roleLabel } = useAuth()
  const [open, setOpen] = useState(false)
  const location = useLocation()
  useEffect(() => setOpen(false), [location.pathname])

  return (
    <div className="app">
      <aside className={'sidebar' + (open ? ' open' : '')}>
        <div className="brand">
          <div className="brand-mark">
            <Boxes size={20} color="#fff" aria-hidden="true" />
          </div>
          <div>
            <b>{t('app.name')}</b>
            <small>{t('app.tagline')}</small>
          </div>
        </div>
        <nav className="nav" aria-label={t('nav.main')}>
          {NAV.filter((n) => !n.perm || can(n.perm)).map(({ to, labelKey, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end}>
              <Icon size={18} aria-hidden="true" />
              {t(`nav.${labelKey}`)}
            </NavLink>
          ))}
        </nav>
        <div className="who">
          <b>{user.fullName || user.username}</b>
          <span>{roleLabel(user.role)}</span>
          <button className="btn ghost sm" onClick={logout}>
            <LogOut size={15} aria-hidden="true" className="rtl-flip" /> {t('common.logout')}
          </button>
        </div>
      </aside>
      {open && <div className="backdrop" style={{ zIndex: 35, background: 'rgba(15,42,67,.4)' }} onClick={() => setOpen(false)} />}
      <div className="shell">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setOpen(true)} aria-label={t('nav.openMenu')}>
            <Menu size={22} />
          </button>
          <b className="topbar-title">{t('app.name')}</b>
          <LanguageSwitcher />
        </header>
        <main className="main">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

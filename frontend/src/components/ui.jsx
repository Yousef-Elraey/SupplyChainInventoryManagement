import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Search, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useFormat } from '../i18n/useFormat.js'

/* ---------- Toasts ---------- */
const ToastContext = createContext(null)
export const useToast = () => useContext(ToastContext)

export function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const push = useCallback((tone, text) => {
    const id = Math.random().toString(36).slice(2)
    setItems((x) => [...x, { id, tone, text }])
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 4200)
  }, [])
  const api = useMemo(() => ({ success: (t) => push('ok', t), error: (t) => push('err', t) }), [push])
  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((i) => (
          <div key={i.id} className={'toast ' + (i.tone === 'err' ? 'err' : '')}>
            {i.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

/* ---------- Basic pieces ---------- */
/** `flip`: the icon points in a direction (an arrow, a chevron), so it is mirrored when the page is right-to-left. */
export function Button({ variant = '', size = '', icon: Icon, flip = false, children, ...rest }) {
  return (
    <button className={`btn ${variant} ${size}`.trim()} {...rest}>
      {Icon && <Icon size={16} aria-hidden="true" className={flip ? 'rtl-flip' : undefined} />}
      {children}
    </button>
  )
}

export const Badge = ({ tone = 'gray', children }) => <span className={`badge ${tone}`}>{children}</span>

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="actions">{children}</div>
    </div>
  )
}

export function Spinner() {
  const { t } = useTranslation()
  return <div className="spinner" role="progressbar" aria-label={t('common.loading')} />
}

export function ErrorState({ message, onRetry }) {
  const { t } = useTranslation()
  return (
    <div className="alert err">
      {message} {onRetry && <button className="link-btn" onClick={onRetry}>{t('common.tryAgain')}</button>}
    </div>
  )
}

export function Empty({ title, children }) {
  const { t } = useTranslation()
  return (
    <div className="empty">
      <b>{title ?? t('common.nothingHere')}</b>
      {children}
    </div>
  )
}

export function Field({ label, hint, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  )
}

export function SearchInput({ value, onChange, placeholder }) {
  const { t } = useTranslation()
  const text = placeholder ?? t('common.search')
  return (
    <div className="search grow">
      <Search size={16} aria-hidden="true" />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={text} aria-label={text} />
    </div>
  )
}

/** A labelled date input for filter bars. The value is yyyy-MM-dd, or '' when empty. */
export function DateField({ label, value, onChange, min, max }) {
  return (
    <label className="muted" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', whiteSpace: 'nowrap' }}>
      {label}
      <input type="date" value={value} min={min || undefined} max={max || undefined} onChange={(e) => onChange(e.target.value)} style={{ width: 'auto' }} />
    </label>
  )
}

/* ---------- Modal ---------- */
export function Modal({ title, onClose, children, footer, wide }) {
  const { t } = useTranslation()
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  return createPortal(
    <div className="backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={'modal' + (wide ? ' wide' : '')} role="dialog" aria-modal="true" aria-label={title}>
        <header>
          <h2>{title}</h2>
          <button className="icon-btn no-print" onClick={onClose} aria-label={t('common.close')}>
            <X size={18} />
          </button>
        </header>
        <div className="modal-body print-area">{children}</div>
        {footer && <footer className="no-print">{footer}</footer>}
      </div>
    </div>,
    document.body,
  )
}

/* ---------- Data table with sorting and paging ---------- */
/**
 * Client mode (default): `rows` holds every row; the table sorts and pages them in the browser.
 * Server mode: pass server={{ page, size, totalElements, totalPages, onPageChange, sort, onSortChange }} and `rows` = the
 * current page only. The backend then does the paging and sorting. A column is sortable in this mode when it has a
 * `sortKey` (the backend field name, e.g. 'product.name'); clicking it calls onSortChange(sortKey).
 */
export function DataTable({ columns, rows, rowKey = 'id', pageSize = 10, empty, initialSort = null, server = null }) {
  const { t } = useTranslation()
  const fmt = useFormat()
  const isServer = !!server
  const [page, setPage] = useState(0)
  const [sort, setSort] = useState(initialSort)

  const sorted = useMemo(() => {
    if (!sort || isServer) return rows
    const col = columns.find((c) => c.key === sort.key)
    if (!col) return rows
    const val = col.sortValue || ((r) => r[col.key])
    const dir = sort.dir === 'asc' ? 1 : -1
    return [...rows].sort((a, b) => {
      const x = val(a)
      const y = val(b)
      return (x > y ? 1 : x < y ? -1 : 0) * dir
    })
  }, [rows, sort, columns, isServer])

  useEffect(() => setPage(0), [rows.length])

  const size = isServer ? server.size : pageSize
  const total = isServer ? server.totalElements : sorted.length
  const pages = isServer ? Math.max(1, server.totalPages) : Math.max(1, Math.ceil(sorted.length / pageSize))
  const current = isServer ? server.page : Math.min(page, pages - 1)
  const visible = isServer ? sorted : sorted.slice(current * pageSize, current * pageSize + pageSize)
  const goTo = (p) => (isServer ? server.onPageChange(p) : setPage(p))

  const toggleSort = (col) => {
    if (isServer) {
      if (col.sortKey && server.onSortChange) server.onSortChange(col.sortKey)
      return
    }
    if (!(col.sortValue || col.sortable)) return
    setSort((s) => (s && s.key === col.key ? { key: col.key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key: col.key, dir: 'asc' }))
  }

  if (rows.length === 0) {
    return (
      <div className="table-wrap">
        <Empty title={empty ?? t('table.nothingToShow')} />
      </div>
    )
  }

  return (
    <div className="table-wrap">
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              {columns.map((c) => {
                const canSort = isServer ? !!c.sortKey : !!(c.sortValue || c.sortable)
                const active = isServer
                  ? c.sortKey && server.sort && server.sort.key === c.sortKey ? server.sort : null
                  : sort && sort.key === c.key ? sort : null
                return (
                  <th
                    key={c.key}
                    className={`${c.align === 'right' ? 'right' : ''} ${canSort ? 'sortable' : ''}`}
                    onClick={() => toggleSort(c)}
                    aria-sort={active ? (active.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                  >
                    {c.header}
                    {active && (active.dir === 'asc' ? <ChevronUp size={13} /> : <ChevronDown size={13} />)}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r[rowKey]}>
                {columns.map((c) => (
                  <td key={c.key} className={c.align === 'right' ? 'right' : ''}>
                    {c.render ? c.render(r) : r[c.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="pager">
          <span>
            {t('table.range', { from: fmt.number(current * size + 1), to: fmt.number(Math.min((current + 1) * size, total)), total: fmt.number(total) })}
          </span>
          <div className="actions">
            <button className="icon-btn" onClick={() => goTo(current - 1)} disabled={current === 0} aria-label={t('table.previousPage')}>
              <ChevronLeft size={18} className="rtl-flip" />
            </button>
            <button className="icon-btn" onClick={() => goTo(current + 1)} disabled={current >= pages - 1} aria-label={t('table.nextPage')}>
              <ChevronRight size={18} className="rtl-flip" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

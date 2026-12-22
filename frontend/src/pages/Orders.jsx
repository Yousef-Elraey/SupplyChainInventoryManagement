import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Check, Plus, Printer, Send, Trash2, X, PackageCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { useApi } from '../useApi.js'
import { useServerTable } from '../useServerTable.js'
import { errorMessage } from '../i18n/errors.js'
import { useFormat } from '../i18n/useFormat.js'
import { Badge, Button, DataTable, DateField, ErrorState, Field, Modal, PageHeader, Spinner, useToast } from '../components/ui.jsx'
import { STATUS_TONE, poNumber } from '../utils.js'

const STEPS = ['PENDING', 'APPROVED', 'SENT', 'RECEIVED']
const STATUSES = ['PENDING', 'APPROVED', 'SENT', 'RECEIVED', 'REJECTED']

/** "PO-5" kept left-to-right as one unit inside an Arabic sentence (U+2066 ... U+2069 isolate it). */
const orderNumber = (id) => `\u2066${poNumber(id)}\u2069`

function OrderForm({ products, suppliers, prefill, onClose, onDone }) {
  const { t } = useTranslation()
  const fmt = useFormat()
  const toast = useToast()
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id ?? '')
  const [items, setItems] = useState([{ productId: prefill?.productId ?? products[0]?.id ?? '', quantity: prefill?.quantity ?? 10 }])
  const [busy, setBusy] = useState(false)

  const setItem = (i, k, v) => setItems((list) => list.map((it, idx) => (idx === i ? { ...it, [k]: v } : it)))
  const units = items.reduce((a, it) => a + (Number(it.quantity) || 0), 0)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    try {
      await api.post('/api/purchase-orders', {
        supplierId: Number(supplierId),
        items: items.map((it) => ({ productId: Number(it.productId), quantity: Number(it.quantity) })),
      })
      toast.success(t('orders.form.created'))
      onDone()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title={t('orders.form.title')} wide onClose={onClose} footer={<>
      <Button variant="secondary" type="button" onClick={onClose}>{t('common.cancel')}</Button>
      <Button type="submit" form="order-form" disabled={busy}>
        {t('orders.form.submit', { units: t('units.count', { count: units, formatted: fmt.number(units) }) })}
      </Button>
    </>}>
      <form id="order-form" onSubmit={submit}>
        <Field label={t('orders.form.supplier')}>
          <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} autoFocus>
            {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <p className="muted" style={{ margin: '0 0 8px', fontSize: '0.85rem', fontWeight: 500 }}>{t('orders.form.products')}</p>
        {items.map((it, i) => (
          <div className="item-row" key={i}>
            <select value={it.productId} onChange={(e) => setItem(i, 'productId', e.target.value)} aria-label={t('orders.form.productN', { n: fmt.number(i + 1) })}>
              {products.map((p) => <option key={p.id} value={p.id}>{p.code} - {p.name}</option>)}
            </select>
            <input type="number" min="1" value={it.quantity} onChange={(e) => setItem(i, 'quantity', e.target.value)} aria-label={t('orders.form.quantityN', { n: fmt.number(i + 1) })} required />
            <button type="button" className="icon-btn" onClick={() => setItems((l) => l.filter((_, idx) => idx !== i))} disabled={items.length === 1} aria-label={t('orders.form.removeProduct')}>
              <Trash2 size={17} />
            </button>
          </div>
        ))}
        <Button type="button" variant="secondary" size="sm" icon={Plus} onClick={() => setItems((l) => [...l, { productId: products[0]?.id ?? '', quantity: 10 }])}>
          {t('orders.form.addProduct')}
        </Button>
      </form>
    </Modal>
  )
}

function OrderDetail({ order, warehouses, onClose, onChanged }) {
  const { t } = useTranslation()
  const fmt = useFormat()
  const { can } = useAuth()
  const toast = useToast()
  const [warehouseId, setWarehouseId] = useState(warehouses[0]?.id ?? '')
  const [busy, setBusy] = useState(false)

  async function run(kind, body, toastKey) {
    setBusy(true)
    try {
      // The backend answers with the updated order (status 200), so the dialog can show it straight away
      const updated = await api.post(`/api/purchase-orders/${order.id}/${kind}`, body)
      toast.success(t(`orders.detail.toasts.${toastKey}`))
      await onChanged(updated)
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const stepIndex = STEPS.indexOf(order.status)
  const units = order.items.reduce((a, i) => a + i.quantity, 0)
  const number = orderNumber(order.id)
  const statusLabel = (s) => t(`status.${s}`, { defaultValue: s })

  const footer = (
    <>
      <Button variant="secondary" icon={Printer} onClick={() => window.print()}>{t('orders.detail.print')}</Button>
      {order.status === 'PENDING' && can('poDecide') && (
        <>
          <Button variant="danger" icon={X} disabled={busy} onClick={() => run('reject', undefined, 'rejected')}>{t('orders.detail.reject')}</Button>
          <Button icon={Check} disabled={busy} onClick={() => run('approve', undefined, 'approved')}>{t('orders.detail.approve')}</Button>
        </>
      )}
      {order.status === 'APPROVED' && can('poSend') && (
        <Button icon={Send} flip disabled={busy} onClick={() => run('send', undefined, 'sent')}>{t('orders.detail.send')}</Button>
      )}
      {(order.status === 'APPROVED' || order.status === 'SENT') && can('poReceive') && (
        <>
          <select style={{ width: 'auto' }} value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} aria-label={t('orders.detail.receivingWarehouse')}>
            {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
          <Button icon={PackageCheck} disabled={busy} onClick={() => run('receive', { warehouseId: Number(warehouseId) }, 'received')}>
            {t('orders.detail.receive')}
          </Button>
        </>
      )}
    </>
  )

  return (
    <Modal title={t('orders.detail.title', { number })} wide onClose={onClose} footer={footer}>
      <h3 className="print-only" style={{ marginBottom: 12 }}>{t('orders.detail.title', { number })}</h3>
      {order.status === 'REJECTED' ? (
        <div className="alert err">{t('orders.detail.rejectedBy', { name: order.approvedBy })}</div>
      ) : (
        <div className="stepper" aria-label={t('orders.detail.progress')}>
          {STEPS.map((s, i) => <div key={s} className={'step' + (i <= stepIndex ? ' done' : '')}>{t(`orders.detail.steps.${s}`)}</div>)}
        </div>
      )}
      <div className="meta">
        <div><span>{t('orders.detail.supplier')}</span><b>{order.supplier.name}</b></div>
        <div>
          <span>{t('orders.detail.contact')}</span>
          {[order.supplier.contactPerson, order.supplier.phone].filter(Boolean).join(t('common.listSeparator')) || '-'}
        </div>
        <div><span>{t('orders.detail.status')}</span><Badge tone={STATUS_TONE[order.status]}>{statusLabel(order.status)}</Badge></div>
        <div><span>{t('orders.detail.created')}</span>{t('orders.detail.createdValue', { user: order.createdBy, date: fmt.dateTime(order.createdAt) })}</div>
        {order.approvedBy && <div><span>{order.status === 'REJECTED' ? t('orders.detail.rejectedByLabel') : t('orders.detail.approvedBy')}</span>{order.approvedBy}</div>}
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>{t('orders.detail.code')}</th><th>{t('orders.detail.product')}</th><th className="right">{t('orders.detail.quantity')}</th></tr></thead>
          <tbody>
            {order.items.map((i) => (
              <tr key={i.id}><td className="mono">{i.product.code}</td><td>{i.product.name}</td><td className="right num"><b>{fmt.number(i.quantity)}</b> <span className="muted">{i.product.unit}</span></td></tr>
            ))}
            <tr><td colSpan={2}><b>{t('orders.detail.totalUnits')}</b></td><td className="right num"><b>{fmt.number(units)}</b></td></tr>
          </tbody>
        </table>
      </div>
    </Modal>
  )
}

export default function Orders() {
  const { t } = useTranslation()
  const fmt = useFormat()
  const { can } = useAuth()
  const [params, setParams] = useSearchParams()

  // Products, suppliers and warehouses are small reference lists: needed for the dialogs and the supplier filter
  const { data, loading, error, reload } = useApi(async () => {
    const [products, suppliers, warehouses] = await Promise.all([
      api.getAll('/api/products'), api.getAll('/api/suppliers'), api.getAll('/api/warehouses'),
    ])
    return { products, suppliers, warehouses }
  }, [])

  // The orders themselves are filtered, sorted and paged by the backend (POST /api/purchase-orders/search)
  const table = useServerTable({
    url: '/api/purchase-orders/search',
    size: 10,
    initialFilters: { status: '', supplierId: '', createdFrom: '', createdTo: '' },
    initialSort: { key: 'id', dir: 'desc' },
  })

  // Number of orders per status for the chips: they follow the other filters (supplier, dates), but not the status itself
  const otherFilters = { ...table.applied }
  delete otherFilters.status
  const counts = useApi(async () => {
    const pages = await Promise.all(
      STATUSES.map((s) => api.search('/api/purchase-orders/search', { ...otherFilters, status: s }, { size: 1 })),
    )
    const c = { ALL: 0 }
    STATUSES.forEach((s, i) => {
      c[s] = pages[i].totalElements
      c.ALL += pages[i].totalElements
    })
    return c
  }, [JSON.stringify(otherFilters)])

  const [creating, setCreating] = useState(null)
  const [detail, setDetail] = useState(null)

  // "Create order" button on the dashboard opens this page with ?product=..&qty=..
  useEffect(() => {
    if (data && params.get('product')) {
      setCreating({ productId: Number(params.get('product')), quantity: Number(params.get('qty')) || 10 })
      setParams({}, { replace: true })
    }
  }, [data, params, setParams])

  if (loading) return <Spinner />
  if (error && !data) return <ErrorState message={error} onRetry={reload} />

  const refresh = () => {
    table.reload()
    counts.reload()
  }
  const countOf = counts.data || {}
  const activeStatus = table.filters.status || 'ALL'
  const statusLabel = (s) => t(`status.${s}`, { defaultValue: s })

  const columns = [
    { key: 'id', header: t('orders.columns.order'), sortKey: 'id', render: (o) => <span className="mono"><b>{poNumber(o.id)}</b></span> },
    { key: 'supplier', header: t('orders.columns.supplier'), sortKey: 'supplier.name', render: (o) => o.supplier.name },
    {
      key: 'items',
      header: t('orders.columns.items'),
      render: (o) => {
        const products = o.items.length
        const units = o.items.reduce((a, i) => a + i.quantity, 0)
        return t('orders.productsCount', { count: products, formatted: fmt.number(products) })
          + t('common.listSeparator')
          + t('units.count', { count: units, formatted: fmt.number(units) })
      },
    },
    { key: 'status', header: t('orders.columns.status'), sortKey: 'status', render: (o) => <Badge tone={STATUS_TONE[o.status]}>{statusLabel(o.status)}</Badge> },
    { key: 'createdBy', header: t('orders.columns.createdBy'), sortKey: 'createdBy' },
    { key: 'createdAt', header: t('orders.columns.date'), sortKey: 'createdAt', render: (o) => <span className="num">{fmt.dateTime(o.createdAt)}</span> },
    { key: 'act', header: '', align: 'right', render: (o) => <Button size="sm" variant="secondary" onClick={() => setDetail(o)}>{t('orders.open')}</Button> },
  ]
  const chips = [['ALL', t('orders.all')], ...STATUSES.map((s) => [s, statusLabel(s)])]

  return (
    <>
      <PageHeader title={t('orders.title')} subtitle={t('orders.subtitle')}>
        {can('poCreate') && <Button icon={Plus} onClick={() => setCreating({})}>{t('orders.new')}</Button>}
      </PageHeader>
      <div className="chips" role="group" aria-label={t('orders.filterByStatus')}>
        {chips.map(([key, label]) => (
          <button key={key} className={'chip' + (activeStatus === key ? ' on' : '')} onClick={() => table.setFilter('status', key === 'ALL' ? '' : key, true)}>
            {label}<em>{fmt.number(countOf[key] || 0)}</em>
          </button>
        ))}
      </div>
      <div className="toolbar">
        <select value={table.filters.supplierId} onChange={(e) => table.setFilter('supplierId', e.target.value, true)} aria-label={t('orders.supplier')}>
          <option value="">{t('orders.allSuppliers')}</option>
          {data.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <DateField label={t('common.from')} value={table.filters.createdFrom} max={table.filters.createdTo} onChange={(v) => table.setFilter('createdFrom', v, true)} />
        <DateField label={t('common.to')} value={table.filters.createdTo} min={table.filters.createdFrom} onChange={(v) => table.setFilter('createdTo', v, true)} />
        {table.hasFilters && <Button variant="secondary" size="sm" onClick={table.clearFilters}>{t('common.clearFilters')}</Button>}
      </div>
      {table.error && <ErrorState message={table.error} onRetry={table.reload} />}
      {table.loading ? (
        <Spinner />
      ) : (
        <DataTable columns={columns} rows={table.rows} empty={t('orders.empty')} server={table.server} />
      )}
      {creating && (
        <OrderForm products={data.products} suppliers={data.suppliers} prefill={creating} onClose={() => setCreating(null)} onDone={() => { setCreating(null); refresh() }} />
      )}
      {detail && (
        <OrderDetail
          order={detail}
          warehouses={data.warehouses}
          onClose={() => setDetail(null)}
          onChanged={(updated) => {
            setDetail(updated)
            refresh()
          }}
        />
      )}
    </>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Check, Plus, Printer, Send, Trash2, X, PackageCheck } from 'lucide-react'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { useApi } from '../useApi.js'
import { Badge, Button, DataTable, ErrorState, Field, Modal, PageHeader, Spinner, useToast } from '../components/ui.jsx'
import { STATUS_TONE, fmtDate, poNumber } from '../utils.js'

const STEPS = [['PENDING', 'Created'], ['APPROVED', 'Approved'], ['SENT', 'Sent to supplier'], ['RECEIVED', 'Received']]
const cap = (s) => s.charAt(0) + s.slice(1).toLowerCase()

function OrderForm({ products, suppliers, prefill, onClose, onDone }) {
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
      toast.success('Purchase order created and waiting for approval')
      onDone()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title="New purchase order" wide onClose={onClose} footer={<>
      <Button variant="secondary" type="button" onClick={onClose}>Cancel</Button>
      <Button type="submit" form="order-form" disabled={busy}>Create order ({units} units)</Button>
    </>}>
      <form id="order-form" onSubmit={submit}>
        <Field label="Supplier">
          <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} autoFocus>
            {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <p className="muted" style={{ margin: '0 0 8px', fontSize: '0.85rem', fontWeight: 500 }}>Products</p>
        {items.map((it, i) => (
          <div className="item-row" key={i}>
            <select value={it.productId} onChange={(e) => setItem(i, 'productId', e.target.value)} aria-label={`Product ${i + 1}`}>
              {products.map((p) => <option key={p.id} value={p.id}>{p.code} - {p.name}</option>)}
            </select>
            <input type="number" min="1" value={it.quantity} onChange={(e) => setItem(i, 'quantity', e.target.value)} aria-label={`Quantity ${i + 1}`} required />
            <button type="button" className="icon-btn" onClick={() => setItems((l) => l.filter((_, idx) => idx !== i))} disabled={items.length === 1} aria-label="Remove product">
              <Trash2 size={17} />
            </button>
          </div>
        ))}
        <Button type="button" variant="secondary" size="sm" icon={Plus} onClick={() => setItems((l) => [...l, { productId: products[0]?.id ?? '', quantity: 10 }])}>
          Add another product
        </Button>
      </form>
    </Modal>
  )
}

function OrderDetail({ order, warehouses, onClose, onChanged }) {
  const { can } = useAuth()
  const toast = useToast()
  const [warehouseId, setWarehouseId] = useState(warehouses[0]?.id ?? '')
  const [busy, setBusy] = useState(false)

  async function run(kind, body, message) {
    setBusy(true)
    try {
      await api.post(`/api/purchase-orders/${order.id}/${kind}`, body)
      toast.success(message)
      await onChanged()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  const stepIndex = STEPS.findIndex(([s]) => s === order.status)
  const units = order.items.reduce((a, i) => a + i.quantity, 0)

  const footer = (
    <>
      <Button variant="secondary" icon={Printer} onClick={() => window.print()}>Print / Save as PDF</Button>
      {order.status === 'PENDING' && can('poDecide') && (
        <>
          <Button variant="danger" icon={X} disabled={busy} onClick={() => run('reject', undefined, 'Order rejected')}>Reject</Button>
          <Button icon={Check} disabled={busy} onClick={() => run('approve', undefined, 'Order approved')}>Approve</Button>
        </>
      )}
      {order.status === 'APPROVED' && can('poSend') && (
        <Button icon={Send} disabled={busy} onClick={() => run('send', undefined, 'Order sent to the supplier')}>Send to supplier</Button>
      )}
      {(order.status === 'APPROVED' || order.status === 'SENT') && can('poReceive') && (
        <>
          <select style={{ width: 'auto' }} value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} aria-label="Receiving warehouse">
            {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
          <Button icon={PackageCheck} disabled={busy} onClick={() => run('receive', { warehouseId: Number(warehouseId) }, 'Goods received and stock updated')}>
            Receive goods
          </Button>
        </>
      )}
    </>
  )

  return (
    <Modal title={`Purchase order ${poNumber(order.id)}`} wide onClose={onClose} footer={footer}>
      <h3 className="print-only" style={{ marginBottom: 12 }}>Purchase order {poNumber(order.id)}</h3>
      {order.status === 'REJECTED' ? (
        <div className="alert err">This order was rejected by {order.approvedBy}.</div>
      ) : (
        <div className="stepper" aria-label="Order progress">
          {STEPS.map(([s, label], i) => <div key={s} className={'step' + (i <= stepIndex ? ' done' : '')}>{label}</div>)}
        </div>
      )}
      <div className="meta">
        <div><span>Supplier</span><b>{order.supplier.name}</b></div>
        <div><span>Contact</span>{order.supplier.contactPerson || '-'}{order.supplier.phone ? `, ${order.supplier.phone}` : ''}</div>
        <div><span>Status</span><Badge tone={STATUS_TONE[order.status]}>{cap(order.status)}</Badge></div>
        <div><span>Created</span>{order.createdBy}, {fmtDate(order.createdAt)}</div>
        {order.approvedBy && <div><span>{order.status === 'REJECTED' ? 'Rejected by' : 'Approved by'}</span>{order.approvedBy}</div>}
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Code</th><th>Product</th><th className="right">Quantity</th></tr></thead>
          <tbody>
            {order.items.map((i) => (
              <tr key={i.id}><td className="mono">{i.product.code}</td><td>{i.product.name}</td><td className="right num"><b>{i.quantity}</b> <span className="muted">{i.product.unit}</span></td></tr>
            ))}
            <tr><td colSpan={2}><b>Total units</b></td><td className="right num"><b>{units}</b></td></tr>
          </tbody>
        </table>
      </div>
    </Modal>
  )
}

export default function Orders() {
  const { can } = useAuth()
  const [params, setParams] = useSearchParams()
  const { data, loading, error, reload } = useApi(async () => {
    const [orders, products, suppliers, warehouses] = await Promise.all([
      api.getAll('/api/purchase-orders'), api.getAll('/api/products'), api.getAll('/api/suppliers'), api.getAll('/api/warehouses'),
    ])
    return { orders, products, suppliers, warehouses }
  }, [])
  const [filter, setFilter] = useState('ALL')
  const [creating, setCreating] = useState(null)
  const [detailId, setDetailId] = useState(null)

  // "Create order" button on the dashboard opens this page with ?product=..&qty=..
  useEffect(() => {
    if (data && params.get('product')) {
      setCreating({ productId: Number(params.get('product')), quantity: Number(params.get('qty')) || 10 })
      setParams({}, { replace: true })
    }
  }, [data, params, setParams])

  const counts = useMemo(() => {
    const c = { ALL: 0 }
    ;(data?.orders || []).forEach((o) => { c.ALL++; c[o.status] = (c[o.status] || 0) + 1 })
    return c
  }, [data])
  const rows = useMemo(() => (data?.orders || []).filter((o) => filter === 'ALL' || o.status === filter), [data, filter])

  if (loading) return <Spinner />
  if (error && !data) return <ErrorState message={error} onRetry={reload} />

  const detail = detailId ? data.orders.find((o) => o.id === detailId) : null
  const columns = [
    { key: 'id', header: 'Order', sortable: true, render: (o) => <span className="mono"><b>{poNumber(o.id)}</b></span> },
    { key: 'supplier', header: 'Supplier', sortValue: (o) => o.supplier.name, render: (o) => o.supplier.name },
    { key: 'items', header: 'Items', render: (o) => `${o.items.length} product${o.items.length === 1 ? '' : 's'}, ${o.items.reduce((a, i) => a + i.quantity, 0)} units` },
    { key: 'status', header: 'Status', render: (o) => <Badge tone={STATUS_TONE[o.status]}>{cap(o.status)}</Badge> },
    { key: 'createdBy', header: 'Created by' },
    { key: 'createdAt', header: 'Date', sortValue: (o) => o.createdAt, render: (o) => <span className="num">{fmtDate(o.createdAt)}</span> },
    { key: 'act', header: '', align: 'right', render: (o) => <Button size="sm" variant="secondary" onClick={() => setDetailId(o.id)}>Open</Button> },
  ]
  const filters = [['ALL', 'All'], ['PENDING', 'Pending'], ['APPROVED', 'Approved'], ['SENT', 'Sent'], ['RECEIVED', 'Received'], ['REJECTED', 'Rejected']]

  return (
    <>
      <PageHeader title="Purchase orders" subtitle="Create, approve, send and receive orders.">
        {can('poCreate') && <Button icon={Plus} onClick={() => setCreating({})}>New purchase order</Button>}
      </PageHeader>
      <div className="chips" role="group" aria-label="Filter by status">
        {filters.map(([key, label]) => (
          <button key={key} className={'chip' + (filter === key ? ' on' : '')} onClick={() => setFilter(key)}>
            {label}<em>{counts[key] || 0}</em>
          </button>
        ))}
      </div>
      <DataTable columns={columns} rows={rows} pageSize={10} empty="No purchase orders in this view." initialSort={{ key: 'id', dir: 'desc' }} />
      {creating && (
        <OrderForm products={data.products} suppliers={data.suppliers} prefill={creating} onClose={() => setCreating(null)} onDone={() => { setCreating(null); reload() }} />
      )}
      {detail && <OrderDetail order={detail} warehouses={data.warehouses} onClose={() => setDetailId(null)} onChanged={reload} />}
    </>
  )
}

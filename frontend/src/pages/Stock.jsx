import { useEffect, useState } from 'react'
import { ArrowLeftRight, ClipboardCheck, PackageMinus, PackagePlus } from 'lucide-react'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { useApi } from '../useApi.js'
import { useServerTable } from '../useServerTable.js'
import { Badge, Button, DataTable, DateField, ErrorState, Field, Modal, PageHeader, SearchInput, Spinner, useToast } from '../components/ui.jsx'
import { MOVE_LABEL, MOVE_TONE, fmtDate } from '../utils.js'

const MODES = {
  receive: { title: 'Receive stock', endpoint: 'in', qty: 'Quantity received', done: 'Stock received' },
  issue: { title: 'Issue stock', endpoint: 'out', qty: 'Quantity issued', done: 'Stock issued' },
  adjust: { title: 'Set counted quantity', endpoint: 'adjust', qty: 'Counted quantity', done: 'Stock adjusted' },
  transfer: { title: 'Transfer between warehouses', endpoint: 'transfer', qty: 'Quantity to transfer', done: 'Stock transferred' },
}

function StockOpModal({ mode, products, warehouses, onClose, onDone }) {
  const toast = useToast()
  const m = MODES[mode]
  const [f, setF] = useState({
    productId: products[0]?.id ?? '',
    warehouseId: warehouses[0]?.id ?? '',
    toWarehouseId: warehouses[1]?.id ?? warehouses[0]?.id ?? '',
    quantity: '',
    reason: '',
  })
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))

  // "Available now": ask the backend for just this product in this warehouse (no row = nothing in stock)
  const [available, setAvailable] = useState(null)
  useEffect(() => {
    if (!f.productId || !f.warehouseId) return undefined
    let cancelled = false
    setAvailable(null)
    api
      .search('/api/stock/search', { productId: f.productId, warehouseId: f.warehouseId }, { size: 1 })
      .then((page) => {
        if (!cancelled) setAvailable(page.content[0]?.quantity ?? 0)
      })
      .catch(() => {
        if (!cancelled) setAvailable(null)
      })
    return () => {
      cancelled = true
    }
  }, [f.productId, f.warehouseId])

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    try {
      await api.post(`/api/stock/${m.endpoint}`, {
        productId: Number(f.productId),
        warehouseId: Number(f.warehouseId),
        toWarehouseId: Number(f.toWarehouseId),
        quantity: Number(f.quantity),
        reason: f.reason,
      })
      toast.success(m.done)
      onDone()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title={m.title} onClose={onClose} footer={<>
      <Button variant="secondary" type="button" onClick={onClose}>Cancel</Button>
      <Button type="submit" form="stock-form" disabled={busy}>Confirm</Button>
    </>}>
      <form id="stock-form" onSubmit={submit}>
        <Field label="Product">
          <select value={f.productId} onChange={set('productId')} autoFocus>
            {products.map((p) => <option key={p.id} value={p.id}>{p.code} - {p.name}</option>)}
          </select>
        </Field>
        <div className="form-row">
          <Field label={mode === 'transfer' ? 'From warehouse' : 'Warehouse'}>
            <select value={f.warehouseId} onChange={set('warehouseId')}>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </Field>
          {mode === 'transfer' && (
            <Field label="To warehouse">
              <select value={f.toWarehouseId} onChange={set('toWarehouseId')}>
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </Field>
          )}
        </div>
        <p className="muted" style={{ marginTop: -4 }}>Available now in this warehouse: <b className="num">{available === null ? '...' : available}</b></p>
        <Field label={m.qty}>
          <input type="number" min={mode === 'adjust' ? 0 : 1} value={f.quantity} onChange={set('quantity')} required />
        </Field>
        <Field label="Reason" hint={mode === 'adjust' ? 'Required: explain the difference.' : 'Optional'}>
          <input value={f.reason} onChange={set('reason')} required={mode === 'adjust'} />
        </Field>
      </form>
    </Modal>
  )
}

export default function Stock() {
  const { can } = useAuth()
  // Products and warehouses are small reference lists: needed for the filters and the dialogs
  const { data, loading, error, reload } = useApi(async () => {
    const [products, warehouses] = await Promise.all([api.getAll('/api/products'), api.getAll('/api/warehouses')])
    return { products, warehouses }
  }, [])

  // Stock levels and movements are searched, sorted and paged by the backend
  const levels = useServerTable({
    url: '/api/stock/search',
    size: 12,
    initialFilters: { keyword: '', warehouseId: '' },
    initialSort: { key: 'product.name', dir: 'asc' },
  })
  const moves = useServerTable({
    url: '/api/stock/movements/search',
    size: 12,
    initialFilters: { keyword: '', type: '', warehouseId: '', createdFrom: '', createdTo: '' },
    initialSort: { key: 'createdAt', dir: 'desc' },
  })
  const [tab, setTab] = useState('levels')
  const [mode, setMode] = useState(null)

  if (loading) return <Spinner />
  if (error && !data) return <ErrorState message={error} onRetry={reload} />

  const levelColumns = [
    { key: 'code', header: 'Code', sortKey: 'product.code', render: (l) => <span className="mono">{l.product.code}</span> },
    { key: 'product', header: 'Product', sortKey: 'product.name', render: (l) => l.product.name },
    { key: 'warehouse', header: 'Warehouse', sortKey: 'warehouse.name', render: (l) => l.warehouse.name },
    { key: 'quantity', header: 'Quantity', align: 'right', sortKey: 'quantity', render: (l) => <b className="num">{l.quantity}</b> },
    { key: 'unit', header: 'Unit', render: (l) => <span className="muted">{l.product.unit}</span> },
  ]
  const moveColumns = [
    { key: 'createdAt', header: 'Date', sortKey: 'createdAt', render: (m) => <span className="num">{fmtDate(m.createdAt)}</span> },
    { key: 'type', header: 'Type', sortKey: 'type', render: (m) => <Badge tone={MOVE_TONE[m.type]}>{MOVE_LABEL[m.type] || m.type}</Badge> },
    { key: 'product', header: 'Product', sortKey: 'product.name', render: (m) => m.product.name },
    { key: 'warehouse', header: 'Warehouse', sortKey: 'warehouse.name', render: (m) => m.warehouse.name },
    { key: 'quantity', header: 'Change', align: 'right', sortKey: 'quantity', render: (m) => <b className="num" style={{ color: m.quantity < 0 ? 'var(--red)' : 'var(--green)' }}>{m.quantity > 0 ? '+' : ''}{m.quantity}</b> },
    { key: 'reason', header: 'Reason', sortKey: 'reason' },
    { key: 'performedBy', header: 'By', sortKey: 'performedBy' },
  ]

  const warehouseSelect = (table) => (
    <select value={table.filters.warehouseId} onChange={(e) => table.setFilter('warehouseId', e.target.value, true)} aria-label="Warehouse">
      <option value="">All warehouses</option>
      {data.warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
    </select>
  )

  return (
    <>
      <PageHeader title="Stock" subtitle="Quantities in every warehouse, and every change made to them.">
        {can('stockOps') && (
          <>
            <Button icon={PackagePlus} onClick={() => setMode('receive')}>Receive</Button>
            <Button icon={PackageMinus} variant="secondary" onClick={() => setMode('issue')}>Issue</Button>
            <Button icon={ClipboardCheck} variant="secondary" onClick={() => setMode('adjust')}>Count</Button>
            <Button icon={ArrowLeftRight} variant="secondary" onClick={() => setMode('transfer')}>Transfer</Button>
          </>
        )}
      </PageHeader>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'levels'} className={tab === 'levels' ? 'on' : ''} onClick={() => setTab('levels')}>By warehouse</button>
        <button role="tab" aria-selected={tab === 'moves'} className={tab === 'moves' ? 'on' : ''} onClick={() => setTab('moves')}>Movements</button>
      </div>

      {tab === 'levels' && (
        <>
          <div className="toolbar">
            <SearchInput value={levels.filters.keyword} onChange={(v) => levels.setFilter('keyword', v)} placeholder="Search by name or code" />
            {warehouseSelect(levels)}
            {levels.hasFilters && <Button variant="secondary" size="sm" onClick={levels.clearFilters}>Clear filters</Button>}
          </div>
          {levels.error && <ErrorState message={levels.error} onRetry={levels.reload} />}
          {levels.loading ? (
            <Spinner />
          ) : (
            <DataTable columns={levelColumns} rows={levels.rows} empty="No stock found." server={levels.server} />
          )}
        </>
      )}

      {tab === 'moves' && (
        <>
          <div className="toolbar">
            <SearchInput value={moves.filters.keyword} onChange={(v) => moves.setFilter('keyword', v)} placeholder="Search by product or reason" />
            <select value={moves.filters.type} onChange={(e) => moves.setFilter('type', e.target.value, true)} aria-label="Movement type">
              <option value="">All types</option>
              {Object.entries(MOVE_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            {warehouseSelect(moves)}
            <DateField label="From" value={moves.filters.createdFrom} max={moves.filters.createdTo} onChange={(v) => moves.setFilter('createdFrom', v, true)} />
            <DateField label="To" value={moves.filters.createdTo} min={moves.filters.createdFrom} onChange={(v) => moves.setFilter('createdTo', v, true)} />
            {moves.hasFilters && <Button variant="secondary" size="sm" onClick={moves.clearFilters}>Clear filters</Button>}
          </div>
          {moves.error && <ErrorState message={moves.error} onRetry={moves.reload} />}
          {moves.loading ? (
            <Spinner />
          ) : (
            <DataTable columns={moveColumns} rows={moves.rows} empty="No stock movements match these filters." server={moves.server} />
          )}
        </>
      )}

      {mode && (
        <StockOpModal
          mode={mode}
          products={data.products}
          warehouses={data.warehouses}
          onClose={() => setMode(null)}
          onDone={() => {
            setMode(null)
            levels.reload()
            moves.setPage(0) // a new movement shows up on the first page
            moves.reload()
          }}
        />
      )}
    </>
  )
}

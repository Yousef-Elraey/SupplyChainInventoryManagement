import { useMemo, useState } from 'react'
import { ArrowLeftRight, ClipboardCheck, PackageMinus, PackagePlus } from 'lucide-react'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { useApi } from '../useApi.js'
import { Badge, Button, DataTable, ErrorState, Field, Modal, PageHeader, SearchInput, Spinner, useToast } from '../components/ui.jsx'
import { MOVE_LABEL, MOVE_TONE, fmtDate } from '../utils.js'

const MOVES_PER_PAGE = 12

const MODES = {
  receive: { title: 'Receive stock', endpoint: 'in', qty: 'Quantity received', done: 'Stock received' },
  issue: { title: 'Issue stock', endpoint: 'out', qty: 'Quantity issued', done: 'Stock issued' },
  adjust: { title: 'Set counted quantity', endpoint: 'adjust', qty: 'Counted quantity', done: 'Stock adjusted' },
  transfer: { title: 'Transfer between warehouses', endpoint: 'transfer', qty: 'Quantity to transfer', done: 'Stock transferred' },
}

function StockOpModal({ mode, products, warehouses, levels, onClose, onDone }) {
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
  const available = levels.find((l) => l.product.id === Number(f.productId) && l.warehouse.id === Number(f.warehouseId))?.quantity ?? 0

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
        <p className="muted" style={{ marginTop: -4 }}>Available now in this warehouse: <b className="num">{available}</b></p>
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
  const { data, loading, error, reload } = useApi(async () => {
    const [levels, products, warehouses] = await Promise.all([
      api.getAll('/api/stock'), api.getAll('/api/products'), api.getAll('/api/warehouses'),
    ])
    return { levels, products, warehouses }
  }, [])
  const [tab, setTab] = useState('levels')
  const [q, setQ] = useState('')
  const [wh, setWh] = useState('')
  const [mode, setMode] = useState(null)
  // Movements keep growing, so they are loaded one page at a time from the backend
  const [movePage, setMovePage] = useState(0)
  const moves = useApi(() => api.getPage('/api/stock/movements', { page: movePage, size: MOVES_PER_PAGE }), [movePage])

  const levelRows = useMemo(() => {
    if (!data) return []
    const term = q.trim().toLowerCase()
    return data.levels
      .filter((l) => !wh || String(l.warehouse.id) === wh)
      .filter((l) => !term || l.product.name.toLowerCase().includes(term) || l.product.code.toLowerCase().includes(term))
  }, [data, q, wh])

  if (loading) return <Spinner />
  if (error && !data) return <ErrorState message={error} onRetry={reload} />

  const levelColumns = [
    { key: 'code', header: 'Code', sortValue: (l) => l.product.code, render: (l) => <span className="mono">{l.product.code}</span> },
    { key: 'product', header: 'Product', sortValue: (l) => l.product.name, render: (l) => l.product.name },
    { key: 'warehouse', header: 'Warehouse', sortValue: (l) => l.warehouse.name, render: (l) => l.warehouse.name },
    { key: 'quantity', header: 'Quantity', align: 'right', sortValue: (l) => l.quantity, render: (l) => <b className="num">{l.quantity}</b> },
    { key: 'unit', header: 'Unit', render: (l) => <span className="muted">{l.product.unit}</span> },
  ]
  const moveColumns = [
    { key: 'createdAt', header: 'Date', sortValue: (m) => m.createdAt, render: (m) => <span className="num">{fmtDate(m.createdAt)}</span> },
    { key: 'type', header: 'Type', render: (m) => <Badge tone={MOVE_TONE[m.type]}>{MOVE_LABEL[m.type] || m.type}</Badge> },
    { key: 'product', header: 'Product', render: (m) => m.product.name },
    { key: 'warehouse', header: 'Warehouse', render: (m) => m.warehouse.name },
    { key: 'quantity', header: 'Change', align: 'right', render: (m) => <b className="num" style={{ color: m.quantity < 0 ? 'var(--red)' : 'var(--green)' }}>{m.quantity > 0 ? '+' : ''}{m.quantity}</b> },
    { key: 'reason', header: 'Reason' },
    { key: 'performedBy', header: 'By' },
  ]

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
      {tab === 'levels' ? (
        <>
          <div className="toolbar">
            <SearchInput value={q} onChange={setQ} placeholder="Search by name or code" />
            <select value={wh} onChange={(e) => setWh(e.target.value)} aria-label="Warehouse">
              <option value="">All warehouses</option>
              {data.warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>
          <DataTable columns={levelColumns} rows={levelRows} pageSize={12} empty="No stock recorded yet." initialSort={{ key: 'product', dir: 'asc' }} />
        </>
      ) : moves.data ? (
        <>
          {moves.error && <ErrorState message={moves.error} onRetry={moves.reload} />}
          <DataTable
            columns={moveColumns}
            rows={moves.data.content}
            empty="No stock movements yet."
            server={{
              page: moves.data.page,
              size: moves.data.size,
              totalElements: moves.data.totalElements,
              totalPages: moves.data.totalPages,
              onPageChange: setMovePage,
            }}
          />
        </>
      ) : moves.error ? (
        <ErrorState message={moves.error} onRetry={moves.reload} />
      ) : (
        <Spinner />
      )}
      {mode && (
        <StockOpModal
          mode={mode}
          products={data.products}
          warehouses={data.warehouses}
          levels={data.levels}
          onClose={() => setMode(null)}
          onDone={() => {
            setMode(null)
            reload()
            // a new movement shows up on the first page
            if (movePage === 0) moves.reload()
            else setMovePage(0)
          }}
        />
      )}
    </>
  )
}

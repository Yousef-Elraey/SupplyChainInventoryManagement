import { useEffect, useState } from 'react'
import { ArrowLeftRight, ClipboardCheck, PackageMinus, PackagePlus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { useApi } from '../useApi.js'
import { useServerTable } from '../useServerTable.js'
import { errorMessage } from '../i18n/errors.js'
import { useFormat } from '../i18n/useFormat.js'
import { Badge, Button, DataTable, DateField, ErrorState, Field, Modal, PageHeader, SearchInput, Spinner, useToast } from '../components/ui.jsx'
import { MOVE_TONE, MOVE_TYPES } from '../utils.js'

// The texts of each mode are in stock.modes.<mode> (title, quantity, done)
const ENDPOINT = { receive: 'in', issue: 'out', adjust: 'adjust', transfer: 'transfer' }

function StockOpModal({ mode, products, warehouses, onClose, onDone }) {
  const { t } = useTranslation()
  const fmt = useFormat()
  const toast = useToast()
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
      await api.post(`/api/stock/${ENDPOINT[mode]}`, {
        productId: Number(f.productId),
        warehouseId: Number(f.warehouseId),
        toWarehouseId: Number(f.toWarehouseId),
        quantity: Number(f.quantity),
        reason: f.reason,
      })
      toast.success(t(`stock.modes.${mode}.done`))
      onDone()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title={t(`stock.modes.${mode}.title`)} onClose={onClose} footer={<>
      <Button variant="secondary" type="button" onClick={onClose}>{t('common.cancel')}</Button>
      <Button type="submit" form="stock-form" disabled={busy}>{t('common.confirm')}</Button>
    </>}>
      <form id="stock-form" onSubmit={submit}>
        <Field label={t('stock.form.product')}>
          <select value={f.productId} onChange={set('productId')} autoFocus>
            {products.map((p) => <option key={p.id} value={p.id}>{p.code} - {p.name}</option>)}
          </select>
        </Field>
        <div className="form-row">
          <Field label={mode === 'transfer' ? t('stock.form.fromWarehouse') : t('stock.form.warehouse')}>
            <select value={f.warehouseId} onChange={set('warehouseId')}>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </Field>
          {mode === 'transfer' && (
            <Field label={t('stock.form.toWarehouse')}>
              <select value={f.toWarehouseId} onChange={set('toWarehouseId')}>
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </Field>
          )}
        </div>
        <p className="muted" style={{ marginTop: -4 }}>{t('stock.form.available')} <b className="num">{available === null ? '...' : fmt.number(available)}</b></p>
        <Field label={t(`stock.modes.${mode}.quantity`)}>
          <input type="number" min={mode === 'adjust' ? 0 : 1} value={f.quantity} onChange={set('quantity')} required />
        </Field>
        <Field label={t('stock.form.reason')} hint={mode === 'adjust' ? t('stock.form.reasonRequired') : t('stock.form.reasonOptional')}>
          <input value={f.reason} onChange={set('reason')} required={mode === 'adjust'} />
        </Field>
      </form>
    </Modal>
  )
}

export default function Stock() {
  const { t } = useTranslation()
  const fmt = useFormat()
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
    { key: 'code', header: t('stock.levelColumns.code'), sortKey: 'product.code', render: (l) => <span className="mono">{l.product.code}</span> },
    { key: 'product', header: t('stock.levelColumns.product'), sortKey: 'product.name', render: (l) => l.product.name },
    { key: 'warehouse', header: t('stock.levelColumns.warehouse'), sortKey: 'warehouse.name', render: (l) => l.warehouse.name },
    { key: 'quantity', header: t('stock.levelColumns.quantity'), align: 'right', sortKey: 'quantity', render: (l) => <b className="num">{fmt.number(l.quantity)}</b> },
    { key: 'unit', header: t('stock.levelColumns.unit'), render: (l) => <span className="muted">{l.product.unit}</span> },
  ]
  const moveColumns = [
    { key: 'createdAt', header: t('stock.moveColumns.date'), sortKey: 'createdAt', render: (m) => <span className="num">{fmt.dateTime(m.createdAt)}</span> },
    { key: 'type', header: t('stock.moveColumns.type'), sortKey: 'type', render: (m) => <Badge tone={MOVE_TONE[m.type]}>{t(`movementType.${m.type}`, { defaultValue: m.type })}</Badge> },
    { key: 'product', header: t('stock.moveColumns.product'), sortKey: 'product.name', render: (m) => m.product.name },
    { key: 'warehouse', header: t('stock.moveColumns.warehouse'), sortKey: 'warehouse.name', render: (m) => m.warehouse.name },
    { key: 'quantity', header: t('stock.moveColumns.change'), align: 'right', sortKey: 'quantity', render: (m) => <b className="num" style={{ color: m.quantity < 0 ? 'var(--red)' : 'var(--green)' }}>{fmt.signedNumber(m.quantity)}</b> },
    // The reason is text written by the backend or the user: it is shown as stored
    { key: 'reason', header: t('stock.moveColumns.reason'), sortKey: 'reason' },
    { key: 'performedBy', header: t('stock.moveColumns.by'), sortKey: 'performedBy' },
  ]

  const warehouseSelect = (table) => (
    <select value={table.filters.warehouseId} onChange={(e) => table.setFilter('warehouseId', e.target.value, true)} aria-label={t('stock.warehouse')}>
      <option value="">{t('stock.allWarehouses')}</option>
      {data.warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
    </select>
  )

  return (
    <>
      <PageHeader title={t('stock.title')} subtitle={t('stock.subtitle')}>
        {can('stockOps') && (
          <>
            <Button icon={PackagePlus} onClick={() => setMode('receive')}>{t('stock.receive')}</Button>
            <Button icon={PackageMinus} variant="secondary" onClick={() => setMode('issue')}>{t('stock.issue')}</Button>
            <Button icon={ClipboardCheck} variant="secondary" onClick={() => setMode('adjust')}>{t('stock.count')}</Button>
            <Button icon={ArrowLeftRight} variant="secondary" onClick={() => setMode('transfer')}>{t('stock.transfer')}</Button>
          </>
        )}
      </PageHeader>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'levels'} className={tab === 'levels' ? 'on' : ''} onClick={() => setTab('levels')}>{t('stock.tabLevels')}</button>
        <button role="tab" aria-selected={tab === 'moves'} className={tab === 'moves' ? 'on' : ''} onClick={() => setTab('moves')}>{t('stock.tabMoves')}</button>
      </div>

      {tab === 'levels' && (
        <>
          <div className="toolbar">
            <SearchInput value={levels.filters.keyword} onChange={(v) => levels.setFilter('keyword', v)} placeholder={t('stock.search')} />
            {warehouseSelect(levels)}
            {levels.hasFilters && <Button variant="secondary" size="sm" onClick={levels.clearFilters}>{t('common.clearFilters')}</Button>}
          </div>
          {levels.error && <ErrorState message={levels.error} onRetry={levels.reload} />}
          {levels.loading ? (
            <Spinner />
          ) : (
            <DataTable columns={levelColumns} rows={levels.rows} empty={t('stock.levelsEmpty')} server={levels.server} />
          )}
        </>
      )}

      {tab === 'moves' && (
        <>
          <div className="toolbar">
            <SearchInput value={moves.filters.keyword} onChange={(v) => moves.setFilter('keyword', v)} placeholder={t('stock.searchMoves')} />
            <select value={moves.filters.type} onChange={(e) => moves.setFilter('type', e.target.value, true)} aria-label={t('stock.movementType')}>
              <option value="">{t('stock.allTypes')}</option>
              {MOVE_TYPES.map((type) => <option key={type} value={type}>{t(`movementType.${type}`)}</option>)}
            </select>
            {warehouseSelect(moves)}
            <DateField label={t('common.from')} value={moves.filters.createdFrom} max={moves.filters.createdTo} onChange={(v) => moves.setFilter('createdFrom', v, true)} />
            <DateField label={t('common.to')} value={moves.filters.createdTo} min={moves.filters.createdFrom} onChange={(v) => moves.setFilter('createdTo', v, true)} />
            {moves.hasFilters && <Button variant="secondary" size="sm" onClick={moves.clearFilters}>{t('common.clearFilters')}</Button>}
          </div>
          {moves.error && <ErrorState message={moves.error} onRetry={moves.reload} />}
          {moves.loading ? (
            <Spinner />
          ) : (
            <DataTable columns={moveColumns} rows={moves.rows} empty={t('stock.movesEmpty')} server={moves.server} />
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

import { useState } from 'react'
import { Pencil, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { useApi } from '../useApi.js'
import { useServerTable } from '../useServerTable.js'
import { errorMessage } from '../i18n/errors.js'
import { useFormat } from '../i18n/useFormat.js'
import { Badge, Button, DataTable, ErrorState, Field, Modal, PageHeader, SearchInput, Spinner, useToast } from '../components/ui.jsx'
import { totalsByProduct } from '../utils.js'

function AddProductModal({ onClose, onDone }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [f, setF] = useState({ code: '', name: '', category: '', unit: '', minStock: 0 })
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    try {
      await api.post('/api/products', { ...f, minStock: Number(f.minStock) })
      toast.success(t('products.form.added'))
      onDone()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal title={t('products.form.title')} onClose={onClose} footer={<>
      <Button variant="secondary" type="button" onClick={onClose}>{t('common.cancel')}</Button>
      <Button type="submit" form="product-form" disabled={busy}>{t('products.form.submit')}</Button>
    </>}>
      <form id="product-form" onSubmit={submit}>
        <div className="form-row">
          <Field label={t('products.form.code')}><input value={f.code} onChange={set('code')} required autoFocus placeholder="P-007" dir="ltr" /></Field>
          <Field label={t('products.form.name')}><input value={f.name} onChange={set('name')} required /></Field>
        </div>
        <div className="form-row">
          <Field label={t('products.form.category')}><input value={f.category} onChange={set('category')} /></Field>
          <Field label={t('products.form.unit')}><input value={f.unit} onChange={set('unit')} placeholder={t('products.form.unitPlaceholder')} /></Field>
        </div>
        <Field label={t('products.form.minStock')} hint={t('products.form.minStockHint')}>
          <input type="number" min="0" value={f.minStock} onChange={set('minStock')} required />
        </Field>
      </form>
    </Modal>
  )
}

function MinStockModal({ product, onClose, onDone }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [value, setValue] = useState(product.minStock)
  async function submit(e) {
    e.preventDefault()
    try {
      await api.put(`/api/products/${product.id}/min-stock`, { minStock: Number(value) })
      toast.success(t('products.minForm.updated'))
      onDone()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }
  return (
    <Modal title={t('products.minForm.title', { name: product.name })} onClose={onClose} footer={<>
      <Button variant="secondary" type="button" onClick={onClose}>{t('common.cancel')}</Button>
      <Button type="submit" form="min-form">{t('common.save')}</Button>
    </>}>
      <form id="min-form" onSubmit={submit}>
        <Field label={t('products.minForm.label')}>
          <input type="number" min="0" value={value} onChange={(e) => setValue(e.target.value)} required autoFocus />
        </Field>
      </form>
    </Modal>
  )
}

export default function Products() {
  const { t } = useTranslation()
  const fmt = useFormat()
  const { can } = useAuth()

  // Two small lookups: the categories for the filter, and the stock totals for the "In stock" column
  const lookups = useApi(async () => {
    const [categories, levels] = await Promise.all([api.get('/api/products/categories'), api.getAll('/api/stock')])
    return { categories, totals: totalsByProduct(levels) }
  }, [])

  // The products are searched, sorted and paged by the backend (POST /api/products/search)
  const table = useServerTable({
    url: '/api/products/search',
    size: 10,
    initialFilters: { keyword: '', category: '', lowStockOnly: '' },
    initialSort: { key: 'code', dir: 'asc' },
  })
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState(null)

  if (lookups.error && !lookups.data) return <ErrorState message={lookups.error} onRetry={lookups.reload} />
  if (table.error && !table.data) return <ErrorState message={table.error} onRetry={table.reload} />
  if (lookups.loading || table.loading) return <Spinner />

  const refresh = () => {
    table.reload()
    lookups.reload() // a new category or changed stock
  }
  const { categories, totals } = lookups.data
  const rows = table.rows.map((p) => ({ ...p, stock: totals[p.id] || 0 }))
  const total = table.data.totalElements
  const formatted = fmt.number(total)

  const columns = [
    { key: 'code', header: t('products.columns.code'), sortKey: 'code', render: (p) => <span className="mono">{p.code}</span> },
    { key: 'name', header: t('products.columns.name'), sortKey: 'name' },
    { key: 'category', header: t('products.columns.category'), sortKey: 'category' },
    { key: 'unit', header: t('products.columns.unit'), sortKey: 'unit' },
    // "In stock" is the sum over all warehouses, which the backend cannot sort by
    { key: 'stock', header: t('products.columns.inStock'), align: 'right', render: (p) => <span className="num">{fmt.number(p.stock)}</span> },
    { key: 'minStock', header: t('products.columns.minimum'), align: 'right', sortKey: 'minStock', render: (p) => <span className="num">{fmt.number(p.minStock)}</span> },
    { key: 'status', header: t('products.columns.status'), render: (p) => (p.stock < p.minStock ? <Badge tone="amber">{t('products.statusLow')}</Badge> : <Badge tone="green">{t('products.statusOk')}</Badge>) },
    {
      key: 'act',
      header: '',
      align: 'right',
      render: (p) => can('productWrite') && <Button size="sm" variant="secondary" icon={Pencil} onClick={() => setEditing(p)}>{t('products.minimumButton')}</Button>,
    },
  ]

  return (
    <>
      <PageHeader title={t('products.title')} subtitle={table.hasFilters ? t('common.found', { formatted }) : t('products.inCatalog', { count: total, formatted })}>
        {can('productWrite') && <Button icon={Plus} onClick={() => setAdding(true)}>{t('products.add')}</Button>}
      </PageHeader>
      <div className="toolbar">
        <SearchInput value={table.filters.keyword} onChange={(v) => table.setFilter('keyword', v)} placeholder={t('products.search')} />
        <select value={table.filters.category} onChange={(e) => table.setFilter('category', e.target.value, true)} aria-label={t('products.category')}>
          <option value="">{t('products.allCategories')}</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <label className="check">
          <input
            type="checkbox"
            checked={table.filters.lowStockOnly === 'true'}
            onChange={(e) => table.setFilter('lowStockOnly', e.target.checked ? 'true' : '', true)}
          />{' '}
          {t('products.lowOnly')}
        </label>
        {table.hasFilters && <Button variant="secondary" size="sm" onClick={table.clearFilters}>{t('common.clearFilters')}</Button>}
      </div>
      {table.error && <ErrorState message={table.error} onRetry={table.reload} />}
      <DataTable columns={columns} rows={rows} empty={t('products.empty')} server={table.server} />
      {adding && <AddProductModal onClose={() => setAdding(false)} onDone={() => { setAdding(false); refresh() }} />}
      {editing && <MinStockModal product={editing} onClose={() => setEditing(null)} onDone={() => { setEditing(null); refresh() }} />}
    </>
  )
}

import { useState } from 'react'
import { Pencil, Plus } from 'lucide-react'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { useApi } from '../useApi.js'
import { useServerTable } from '../useServerTable.js'
import { Badge, Button, DataTable, ErrorState, Field, Modal, PageHeader, SearchInput, Spinner, useToast } from '../components/ui.jsx'
import { totalsByProduct } from '../utils.js'

function AddProductModal({ onClose, onDone }) {
  const toast = useToast()
  const [f, setF] = useState({ code: '', name: '', category: '', unit: '', minStock: 0 })
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    try {
      await api.post('/api/products', { ...f, minStock: Number(f.minStock) })
      toast.success('Product added')
      onDone()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal title="Add product" onClose={onClose} footer={<>
      <Button variant="secondary" type="button" onClick={onClose}>Cancel</Button>
      <Button type="submit" form="product-form" disabled={busy}>Add product</Button>
    </>}>
      <form id="product-form" onSubmit={submit}>
        <div className="form-row">
          <Field label="Code"><input value={f.code} onChange={set('code')} required autoFocus placeholder="P-007" /></Field>
          <Field label="Name"><input value={f.name} onChange={set('name')} required /></Field>
        </div>
        <div className="form-row">
          <Field label="Category"><input value={f.category} onChange={set('category')} /></Field>
          <Field label="Unit"><input value={f.unit} onChange={set('unit')} placeholder="bag, box, pack" /></Field>
        </div>
        <Field label="Minimum stock" hint="A low-stock alert appears when the total in all warehouses falls below this number.">
          <input type="number" min="0" value={f.minStock} onChange={set('minStock')} required />
        </Field>
      </form>
    </Modal>
  )
}

function MinStockModal({ product, onClose, onDone }) {
  const toast = useToast()
  const [value, setValue] = useState(product.minStock)
  async function submit(e) {
    e.preventDefault()
    try {
      await api.put(`/api/products/${product.id}/min-stock`, { minStock: Number(value) })
      toast.success('Minimum stock updated')
      onDone()
    } catch (err) {
      toast.error(err.message)
    }
  }
  return (
    <Modal title={`Minimum stock: ${product.name}`} onClose={onClose} footer={<>
      <Button variant="secondary" type="button" onClick={onClose}>Cancel</Button>
      <Button type="submit" form="min-form">Save</Button>
    </>}>
      <form id="min-form" onSubmit={submit}>
        <Field label="Minimum stock level">
          <input type="number" min="0" value={value} onChange={(e) => setValue(e.target.value)} required autoFocus />
        </Field>
      </form>
    </Modal>
  )
}

export default function Products() {
  const { can } = useAuth()

  // Two small lookups: the categories for the filter, and the stock totals for the "In stock" column
  const lookups = useApi(async () => {
    const [categories, levels] = await Promise.all([api.get('/api/products/categories'), api.getAll('/api/stock')])
    return { categories, totals: totalsByProduct(levels) }
  }, [])

  // The products are searched, sorted and paged by the backend (POST /api/products/search)
  const t = useServerTable({
    url: '/api/products/search',
    size: 10,
    initialFilters: { keyword: '', category: '', lowStockOnly: '' },
    initialSort: { key: 'code', dir: 'asc' },
  })
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState(null)

  if (lookups.error && !lookups.data) return <ErrorState message={lookups.error} onRetry={lookups.reload} />
  if (t.error && !t.data) return <ErrorState message={t.error} onRetry={t.reload} />
  if (lookups.loading || t.loading) return <Spinner />

  const refresh = () => {
    t.reload()
    lookups.reload() // a new category or changed stock
  }
  const { categories, totals } = lookups.data
  const rows = t.rows.map((p) => ({ ...p, stock: totals[p.id] || 0 }))

  const columns = [
    { key: 'code', header: 'Code', sortKey: 'code', render: (p) => <span className="mono">{p.code}</span> },
    { key: 'name', header: 'Name', sortKey: 'name' },
    { key: 'category', header: 'Category', sortKey: 'category' },
    { key: 'unit', header: 'Unit', sortKey: 'unit' },
    // "In stock" is the sum over all warehouses, which the backend cannot sort by
    { key: 'stock', header: 'In stock', align: 'right', render: (p) => <span className="num">{p.stock}</span> },
    { key: 'minStock', header: 'Minimum', align: 'right', sortKey: 'minStock', render: (p) => <span className="num">{p.minStock}</span> },
    { key: 'status', header: 'Status', render: (p) => (p.stock < p.minStock ? <Badge tone="amber">Low stock</Badge> : <Badge tone="green">OK</Badge>) },
    {
      key: 'act',
      header: '',
      align: 'right',
      render: (p) => can('productWrite') && <Button size="sm" variant="secondary" icon={Pencil} onClick={() => setEditing(p)}>Minimum</Button>,
    },
  ]

  return (
    <>
      <PageHeader title="Products" subtitle={`${t.data.totalElements} ${t.hasFilters ? 'found' : 'products in the catalog'}`}>
        {can('productWrite') && <Button icon={Plus} onClick={() => setAdding(true)}>Add product</Button>}
      </PageHeader>
      <div className="toolbar">
        <SearchInput value={t.filters.keyword} onChange={(v) => t.setFilter('keyword', v)} placeholder="Search by name or code" />
        <select value={t.filters.category} onChange={(e) => t.setFilter('category', e.target.value, true)} aria-label="Category">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <label className="check">
          <input
            type="checkbox"
            checked={t.filters.lowStockOnly === 'true'}
            onChange={(e) => t.setFilter('lowStockOnly', e.target.checked ? 'true' : '', true)}
          />{' '}
          Low stock only
        </label>
        {t.hasFilters && <Button variant="secondary" size="sm" onClick={t.clearFilters}>Clear filters</Button>}
      </div>
      {t.error && <ErrorState message={t.error} onRetry={t.reload} />}
      <DataTable columns={columns} rows={rows} empty="No products match your search." server={t.server} />
      {adding && <AddProductModal onClose={() => setAdding(false)} onDone={() => { setAdding(false); refresh() }} />}
      {editing && <MinStockModal product={editing} onClose={() => setEditing(null)} onDone={() => { setEditing(null); refresh() }} />}
    </>
  )
}

import { useMemo, useState } from 'react'
import { Pencil, Plus } from 'lucide-react'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { useApi } from '../useApi.js'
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
  const { data, loading, error, reload } = useApi(async () => {
    const [products, levels] = await Promise.all([api.getAll('/api/products'), api.getAll('/api/stock')])
    return { products, totals: totalsByProduct(levels) }
  }, [])
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [lowOnly, setLowOnly] = useState(false)
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState(null)

  const categories = useMemo(() => [...new Set((data?.products || []).map((p) => p.category).filter(Boolean))].sort(), [data])
  const rows = useMemo(() => {
    if (!data) return []
    const term = q.trim().toLowerCase()
    return data.products
      .map((p) => ({ ...p, stock: data.totals[p.id] || 0 }))
      .filter((p) => !term || p.name.toLowerCase().includes(term) || p.code.toLowerCase().includes(term))
      .filter((p) => !category || p.category === category)
      .filter((p) => !lowOnly || p.stock < p.minStock)
  }, [data, q, category, lowOnly])

  if (loading) return <Spinner />
  if (error && !data) return <ErrorState message={error} onRetry={reload} />

  const columns = [
    { key: 'code', header: 'Code', sortable: true, render: (p) => <span className="mono">{p.code}</span> },
    { key: 'name', header: 'Name', sortable: true },
    { key: 'category', header: 'Category', sortable: true },
    { key: 'unit', header: 'Unit' },
    { key: 'stock', header: 'In stock', align: 'right', sortable: true, render: (p) => <span className="num">{p.stock}</span> },
    { key: 'minStock', header: 'Minimum', align: 'right', sortable: true, render: (p) => <span className="num">{p.minStock}</span> },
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
      <PageHeader title="Products" subtitle={`${data.products.length} products in the catalog`}>
        {can('productWrite') && <Button icon={Plus} onClick={() => setAdding(true)}>Add product</Button>}
      </PageHeader>
      <div className="toolbar">
        <SearchInput value={q} onChange={setQ} placeholder="Search by name or code" />
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <label className="check"><input type="checkbox" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} /> Low stock only</label>
      </div>
      <DataTable columns={columns} rows={rows} pageSize={10} empty="No products match your search." initialSort={{ key: 'code', dir: 'asc' }} />
      {adding && <AddProductModal onClose={() => setAdding(false)} onDone={() => { setAdding(false); reload() }} />}
      {editing && <MinStockModal product={editing} onClose={() => setEditing(null)} onDone={() => { setEditing(null); reload() }} />}
    </>
  )
}

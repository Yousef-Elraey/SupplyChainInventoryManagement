import { useState } from 'react'
import { Plus } from 'lucide-react'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { useApi } from '../useApi.js'
import { useServerTable } from '../useServerTable.js'
import { Button, DataTable, ErrorState, Field, Modal, PageHeader, SearchInput, Spinner, useToast } from '../components/ui.jsx'

function AddWarehouseModal({ onClose, onDone }) {
  const toast = useToast()
  const [f, setF] = useState({ name: '', location: '' })
  async function submit(e) {
    e.preventDefault()
    try {
      await api.post('/api/warehouses', f)
      toast.success('Warehouse added')
      onDone()
    } catch (err) {
      toast.error(err.message)
    }
  }
  return (
    <Modal title="Add warehouse" onClose={onClose} footer={<>
      <Button variant="secondary" type="button" onClick={onClose}>Cancel</Button>
      <Button type="submit" form="warehouse-form">Add warehouse</Button>
    </>}>
      <form id="warehouse-form" onSubmit={submit}>
        <Field label="Name"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required autoFocus /></Field>
        <Field label="Location"><input value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} /></Field>
      </form>
    </Modal>
  )
}

export default function Warehouses() {
  const { can } = useAuth()

  // Products stored and total units per warehouse, worked out from the stock levels: { warehouseId: { products, units } }
  const stats = useApi(async () => {
    const levels = await api.getAll('/api/stock')
    const result = {}
    levels.forEach((l) => {
      const s = result[l.warehouse.id] || { products: 0, units: 0 }
      s.products += 1
      s.units += l.quantity
      result[l.warehouse.id] = s
    })
    return result
  }, [])

  // The warehouses are searched, sorted and paged by the backend (POST /api/warehouses/search)
  const t = useServerTable({
    url: '/api/warehouses/search',
    size: 10,
    initialFilters: { keyword: '', location: '' },
    initialSort: { key: 'name', dir: 'asc' },
  })
  const [adding, setAdding] = useState(false)

  if (stats.error && !stats.data) return <ErrorState message={stats.error} onRetry={stats.reload} />
  if (t.error && !t.data) return <ErrorState message={t.error} onRetry={t.reload} />
  if (stats.loading || t.loading) return <Spinner />

  const refresh = () => {
    t.reload()
    stats.reload()
  }
  const rows = t.rows.map((w) => ({ ...w, products: stats.data[w.id]?.products ?? 0, units: stats.data[w.id]?.units ?? 0 }))
  const columns = [
    { key: 'name', header: 'Warehouse', sortKey: 'name', render: (w) => <b>{w.name}</b> },
    { key: 'location', header: 'Location', sortKey: 'location' },
    { key: 'products', header: 'Products stored', align: 'right', render: (w) => <span className="num">{w.products}</span> },
    { key: 'units', header: 'Total units', align: 'right', render: (w) => <b className="num">{w.units}</b> },
  ]
  return (
    <>
      <PageHeader title="Warehouses" subtitle={`${t.data.totalElements} ${t.hasFilters ? 'found' : 'warehouses'}`}>
        {can('warehouseWrite') && <Button icon={Plus} onClick={() => setAdding(true)}>Add warehouse</Button>}
      </PageHeader>
      <div className="toolbar">
        <SearchInput value={t.filters.keyword} onChange={(v) => t.setFilter('keyword', v)} placeholder="Search by name or location" />
        <input
          type="search"
          value={t.filters.location}
          onChange={(e) => t.setFilter('location', e.target.value)}
          placeholder="Filter by location"
          aria-label="Filter by location"
          style={{ width: 'auto' }}
        />
        {t.hasFilters && <Button variant="secondary" size="sm" onClick={t.clearFilters}>Clear filters</Button>}
      </div>
      {t.error && <ErrorState message={t.error} onRetry={t.reload} />}
      <DataTable columns={columns} rows={rows} empty="No warehouses found." server={t.server} />
      {adding && <AddWarehouseModal onClose={() => setAdding(false)} onDone={() => { setAdding(false); refresh() }} />}
    </>
  )
}

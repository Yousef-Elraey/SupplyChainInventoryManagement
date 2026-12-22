import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { useApi } from '../useApi.js'
import { useServerTable } from '../useServerTable.js'
import { errorMessage } from '../i18n/errors.js'
import { useFormat } from '../i18n/useFormat.js'
import { Button, DataTable, ErrorState, Field, Modal, PageHeader, SearchInput, Spinner, useToast } from '../components/ui.jsx'

function AddWarehouseModal({ onClose, onDone }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [f, setF] = useState({ name: '', location: '' })
  async function submit(e) {
    e.preventDefault()
    try {
      await api.post('/api/warehouses', f)
      toast.success(t('warehouses.form.added'))
      onDone()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }
  return (
    <Modal title={t('warehouses.form.title')} onClose={onClose} footer={<>
      <Button variant="secondary" type="button" onClick={onClose}>{t('common.cancel')}</Button>
      <Button type="submit" form="warehouse-form">{t('warehouses.form.submit')}</Button>
    </>}>
      <form id="warehouse-form" onSubmit={submit}>
        <Field label={t('warehouses.form.name')}><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required autoFocus /></Field>
        <Field label={t('warehouses.form.location')}><input value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} /></Field>
      </form>
    </Modal>
  )
}

export default function Warehouses() {
  const { t } = useTranslation()
  const fmt = useFormat()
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
  const table = useServerTable({
    url: '/api/warehouses/search',
    size: 10,
    initialFilters: { keyword: '', location: '' },
    initialSort: { key: 'name', dir: 'asc' },
  })
  const [adding, setAdding] = useState(false)

  if (stats.error && !stats.data) return <ErrorState message={stats.error} onRetry={stats.reload} />
  if (table.error && !table.data) return <ErrorState message={table.error} onRetry={table.reload} />
  if (stats.loading || table.loading) return <Spinner />

  const refresh = () => {
    table.reload()
    stats.reload()
  }
  const total = table.data.totalElements
  const formatted = fmt.number(total)
  const rows = table.rows.map((w) => ({ ...w, products: stats.data[w.id]?.products ?? 0, units: stats.data[w.id]?.units ?? 0 }))
  const columns = [
    { key: 'name', header: t('warehouses.columns.warehouse'), sortKey: 'name', render: (w) => <b>{w.name}</b> },
    { key: 'location', header: t('warehouses.columns.location'), sortKey: 'location' },
    { key: 'products', header: t('warehouses.columns.products'), align: 'right', render: (w) => <span className="num">{fmt.number(w.products)}</span> },
    { key: 'units', header: t('warehouses.columns.units'), align: 'right', render: (w) => <b className="num">{fmt.number(w.units)}</b> },
  ]
  return (
    <>
      <PageHeader title={t('warehouses.title')} subtitle={table.hasFilters ? t('common.found', { formatted }) : t('warehouses.count', { count: total, formatted })}>
        {can('warehouseWrite') && <Button icon={Plus} onClick={() => setAdding(true)}>{t('warehouses.add')}</Button>}
      </PageHeader>
      <div className="toolbar">
        <SearchInput value={table.filters.keyword} onChange={(v) => table.setFilter('keyword', v)} placeholder={t('warehouses.search')} />
        <input
          type="search"
          value={table.filters.location}
          onChange={(e) => table.setFilter('location', e.target.value)}
          placeholder={t('warehouses.locationFilter')}
          aria-label={t('warehouses.locationFilter')}
          style={{ width: 'auto' }}
        />
        {table.hasFilters && <Button variant="secondary" size="sm" onClick={table.clearFilters}>{t('common.clearFilters')}</Button>}
      </div>
      {table.error && <ErrorState message={table.error} onRetry={table.reload} />}
      <DataTable columns={columns} rows={rows} empty={t('warehouses.empty')} server={table.server} />
      {adding && <AddWarehouseModal onClose={() => setAdding(false)} onDone={() => { setAdding(false); refresh() }} />}
    </>
  )
}

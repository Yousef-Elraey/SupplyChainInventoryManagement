import { useState } from 'react'
import { Plus } from 'lucide-react'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { useApi } from '../useApi.js'
import { Button, DataTable, ErrorState, Field, Modal, PageHeader, Spinner, useToast } from '../components/ui.jsx'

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
  const { data, loading, error, reload } = useApi(async () => {
    const [warehouses, levels] = await Promise.all([api.getAll('/api/warehouses'), api.getAll('/api/stock')])
    return warehouses.map((w) => {
      const own = levels.filter((l) => l.warehouse.id === w.id)
      return { ...w, products: own.length, units: own.reduce((a, l) => a + l.quantity, 0) }
    })
  }, [])
  const [adding, setAdding] = useState(false)

  if (loading) return <Spinner />
  if (error && !data) return <ErrorState message={error} onRetry={reload} />
  const columns = [
    { key: 'name', header: 'Warehouse', sortable: true, render: (w) => <b>{w.name}</b> },
    { key: 'location', header: 'Location' },
    { key: 'products', header: 'Products stored', align: 'right', render: (w) => <span className="num">{w.products}</span> },
    { key: 'units', header: 'Total units', align: 'right', sortable: true, render: (w) => <b className="num">{w.units}</b> },
  ]
  return (
    <>
      <PageHeader title="Warehouses" subtitle={`${data.length} warehouses`}>
        {can('warehouseWrite') && <Button icon={Plus} onClick={() => setAdding(true)}>Add warehouse</Button>}
      </PageHeader>
      <DataTable columns={columns} rows={data} empty="No warehouses yet." />
      {adding && <AddWarehouseModal onClose={() => setAdding(false)} onDone={() => { setAdding(false); reload() }} />}
    </>
  )
}

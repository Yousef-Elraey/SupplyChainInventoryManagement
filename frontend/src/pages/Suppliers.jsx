import { useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { useApi } from '../useApi.js'
import { Button, DataTable, ErrorState, Field, Modal, PageHeader, SearchInput, Spinner, useToast } from '../components/ui.jsx'

function AddSupplierModal({ onClose, onDone }) {
  const toast = useToast()
  const [f, setF] = useState({ name: '', contactPerson: '', phone: '', email: '' })
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))
  async function submit(e) {
    e.preventDefault()
    try {
      await api.post('/api/suppliers', f)
      toast.success('Supplier added')
      onDone()
    } catch (err) {
      toast.error(err.message)
    }
  }
  return (
    <Modal title="Add supplier" onClose={onClose} footer={<>
      <Button variant="secondary" type="button" onClick={onClose}>Cancel</Button>
      <Button type="submit" form="supplier-form">Add supplier</Button>
    </>}>
      <form id="supplier-form" onSubmit={submit}>
        <Field label="Company name"><input value={f.name} onChange={set('name')} required autoFocus /></Field>
        <Field label="Contact person"><input value={f.contactPerson} onChange={set('contactPerson')} /></Field>
        <div className="form-row">
          <Field label="Phone"><input value={f.phone} onChange={set('phone')} /></Field>
          <Field label="Email"><input type="email" value={f.email} onChange={set('email')} /></Field>
        </div>
      </form>
    </Modal>
  )
}

export default function Suppliers() {
  const { can } = useAuth()
  const { data, loading, error, reload } = useApi(() => api.getAll('/api/suppliers'), [])
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState(false)
  const rows = useMemo(() => (data || []).filter((s) => !q.trim() || s.name.toLowerCase().includes(q.trim().toLowerCase())), [data, q])

  if (loading) return <Spinner />
  if (error && !data) return <ErrorState message={error} onRetry={reload} />
  const columns = [
    { key: 'name', header: 'Supplier', sortable: true, render: (s) => <b>{s.name}</b> },
    { key: 'contactPerson', header: 'Contact person' },
    { key: 'phone', header: 'Phone' },
    { key: 'email', header: 'Email' },
  ]
  return (
    <>
      <PageHeader title="Suppliers" subtitle={`${data.length} suppliers`}>
        {can('supplierWrite') && <Button icon={Plus} onClick={() => setAdding(true)}>Add supplier</Button>}
      </PageHeader>
      <div className="toolbar"><SearchInput value={q} onChange={setQ} placeholder="Search suppliers" /></div>
      <DataTable columns={columns} rows={rows} empty="No suppliers found." initialSort={{ key: 'name', dir: 'asc' }} />
      {adding && <AddSupplierModal onClose={() => setAdding(false)} onDone={() => { setAdding(false); reload() }} />}
    </>
  )
}

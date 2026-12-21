import { useState } from 'react'
import { Plus } from 'lucide-react'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { useServerTable } from '../useServerTable.js'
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
  // The backend searches, sorts and pages the suppliers (POST /api/suppliers/search)
  const t = useServerTable({
    url: '/api/suppliers/search',
    size: 10,
    initialFilters: { keyword: '' },
    initialSort: { key: 'name', dir: 'asc' },
  })
  const [adding, setAdding] = useState(false)

  if (t.loading) return <Spinner />
  if (t.error && !t.data) return <ErrorState message={t.error} onRetry={t.reload} />
  const columns = [
    { key: 'name', header: 'Supplier', sortKey: 'name', render: (s) => <b>{s.name}</b> },
    { key: 'contactPerson', header: 'Contact person', sortKey: 'contactPerson' },
    { key: 'phone', header: 'Phone', sortKey: 'phone' },
    { key: 'email', header: 'Email', sortKey: 'email' },
  ]
  return (
    <>
      <PageHeader title="Suppliers" subtitle={`${t.data.totalElements} ${t.hasFilters ? 'found' : 'suppliers'}`}>
        {can('supplierWrite') && <Button icon={Plus} onClick={() => setAdding(true)}>Add supplier</Button>}
      </PageHeader>
      <div className="toolbar">
        <SearchInput value={t.filters.keyword} onChange={(v) => t.setFilter('keyword', v)} placeholder="Search by name, contact, phone or email" />
      </div>
      {t.error && <ErrorState message={t.error} onRetry={t.reload} />}
      <DataTable columns={columns} rows={t.rows} empty="No suppliers found." server={t.server} />
      {adding && <AddSupplierModal onClose={() => setAdding(false)} onDone={() => { setAdding(false); t.reload() }} />}
    </>
  )
}

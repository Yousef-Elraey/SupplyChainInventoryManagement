import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { useServerTable } from '../useServerTable.js'
import { errorMessage } from '../i18n/errors.js'
import { useFormat } from '../i18n/useFormat.js'
import { Button, DataTable, ErrorState, Field, Modal, PageHeader, SearchInput, Spinner, useToast } from '../components/ui.jsx'

function AddSupplierModal({ onClose, onDone }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [f, setF] = useState({ name: '', contactPerson: '', phone: '', email: '' })
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))
  async function submit(e) {
    e.preventDefault()
    try {
      await api.post('/api/suppliers', f)
      toast.success(t('suppliers.form.added'))
      onDone()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }
  return (
    <Modal title={t('suppliers.form.title')} onClose={onClose} footer={<>
      <Button variant="secondary" type="button" onClick={onClose}>{t('common.cancel')}</Button>
      <Button type="submit" form="supplier-form">{t('suppliers.form.submit')}</Button>
    </>}>
      <form id="supplier-form" onSubmit={submit}>
        <Field label={t('suppliers.form.companyName')}><input value={f.name} onChange={set('name')} required autoFocus /></Field>
        <Field label={t('suppliers.form.contactPerson')}><input value={f.contactPerson} onChange={set('contactPerson')} /></Field>
        <div className="form-row">
          <Field label={t('suppliers.form.phone')}><input value={f.phone} onChange={set('phone')} dir="ltr" /></Field>
          <Field label={t('suppliers.form.email')}><input type="email" value={f.email} onChange={set('email')} dir="ltr" /></Field>
        </div>
      </form>
    </Modal>
  )
}

export default function Suppliers() {
  const { t } = useTranslation()
  const fmt = useFormat()
  const { can } = useAuth()
  // The backend searches, sorts and pages the suppliers (POST /api/suppliers/search)
  const table = useServerTable({
    url: '/api/suppliers/search',
    size: 10,
    initialFilters: { keyword: '' },
    initialSort: { key: 'name', dir: 'asc' },
  })
  const [adding, setAdding] = useState(false)

  if (table.loading) return <Spinner />
  if (table.error && !table.data) return <ErrorState message={table.error} onRetry={table.reload} />

  const total = table.data.totalElements
  const formatted = fmt.number(total)
  const columns = [
    { key: 'name', header: t('suppliers.columns.supplier'), sortKey: 'name', render: (s) => <b>{s.name}</b> },
    { key: 'contactPerson', header: t('suppliers.columns.contactPerson'), sortKey: 'contactPerson' },
    { key: 'phone', header: t('suppliers.columns.phone'), sortKey: 'phone', render: (s) => <span dir="ltr">{s.phone}</span> },
    { key: 'email', header: t('suppliers.columns.email'), sortKey: 'email', render: (s) => <span dir="ltr">{s.email}</span> },
  ]
  return (
    <>
      <PageHeader title={t('suppliers.title')} subtitle={table.hasFilters ? t('common.found', { formatted }) : t('suppliers.count', { count: total, formatted })}>
        {can('supplierWrite') && <Button icon={Plus} onClick={() => setAdding(true)}>{t('suppliers.add')}</Button>}
      </PageHeader>
      <div className="toolbar">
        <SearchInput value={table.filters.keyword} onChange={(v) => table.setFilter('keyword', v)} placeholder={t('suppliers.search')} />
      </div>
      {table.error && <ErrorState message={table.error} onRetry={table.reload} />}
      <DataTable columns={columns} rows={table.rows} empty={t('suppliers.empty')} server={table.server} />
      {adding && <AddSupplierModal onClose={() => setAdding(false)} onDone={() => { setAdding(false); table.reload() }} />}
    </>
  )
}

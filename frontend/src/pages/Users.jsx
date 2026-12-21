import { useState } from 'react'
import { UserPlus } from 'lucide-react'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { useServerTable } from '../useServerTable.js'
import { Badge, Button, DataTable, ErrorState, Field, Modal, PageHeader, SearchInput, Spinner, useToast } from '../components/ui.jsx'

function AddUserModal({ roles, onClose, onDone }) {
  const toast = useToast()
  const [f, setF] = useState({ username: '', fullName: '', password: '', role: Object.keys(roles)[0] || '' })
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))
  async function submit(e) {
    e.preventDefault()
    try {
      await api.post('/api/users', f)
      toast.success('User added')
      onDone()
    } catch (err) {
      toast.error(err.message)
    }
  }
  return (
    <Modal title="Add user" onClose={onClose} footer={<>
      <Button variant="secondary" type="button" onClick={onClose}>Cancel</Button>
      <Button type="submit" form="user-form">Add user</Button>
    </>}>
      <form id="user-form" onSubmit={submit}>
        <div className="form-row">
          <Field label="Username"><input value={f.username} onChange={set('username')} required autoFocus autoComplete="off" /></Field>
          <Field label="Full name"><input value={f.fullName} onChange={set('fullName')} /></Field>
        </div>
        <Field label="Password" hint="At least 4 characters"><input type="password" value={f.password} onChange={set('password')} minLength={4} required autoComplete="new-password" /></Field>
        <Field label="Role">
          <select value={f.role} onChange={set('role')}>
            {Object.entries(roles).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </Field>
      </form>
    </Modal>
  )
}

export default function UsersPage() {
  const { roles, roleLabel } = useAuth()
  // The users are searched, sorted and paged by the backend (POST /api/users/search)
  const t = useServerTable({
    url: '/api/users/search',
    size: 10,
    initialFilters: { keyword: '', role: '' },
    initialSort: { key: 'username', dir: 'asc' },
  })
  const [adding, setAdding] = useState(false)

  if (t.loading) return <Spinner />
  if (t.error && !t.data) return <ErrorState message={t.error} onRetry={t.reload} />
  const columns = [
    { key: 'username', header: 'Username', sortKey: 'username', render: (u) => <span className="mono">{u.username}</span> },
    { key: 'fullName', header: 'Full name', sortKey: 'fullName' },
    { key: 'role', header: 'Role', sortKey: 'role', render: (u) => <Badge tone="blue">{roleLabel(u.role)}</Badge> },
  ]
  return (
    <>
      <PageHeader title="Users" subtitle={`${t.data.totalElements} ${t.hasFilters ? 'found' : 'accounts'}. A role decides what each person can see and do.`}>
        <Button icon={UserPlus} onClick={() => setAdding(true)}>Add user</Button>
      </PageHeader>
      <div className="toolbar">
        <SearchInput value={t.filters.keyword} onChange={(v) => t.setFilter('keyword', v)} placeholder="Search by username or name" />
        <select value={t.filters.role} onChange={(e) => t.setFilter('role', e.target.value, true)} aria-label="Role">
          <option value="">All roles</option>
          {Object.entries(roles).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        {t.hasFilters && <Button variant="secondary" size="sm" onClick={t.clearFilters}>Clear filters</Button>}
      </div>
      {t.error && <ErrorState message={t.error} onRetry={t.reload} />}
      <DataTable columns={columns} rows={t.rows} empty="No users match these filters." server={t.server} />
      {adding && <AddUserModal roles={roles} onClose={() => setAdding(false)} onDone={() => { setAdding(false); t.reload() }} />}
    </>
  )
}

import { useState } from 'react'
import { UserPlus } from 'lucide-react'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { useApi } from '../useApi.js'
import { Badge, Button, DataTable, ErrorState, Field, Modal, PageHeader, Spinner, useToast } from '../components/ui.jsx'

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
  const { data, loading, error, reload } = useApi(() => api.getAll('/api/users'), [])
  const [adding, setAdding] = useState(false)

  if (loading) return <Spinner />
  if (error && !data) return <ErrorState message={error} onRetry={reload} />
  const columns = [
    { key: 'username', header: 'Username', sortable: true, render: (u) => <span className="mono">{u.username}</span> },
    { key: 'fullName', header: 'Full name', sortable: true },
    { key: 'role', header: 'Role', render: (u) => <Badge tone="blue">{roleLabel(u.role)}</Badge> },
  ]
  return (
    <>
      <PageHeader title="Users" subtitle="Accounts and their roles. A role decides what each person can see and do.">
        <Button icon={UserPlus} onClick={() => setAdding(true)}>Add user</Button>
      </PageHeader>
      <DataTable columns={columns} rows={data} empty="No users." initialSort={{ key: 'username', dir: 'asc' }} />
      {adding && <AddUserModal roles={roles} onClose={() => setAdding(false)} onDone={() => { setAdding(false); reload() }} />}
    </>
  )
}

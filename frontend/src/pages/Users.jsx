import { useState } from 'react'
import { Trash2, UserPlus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { useServerTable } from '../useServerTable.js'
import { errorMessage } from '../i18n/errors.js'
import { useFormat } from '../i18n/useFormat.js'
import { Badge, Button, DataTable, ErrorState, Field, Modal, PageHeader, SearchInput, Spinner, useToast } from '../components/ui.jsx'

function AddUserModal({ roles, roleLabel, onClose, onDone }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [f, setF] = useState({ username: '', fullName: '', password: '', role: Object.keys(roles)[0] || '' })
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))
  async function submit(e) {
    e.preventDefault()
    try {
      await api.post('/api/users', f)
      toast.success(t('users.form.added'))
      onDone()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }
  return (
    <Modal title={t('users.form.title')} onClose={onClose} footer={<>
      <Button variant="secondary" type="button" onClick={onClose}>{t('common.cancel')}</Button>
      <Button type="submit" form="user-form">{t('users.form.submit')}</Button>
    </>}>
      <form id="user-form" onSubmit={submit}>
        <div className="form-row">
          <Field label={t('users.form.username')}><input value={f.username} onChange={set('username')} required autoFocus autoComplete="off" dir="ltr" /></Field>
          <Field label={t('users.form.fullName')}><input value={f.fullName} onChange={set('fullName')} /></Field>
        </div>
        <Field label={t('users.form.password')} hint={t('users.form.passwordHint')}><input type="password" value={f.password} onChange={set('password')} minLength={4} required autoComplete="new-password" dir="ltr" /></Field>
        <Field label={t('users.form.role')}>
          <select value={f.role} onChange={set('role')}>
            {Object.keys(roles).map((key) => <option key={key} value={key}>{roleLabel(key)}</option>)}
          </select>
        </Field>
      </form>
    </Modal>
  )
}

/** Asks before deleting: the account cannot be brought back (the backend keeps the history as text). */
function DeleteUserModal({ target, roleLabel, onClose, onDone }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  async function confirm() {
    setBusy(true)
    try {
      await api.delete(`/api/users/${target.id}`) // 204 No Content
      toast.success(t('users.deleteDialog.deleted'))
      onDone()
    } catch (err) {
      toast.error(errorMessage(err))
      setBusy(false)
    }
  }
  return (
    <Modal title={t('users.deleteDialog.title')} onClose={onClose} footer={<>
      <Button variant="secondary" type="button" onClick={onClose}>{t('common.cancel')}</Button>
      <Button variant="danger" icon={Trash2} onClick={confirm} disabled={busy}>{t('users.deleteDialog.confirm')}</Button>
    </>}>
      {/* the username is Latin text: isolated so it keeps its order inside an Arabic sentence */}
      <p style={{ marginTop: 0 }}>{t('users.deleteDialog.message', { username: `\u2066${target.username}\u2069`, role: roleLabel(target.role) })}</p>
      <div className="alert warn">{t('users.deleteDialog.warning')}</div>
    </Modal>
  )
}

export default function UsersPage() {
  const { t } = useTranslation()
  const fmt = useFormat()
  const { user: me, roles, roleLabel } = useAuth()
  // The users are searched, sorted and paged by the backend (POST /api/users/search)
  const table = useServerTable({
    url: '/api/users/search',
    size: 10,
    initialFilters: { keyword: '', role: '' },
    initialSort: { key: 'username', dir: 'asc' },
  })
  const [adding, setAdding] = useState(false)
  const [deleting, setDeleting] = useState(null)

  if (table.loading) return <Spinner />
  if (table.error && !table.data) return <ErrorState message={table.error} onRetry={table.reload} />

  const total = table.data.totalElements
  const formatted = fmt.number(total)
  const columns = [
    { key: 'username', header: t('users.columns.username'), sortKey: 'username', render: (u) => <span className="mono">{u.username}</span> },
    { key: 'fullName', header: t('users.columns.fullName'), sortKey: 'fullName' },
    { key: 'role', header: t('users.columns.role'), sortKey: 'role', render: (u) => <Badge tone="blue">{roleLabel(u.role)}</Badge> },
    {
      key: 'act',
      header: '',
      align: 'right',
      // you cannot delete your own account (the backend refuses it too), so that row shows a marker instead of the button
      render: (u) =>
        u.username === me.username ? (
          <Badge tone="gray">{t('users.you')}</Badge>
        ) : (
          <Button size="sm" variant="danger" icon={Trash2} onClick={() => setDeleting(u)}>{t('users.delete')}</Button>
        ),
    },
  ]
  return (
    <>
      <PageHeader title={t('users.title')} subtitle={table.hasFilters ? t('common.found', { formatted }) : t('users.subtitle', { count: total, formatted })}>
        <Button icon={UserPlus} onClick={() => setAdding(true)}>{t('users.add')}</Button>
      </PageHeader>
      <div className="toolbar">
        <SearchInput value={table.filters.keyword} onChange={(v) => table.setFilter('keyword', v)} placeholder={t('users.search')} />
        <select value={table.filters.role} onChange={(e) => table.setFilter('role', e.target.value, true)} aria-label={t('users.role')}>
          <option value="">{t('users.allRoles')}</option>
          {Object.keys(roles).map((key) => <option key={key} value={key}>{roleLabel(key)}</option>)}
        </select>
        {table.hasFilters && <Button variant="secondary" size="sm" onClick={table.clearFilters}>{t('common.clearFilters')}</Button>}
      </div>
      {table.error && <ErrorState message={table.error} onRetry={table.reload} />}
      <DataTable columns={columns} rows={table.rows} empty={t('users.empty')} server={table.server} />
      {adding && <AddUserModal roles={roles} roleLabel={roleLabel} onClose={() => setAdding(false)} onDone={() => { setAdding(false); table.reload() }} />}
      {deleting && (
        <DeleteUserModal
          target={deleting}
          roleLabel={roleLabel}
          onClose={() => setDeleting(null)}
          onDone={() => {
            setDeleting(null)
            // the only row of a later page was deleted: go back one page, otherwise just reload
            if (table.rows.length === 1 && table.page > 0) table.setPage(table.page - 1)
            else table.reload()
          }}
        />
      )}
    </>
  )
}

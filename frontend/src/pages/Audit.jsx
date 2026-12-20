import { useMemo, useState } from 'react'
import { api } from '../api.js'
import { useApi } from '../useApi.js'
import { DataTable, ErrorState, PageHeader, SearchInput, Spinner } from '../components/ui.jsx'
import { fmtDate } from '../utils.js'

export default function Audit() {
  const { data, loading, error, reload } = useApi(() => api.get('/api/audit'), [])
  const [q, setQ] = useState('')
  const [action, setAction] = useState('')
  const actions = useMemo(() => [...new Set((data || []).map((a) => a.action))].sort(), [data])
  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    return (data || [])
      .filter((a) => !action || a.action === action)
      .filter((a) => !term || `${a.username} ${a.details}`.toLowerCase().includes(term))
  }, [data, q, action])

  if (loading) return <Spinner />
  if (error && !data) return <ErrorState message={error} onRetry={reload} />
  const columns = [
    { key: 'createdAt', header: 'Date', sortValue: (a) => a.createdAt, render: (a) => <span className="num">{fmtDate(a.createdAt)}</span> },
    { key: 'username', header: 'User', sortable: true },
    { key: 'action', header: 'Action', render: (a) => <span className="mono">{a.action}</span> },
    { key: 'details', header: 'Details' },
  ]
  return (
    <>
      <PageHeader title="Audit log" subtitle="The 100 most recent actions: who did what, and when." />
      <div className="toolbar">
        <SearchInput value={q} onChange={setQ} placeholder="Search user or details" />
        <select value={action} onChange={(e) => setAction(e.target.value)} aria-label="Action">
          <option value="">All actions</option>
          {actions.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
      </div>
      <DataTable columns={columns} rows={rows} pageSize={15} empty="No actions match." />
    </>
  )
}

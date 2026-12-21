import { DateField, DataTable, ErrorState, PageHeader, SearchInput, Spinner, Button } from '../components/ui.jsx'
import { useServerTable } from '../useServerTable.js'
import { AUDIT_ACTIONS, fmtDate } from '../utils.js'

const ACTION_LABEL = Object.fromEntries(AUDIT_ACTIONS)

export default function Audit() {
  // The audit log only grows, so the backend searches, sorts and pages it (POST /api/audit/search)
  const t = useServerTable({
    url: '/api/audit/search',
    size: 15,
    initialFilters: { keyword: '', action: '', createdFrom: '', createdTo: '' },
    initialSort: { key: 'createdAt', dir: 'desc' },
  })

  if (t.loading) return <Spinner />
  if (t.error && !t.data) return <ErrorState message={t.error} onRetry={t.reload} />

  const columns = [
    { key: 'createdAt', header: 'Date', sortKey: 'createdAt', render: (a) => <span className="num">{fmtDate(a.createdAt)}</span> },
    { key: 'username', header: 'User', sortKey: 'username' },
    { key: 'action', header: 'Action', sortKey: 'action', render: (a) => <span title={a.action}>{ACTION_LABEL[a.action] || a.action}</span> },
    { key: 'details', header: 'Details' },
  ]

  return (
    <>
      <PageHeader title="Audit log" subtitle="Every action: who did what, and when. Search it, filter it, or page through the whole history." />
      <div className="toolbar">
        <SearchInput value={t.filters.keyword} onChange={(v) => t.setFilter('keyword', v)} placeholder="Search by user or details" />
        <select value={t.filters.action} onChange={(e) => t.setFilter('action', e.target.value, true)} aria-label="Action">
          <option value="">All actions</option>
          {AUDIT_ACTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <DateField label="From" value={t.filters.createdFrom} max={t.filters.createdTo} onChange={(v) => t.setFilter('createdFrom', v, true)} />
        <DateField label="To" value={t.filters.createdTo} min={t.filters.createdFrom} onChange={(v) => t.setFilter('createdTo', v, true)} />
        {t.hasFilters && <Button variant="secondary" size="sm" onClick={t.clearFilters}>Clear filters</Button>}
      </div>
      {t.error && <ErrorState message={t.error} onRetry={t.reload} />}
      <DataTable columns={columns} rows={t.rows} empty="No actions match these filters." server={t.server} />
    </>
  )
}

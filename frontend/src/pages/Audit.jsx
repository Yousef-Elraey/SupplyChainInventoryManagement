import { useState } from 'react'
import { api } from '../api.js'
import { useApi } from '../useApi.js'
import { DataTable, ErrorState, PageHeader, Spinner } from '../components/ui.jsx'
import { fmtDate } from '../utils.js'

const PER_PAGE = 20

export default function Audit() {
  // The audit log only grows, so it is loaded one page at a time from the backend (newest first)
  const [page, setPage] = useState(0)
  const { data, loading, error, reload } = useApi(() => api.getPage('/api/audit', { page, size: PER_PAGE }), [page])

  if (loading) return <Spinner />
  if (error && !data) return <ErrorState message={error} onRetry={reload} />
  const columns = [
    { key: 'createdAt', header: 'Date', render: (a) => <span className="num">{fmtDate(a.createdAt)}</span> },
    { key: 'username', header: 'User' },
    { key: 'action', header: 'Action', render: (a) => <span className="mono">{a.action}</span> },
    { key: 'details', header: 'Details' },
  ]
  return (
    <>
      <PageHeader title="Audit log" subtitle="Every action: who did what, and when. Newest first." />
      {error && <ErrorState message={error} onRetry={reload} />}
      <DataTable
        columns={columns}
        rows={data.content}
        empty="No actions recorded yet."
        server={{
          page: data.page,
          size: data.size,
          totalElements: data.totalElements,
          totalPages: data.totalPages,
          onPageChange: setPage,
        }}
      />
    </>
  )
}

import { useTranslation } from 'react-i18next'
import { DateField, DataTable, ErrorState, PageHeader, SearchInput, Spinner, Button } from '../components/ui.jsx'
import { useServerTable } from '../useServerTable.js'
import { useFormat } from '../i18n/useFormat.js'
import { AUDIT_ACTION_CODES } from '../utils.js'

export default function Audit() {
  const { t } = useTranslation()
  const fmt = useFormat()
  // The audit log only grows, so the backend searches, sorts and pages it (POST /api/audit/search)
  const table = useServerTable({
    url: '/api/audit/search',
    size: 15,
    initialFilters: { keyword: '', action: '', createdFrom: '', createdTo: '' },
    initialSort: { key: 'createdAt', dir: 'desc' },
  })

  if (table.loading) return <Spinner />
  if (table.error && !table.data) return <ErrorState message={table.error} onRetry={table.reload} />

  // The action code from the backend is shown as its translation; "details" is text written by the backend and stays as it is
  const actionLabel = (code) => t(`auditActions.${code}`, { defaultValue: code })
  const columns = [
    { key: 'createdAt', header: t('audit.columns.date'), sortKey: 'createdAt', render: (a) => <span className="num">{fmt.dateTime(a.createdAt)}</span> },
    { key: 'username', header: t('audit.columns.user'), sortKey: 'username' },
    { key: 'action', header: t('audit.columns.action'), sortKey: 'action', render: (a) => <span title={a.action}>{actionLabel(a.action)}</span> },
    { key: 'details', header: t('audit.columns.details') },
  ]

  return (
    <>
      <PageHeader title={t('audit.title')} subtitle={t('audit.subtitle')} />
      <div className="toolbar">
        <SearchInput value={table.filters.keyword} onChange={(v) => table.setFilter('keyword', v)} placeholder={t('audit.search')} />
        <select value={table.filters.action} onChange={(e) => table.setFilter('action', e.target.value, true)} aria-label={t('audit.action')}>
          <option value="">{t('audit.allActions')}</option>
          {AUDIT_ACTION_CODES.map((code) => <option key={code} value={code}>{actionLabel(code)}</option>)}
        </select>
        <DateField label={t('common.from')} value={table.filters.createdFrom} max={table.filters.createdTo} onChange={(v) => table.setFilter('createdFrom', v, true)} />
        <DateField label={t('common.to')} value={table.filters.createdTo} min={table.filters.createdFrom} onChange={(v) => table.setFilter('createdTo', v, true)} />
        {table.hasFilters && <Button variant="secondary" size="sm" onClick={table.clearFilters}>{t('common.clearFilters')}</Button>}
      </div>
      {table.error && <ErrorState message={table.error} onRetry={table.reload} />}
      <DataTable columns={columns} rows={table.rows} empty={t('audit.empty')} server={table.server} />
    </>
  )
}

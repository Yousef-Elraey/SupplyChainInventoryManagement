import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowRight, RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { useApi } from '../useApi.js'
import { useFormat } from '../i18n/useFormat.js'
import { Badge, Button, DataTable, ErrorState, PageHeader, Spinner } from '../components/ui.jsx'
import { MOVE_TONE, STATUS_TONE, totalsByProduct } from '../utils.js'

const PIPELINE = ['PENDING', 'APPROVED', 'SENT', 'RECEIVED', 'REJECTED']

export default function Dashboard() {
  const { t, i18n } = useTranslation()
  const fmt = useFormat()
  const rtl = i18n.dir() === 'rtl'
  const { user, can } = useAuth()
  const navigate = useNavigate()
  const { data, loading, error, reload } = useApi(async () => {
    const [low, orders, products, levels, moves] = await Promise.all([
      api.getAll('/api/stock/low'),
      api.getAll('/api/purchase-orders'),
      api.getAll('/api/products'),
      api.getAll('/api/stock'),
      api.getPage('/api/stock/movements', { size: 8 }), // only the 8 newest are shown
    ])
    return { low, orders, products, levels, moves: moves.content }
  }, [])

  // Numbers only: nothing here depends on the language (names and labels are added when drawing)
  const view = useMemo(() => {
    if (!data) return null
    const totals = totalsByProduct(data.levels)
    const byWarehouse = {}
    data.levels.forEach((l) => {
      byWarehouse[l.warehouse.name] = (byWarehouse[l.warehouse.name] || 0) + l.quantity
    })
    const status = (s) => data.orders.filter((o) => o.status === s).length
    return {
      units: data.levels.reduce((a, l) => a + l.quantity, 0),
      stockVsMin: data.products.map((p) => ({ name: p.name.length > 13 ? p.name.slice(0, 12) + '…' : p.name, inStock: totals[p.id] || 0, minimum: p.minStock })),
      warehouseData: Object.entries(byWarehouse).map(([name, units]) => ({ name, units })),
      pending: status('PENDING'),
      onTheWay: status('APPROVED') + status('SENT'),
      pipeline: PIPELINE.map((s) => [s, status(s)]),
    }
  }, [data])

  if (loading) return <Spinner />
  if (error && !data) return <ErrorState message={error} onRetry={reload} />

  const lowColumns = [
    { key: 'code', header: t('dashboard.low.code'), render: (r) => <span className="mono">{r.code}</span> },
    { key: 'name', header: t('dashboard.low.product'), sortable: true },
    { key: 'total', header: t('dashboard.low.inStock'), align: 'right', sortable: true, render: (r) => <b style={{ color: 'var(--red)' }} className="num">{fmt.number(r.total)}</b> },
    { key: 'minStock', header: t('dashboard.low.minimum'), align: 'right', render: (r) => <span className="num">{fmt.number(r.minStock)}</span> },
    { key: 'suggestedReorder', header: t('dashboard.low.suggestedReorder'), align: 'right', render: (r) => <span className="num">{fmt.number(r.suggestedReorder)}</span> },
    {
      key: 'act',
      header: '',
      align: 'right',
      render: (r) =>
        can('poCreate') && (
          <Button size="sm" variant="secondary" icon={ArrowRight} flip onClick={() => navigate(`/orders?product=${r.productId}&qty=${r.suggestedReorder}`)}>
            {t('dashboard.low.createOrder')}
          </Button>
        ),
    },
  ]
  const moveColumns = [
    { key: 'createdAt', header: t('dashboard.moves.date'), render: (m) => <span className="num">{fmt.dateTime(m.createdAt)}</span> },
    { key: 'type', header: t('dashboard.moves.type'), render: (m) => <Badge tone={MOVE_TONE[m.type]}>{t(`movementType.${m.type}`, { defaultValue: m.type })}</Badge> },
    { key: 'product', header: t('dashboard.moves.product'), render: (m) => m.product.name },
    { key: 'warehouse', header: t('dashboard.moves.warehouse'), render: (m) => m.warehouse.name },
    { key: 'quantity', header: t('dashboard.moves.change'), align: 'right', render: (m) => <b className="num">{fmt.signedNumber(m.quantity)}</b> },
    { key: 'performedBy', header: t('dashboard.moves.by') },
  ]

  // Recharts has no right-to-left mode, and text inside an RTL page flips its anchor ("start" becomes the right edge),
  // which put axis labels on top of the bars. So each chart is drawn inside a left-to-right box and mirrored by hand:
  // axes swapped to the right, bars growing leftwards, series order reversed.
  const side = rtl ? 'right' : 'left'
  const tooltipNumber = (value) => fmt.number(value)
  const chartBox = { width: '100%', height: '100%', direction: 'ltr' }
  const tooltipStyle = { direction: rtl ? 'rtl' : 'ltr' }
  const stockBars = [
    { key: 'inStock', name: t('dashboard.charts.inStock'), fill: '#2f6db5' },
    { key: 'minimum', name: t('dashboard.charts.minimum'), fill: '#e3a43b' },
  ]
  if (rtl) stockBars.reverse()

  return (
    <>
      <PageHeader title={t('dashboard.title')} subtitle={t('dashboard.welcome', { name: user.fullName || user.username })}>
        <Button variant="secondary" icon={RefreshCw} onClick={reload}>{t('common.refresh')}</Button>
      </PageHeader>
      {error && <ErrorState message={error} />}

      <div className="kpis">
        <div className="kpi"><span>{t('dashboard.kpi.products')}</span><b>{fmt.number(data.products.length)}</b></div>
        <div className="kpi"><span>{t('dashboard.kpi.unitsInStock')}</span><b>{fmt.number(view.units)}</b></div>
        <div className={'kpi ' + (data.low.length ? 'warn' : 'ok')}><span>{t('dashboard.kpi.belowMinimum')}</span><b>{fmt.number(data.low.length)}</b></div>
        <div className={'kpi ' + (view.pending ? 'warn' : '')}><span>{t('dashboard.kpi.awaitingApproval')}</span><b>{fmt.number(view.pending)}</b></div>
        <div className="kpi"><span>{t('dashboard.kpi.onTheWay')}</span><b>{fmt.number(view.onTheWay)}</b></div>
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="card-head"><h2>{t('dashboard.charts.stockVsMin')}</h2></div>
          <div className="card-body" style={{ height: 290 }}>
            <div style={chartBox}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={view.stockVsMin} margin={rtl ? { top: 8, right: 0, left: 8, bottom: 0 } : { top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e1ebf5" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} height={44} reversed={rtl} />
                  <YAxis tick={{ fontSize: 11 }} width={48} orientation={side} tickFormatter={tooltipNumber} />
                  <Tooltip formatter={tooltipNumber} contentStyle={tooltipStyle} />
                  <Legend />
                  {stockBars.map((b) => <Bar key={b.key} dataKey={b.key} name={b.name} fill={b.fill} radius={[4, 4, 0, 0]} />)}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>
        <div className="stack">
          <section className="card">
            <div className="card-head"><h2>{t('dashboard.charts.unitsByWarehouse')}</h2></div>
            <div className="card-body" style={{ height: 150 }}>
              <div style={chartBox}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={view.warehouseData} layout="vertical" margin={{ top: 0, right: 8, left: 8, bottom: 0 }}>
                    <XAxis type="number" hide reversed={rtl} />
                    <YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} width={120} orientation={side} />
                    <Tooltip formatter={tooltipNumber} contentStyle={tooltipStyle} />
                    <Bar dataKey="units" name={t('dashboard.charts.units')} fill="#245690" radius={rtl ? [4, 0, 0, 4] : [0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>
          <section className="card">
            <div className="card-head"><h2>{t('dashboard.charts.pipeline')}</h2></div>
            <div className="card-body">
              <div className="chips" style={{ marginBottom: 0 }}>
                {view.pipeline.map(([s, n]) => (
                  <Badge key={s} tone={STATUS_TONE[s]}>
                    {t('dashboard.pipelineBadge', { status: t(`status.${s}`, { defaultValue: s }), count: fmt.number(n) })}
                  </Badge>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>

      <h2 style={{ margin: '24px 0 10px' }}>{t('dashboard.low.title')}</h2>
      <DataTable columns={lowColumns} rows={data.low} rowKey="productId" pageSize={6} empty={t('dashboard.low.empty')} />

      <h2 style={{ margin: '24px 0 10px' }}>{t('dashboard.moves.title')}</h2>
      <DataTable columns={moveColumns} rows={data.moves.slice(0, 8)} pageSize={8} empty={t('dashboard.moves.empty')} />
    </>
  )
}

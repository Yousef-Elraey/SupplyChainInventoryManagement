import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowRight, RefreshCw } from 'lucide-react'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { useApi } from '../useApi.js'
import { Badge, Button, DataTable, ErrorState, PageHeader, Spinner } from '../components/ui.jsx'
import { MOVE_LABEL, MOVE_TONE, STATUS_TONE, fmtDate, totalsByProduct } from '../utils.js'

export default function Dashboard() {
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
      stockVsMin: data.products.map((p) => ({ name: p.name.length > 13 ? p.name.slice(0, 12) + '…' : p.name, 'In stock': totals[p.id] || 0, Minimum: p.minStock })),
      warehouseData: Object.entries(byWarehouse).map(([name, units]) => ({ name, units })),
      pending: status('PENDING'),
      onTheWay: status('APPROVED') + status('SENT'),
      pipeline: ['PENDING', 'APPROVED', 'SENT', 'RECEIVED', 'REJECTED'].map((s) => [s, status(s)]),
    }
  }, [data])

  if (loading) return <Spinner />
  if (error && !data) return <ErrorState message={error} onRetry={reload} />

  const lowColumns = [
    { key: 'code', header: 'Code', render: (r) => <span className="mono">{r.code}</span> },
    { key: 'name', header: 'Product', sortable: true },
    { key: 'total', header: 'In stock', align: 'right', sortable: true, render: (r) => <b style={{ color: 'var(--red)' }} className="num">{r.total}</b> },
    { key: 'minStock', header: 'Minimum', align: 'right', render: (r) => <span className="num">{r.minStock}</span> },
    { key: 'suggestedReorder', header: 'Suggested reorder', align: 'right', render: (r) => <span className="num">{r.suggestedReorder}</span> },
    {
      key: 'act',
      header: '',
      align: 'right',
      render: (r) =>
        can('poCreate') && (
          <Button size="sm" variant="secondary" icon={ArrowRight} onClick={() => navigate(`/orders?product=${r.productId}&qty=${r.suggestedReorder}`)}>
            Create order
          </Button>
        ),
    },
  ]
  const moveColumns = [
    { key: 'createdAt', header: 'Date', render: (m) => <span className="num">{fmtDate(m.createdAt)}</span> },
    { key: 'type', header: 'Type', render: (m) => <Badge tone={MOVE_TONE[m.type]}>{MOVE_LABEL[m.type] || m.type}</Badge> },
    { key: 'product', header: 'Product', render: (m) => m.product.name },
    { key: 'warehouse', header: 'Warehouse', render: (m) => m.warehouse.name },
    { key: 'quantity', header: 'Change', align: 'right', render: (m) => <b className="num">{m.quantity > 0 ? '+' : ''}{m.quantity}</b> },
    { key: 'performedBy', header: 'By' },
  ]

  return (
    <>
      <PageHeader title="Dashboard" subtitle={`Welcome back, ${user.fullName || user.username}.`}>
        <Button variant="secondary" icon={RefreshCw} onClick={reload}>Refresh</Button>
      </PageHeader>
      {error && <ErrorState message={error} />}

      <div className="kpis">
        <div className="kpi"><span>Products</span><b>{data.products.length}</b></div>
        <div className="kpi"><span>Units in stock</span><b>{view.units}</b></div>
        <div className={'kpi ' + (data.low.length ? 'warn' : 'ok')}><span>Below minimum stock</span><b>{data.low.length}</b></div>
        <div className={'kpi ' + (view.pending ? 'warn' : '')}><span>Orders awaiting approval</span><b>{view.pending}</b></div>
        <div className="kpi"><span>Orders on the way</span><b>{view.onTheWay}</b></div>
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="card-head"><h2>Stock vs minimum level</h2></div>
          <div className="card-body" style={{ height: 290 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={view.stockVsMin} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e1ebf5" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} height={44} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="In stock" fill="#2f6db5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Minimum" fill="#e3a43b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        <div className="stack">
          <section className="card">
            <div className="card-head"><h2>Units by warehouse</h2></div>
            <div className="card-body" style={{ height: 150 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={view.warehouseData} layout="vertical" margin={{ top: 0, right: 12, left: 10, bottom: 0 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} width={110} />
                  <Tooltip />
                  <Bar dataKey="units" fill="#245690" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
          <section className="card">
            <div className="card-head"><h2>Purchase order pipeline</h2></div>
            <div className="card-body">
              <div className="chips" style={{ marginBottom: 0 }}>
                {view.pipeline.map(([s, n]) => (
                  <Badge key={s} tone={STATUS_TONE[s]}>{s.charAt(0) + s.slice(1).toLowerCase()}: {n}</Badge>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>

      <h2 style={{ margin: '24px 0 10px' }}>Products below minimum stock</h2>
      <DataTable columns={lowColumns} rows={data.low} rowKey="productId" pageSize={6} empty="All products are above their minimum level." />

      <h2 style={{ margin: '24px 0 10px' }}>Recent stock movements</h2>
      <DataTable columns={moveColumns} rows={data.moves.slice(0, 8)} pageSize={8} empty="No stock movements yet." />
    </>
  )
}

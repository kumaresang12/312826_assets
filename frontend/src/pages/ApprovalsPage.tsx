import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { list_approvals } from '../api-client'
import type { ApprovalResponse, ApprovalListParams } from '../types'
import { APPROVAL_STATUS_OPTIONS, APPROVAL_LEVEL_OPTIONS } from '../types'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
export default function ApprovalsPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const initialStatus = searchParams.get('status') as ApprovalListParams['status'] || undefined
  const [items, setItems] = useState<ApprovalResponse[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<ApprovalListParams>({ page: 1, page_size: 20, status: initialStatus })
  const [toast, setToast] = useState<string | null>(null)
  const loadData = async (p: ApprovalListParams) => {
    setLoading(true)
    try {
      const res = await list_approvals(p)
      setItems(res.items)
      setTotal(res.total)
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { loadData(filters) }, [filters])
  const formatCurrency = (n: number) => '₹' + n.toLocaleString('en-IN')
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'
  const getStatusColor = (s: string) => {
    switch (s) { case 'pending': return 'yellow'; case 'approved': return 'green'; case 'rejected': return 'red'; case 'escalated': return 'orange'; case 'conditional': return 'blue'; default: return 'gray' }
  }
  const columns: Column<ApprovalResponse>[] = [
    { key: 'application_number', header: 'Application #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'requested_amount', header: 'Amount', render: v => <span className="currency">{formatCurrency(Number(v))}</span> },
    { key: 'approval_level', header: 'Level' },
    { key: 'assigned_to_name', header: 'Assigned To', render: v => v || '-' },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${getStatusColor(String(v))}`}>{String(v)}</span> },
    { key: 'sla_due_date', header: 'SLA Due', render: v => formatDate(v as string | null) },
    { key: 'sla_breached', header: 'SLA', render: v => <span className={`sla-badge ${v ? 'overdue' : 'on-track'}`}>{v ? 'OVERDUE' : 'On Track'}</span> },
  ]
  const totalPages = Math.ceil(total / 20)
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Approvals Queue</h1></div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="input" value={filters.status ?? ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ApprovalListParams['status'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {APPROVAL_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Approval Level</label>
          <select className="input" value={filters.approval_level ?? ''} onChange={e => setFilters(f => ({ ...f, approval_level: e.target.value as ApprovalListParams['approval_level'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {APPROVAL_LEVEL_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}
          </select>
        </div>
      </div>
      <div className="table-container">
        <DataTable data={items} columns={columns} loading={loading} onRowClick={row => navigate(`/approvals/${row.id}`)} />
        <div className="pagination">
          <span className="pagination-info">Showing {items.length} of {total}</span>
          <div className="pagination-controls">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => { setPage(p => p - 1); setFilters(f => ({ ...f, page: page - 1 })) }}>Prev</button>
            <span style={{ padding: '0.5rem', color: 'var(--text-muted)' }}>Page {page} of {totalPages || 1}</span>
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => { setPage(p => p + 1); setFilters(f => ({ ...f, page: page + 1 })) }}>Next</button>
          </div>
        </div>
      </div>
      {toast && <div className="toast error" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  )
}
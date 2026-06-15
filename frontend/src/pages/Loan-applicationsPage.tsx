import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { list_loan_applications, delete_loan_application } from '../api-client'
import type { LoanApplicationResponse, LoanApplicationListParams } from '../types'
import { LOAN_STATUS_OPTIONS, CHANNEL_OPTIONS } from '../types'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
export default function LoanApplicationsPage() {
  const navigate = useNavigate()
  const [apps, setApps] = useState<LoanApplicationResponse[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<LoanApplicationListParams>({ page: 1, page_size: 20 })
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)
  const loadData = async (p: LoanApplicationListParams) => {
    setLoading(true)
    try {
      const res = await list_loan_applications(p)
      setApps(res.items)
      setTotal(res.total)
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' })
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { loadData(filters) }, [filters])
  const handleSearch = (v: string) => {
    if (debounce) clearTimeout(debounce)
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: v, page: 1 })), 300))
  }
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this application?')) return
    try {
      await delete_loan_application(id)
      loadData(filters)
      setToast({ msg: 'Application deleted', type: 'success' })
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' })
    }
  }
  const formatCurrency = (n: number) => '₹' + n.toLocaleString('en-IN')
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
  const getStatusColor = (s: string) => {
    switch (s) {
      case 'draft': return 'gray'
      case 'submitted': case 'under_review': return 'yellow'
      case 'approved': return 'green'
      case 'rejected': return 'red'
      case 'disbursed': return 'purple'
      case 'closed': return 'gray'
      default: return 'gray'
    }
  }
  const columns: Column<LoanApplicationResponse>[] = [
    { key: 'application_number', header: 'App #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'requested_amount', header: 'Amount', render: v => <span className="currency">{formatCurrency(Number(v))}</span> },
    { key: 'tenure_months', header: 'Tenure', render: v => `${v} mo` },
    { key: 'purpose', header: 'Purpose', render: v => String(v).replace('_', ' ') },
    { key: 'channel', header: 'Channel' },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${getStatusColor(String(v))}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) },
    { key: 'id', header: '', render: (_, row) => row.status === 'draft' ? <button className="icon-btn danger" onClick={e => { e.stopPropagation(); handleDelete(row.id) }}>🗑️</button> : null }
  ]
  const totalPages = Math.ceil(total / 20)
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loan Applications</h1>
        <button className="btn btn-primary" onClick={() => navigate('/applications/new')}>+ New Application</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="App # or customer..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="input" value={filters.status ?? ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as LoanApplicationListParams['status'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {LOAN_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Channel</label>
          <select className="input" value={filters.channel ?? ''} onChange={e => setFilters(f => ({ ...f, channel: e.target.value as LoanApplicationListParams['channel'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {CHANNEL_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input type="date" className="input" value={filters.from_date ?? ''} onChange={e => setFilters(f => ({ ...f, from_date: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input type="date" className="input" value={filters.to_date ?? ''} onChange={e => setFilters(f => ({ ...f, to_date: e.target.value || undefined, page: 1 }))} />
        </div>
      </div>
      <div className="table-container">
        <DataTable data={apps} columns={columns} loading={loading} onRowClick={row => navigate(`/applications/${row.id}`)} />
        <div className="pagination">
          <span className="pagination-info">Showing {apps.length} of {total}</span>
          <div className="pagination-controls">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => { setPage(p => p - 1); setFilters(f => ({ ...f, page: page - 1 })) }}>Prev</button>
            <span style={{ padding: '0.5rem', color: 'var(--text-muted)' }}>Page {page} of {totalPages || 1}</span>
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => { setPage(p => p + 1); setFilters(f => ({ ...f, page: page + 1 })) }}>Next</button>
          </div>
        </div>
      </div>
      {toast && <div className={`toast ${toast.type}`} onClick={() => setToast(null)}>{toast.msg}</div>}
    </div>
  )
}
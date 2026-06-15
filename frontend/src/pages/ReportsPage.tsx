import { useState, useEffect } from 'react'
import { list_reports, run_report, export_report } from '../api-client'
import type { Report, ReportListParams } from '../types'
import DataTable, { Column } from '../components/DataTable'
export default function ReportsPage() {
  const [reports, setReports] = useState<Report[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<ReportListParams>({ page: 1, page_size: 20 })
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [toast, setToast] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const loadData = async () => {
    setLoading(true)
    try {
      const res = await list_reports(filters)
      setReports(res.data)
      setTotal(res.meta.total)
      setTotalPages(res.meta.total_pages)
    } catch (e) { setToast((e as Error).message) }
    finally { setLoading(false) }
  }
  useEffect(() => { loadData() }, [filters])
  const handleRun = async (id: string) => {
    setActionLoading(id)
    try { await run_report(id); setToast('Report running'); loadData() }
    catch (e) { setToast((e as Error).message) }
    finally { setActionLoading(null) }
  }
  const handleExport = async (id: string) => {
    setActionLoading(id)
    try { await export_report(id, 'csv'); setToast('Export started') }
    catch (e) { setToast((e as Error).message) }
    finally { setActionLoading(null) }
  }
  const columns: Column<Report>[] = [
    { key: 'name', header: 'Name' },
    { key: 'report_type', header: 'Type' },
    { key: 'created_at', header: 'Created', render: v => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="table-actions">
        <button className="btn btn-primary btn-sm" disabled={actionLoading === r.id} onClick={() => handleRun(r.id)}>{actionLoading === r.id ? '...' : 'Run'}</button>
        <button className="btn btn-secondary btn-sm" disabled={actionLoading === r.id} onClick={() => handleExport(r.id)}>Export</button>
      </div>
    )}
  ]
  return (
    <div>
      <div className="page-header">
        <div><h2 className="page-title">Reports</h2><p className="page-subtitle">{total} total reports</p></div>
      </div>
      <div className="filters-bar">
        <input className="input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value || undefined, page: 1 })} />
      </div>
      <DataTable data={reports} columns={columns} loading={loading} emptyMessage="No reports found" />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
          <span>Page {filters.page} of {totalPages}</span>
          <button className="btn btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  )
}
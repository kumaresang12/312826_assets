import { useState, useEffect } from 'react'
import { list_audit_logs } from '../api-client'
import type { AuditLog, AuditLogListParams } from '../types'
import { AUDIT_ACTION_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'
export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<AuditLogListParams>({ page: 1, page_size: 20 })
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [toast, setToast] = useState<string | null>(null)
  const loadData = async () => {
    setLoading(true)
    try {
      const res = await list_audit_logs(filters)
      setLogs(res.data)
      setTotal(res.meta.total)
      setTotalPages(res.meta.total_pages)
    } catch (e) { setToast((e as Error).message) }
    finally { setLoading(false) }
  }
  useEffect(() => { loadData() }, [filters])
  const columns: Column<AuditLog>[] = [
    { key: 'timestamp', header: 'Time', render: v => new Date(String(v)).toLocaleString() },
    { key: 'user_id', header: 'User ID', render: v => v ? String(v) : 'System' },
    { key: 'action', header: 'Action' },
    { key: 'entity_type', header: 'Entity' },
    { key: 'entity_id', header: 'Entity ID', render: v => v ? String(v) : '-' },
    { key: 'ip_address', header: 'IP', render: v => v ? String(v) : '-' }
  ]
  return (
    <div>
      <div className="page-header">
        <div><h2 className="page-title">Audit Logs</h2><p className="page-subtitle">{total} total logs</p></div>
      </div>
      <div className="filters-bar">
        <input className="input" type="date" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value || undefined, page: 1 })} placeholder="From" />
        <input className="input" type="date" value={filters.date_to || ''} onChange={e => setFilters({ ...filters, date_to: e.target.value || undefined, page: 1 })} placeholder="To" />
        <select className="input" value={filters.action || ''} onChange={e => setFilters({ ...filters, action: (e.target.value as AuditLogListParams['action']) || undefined, page: 1 })}>
          <option value="">All Actions</option>
          {AUDIT_ACTION_OPTIONS.map(a => <option key={a} value={a}>{a}</option>)}
        </select>
      </div>
      <DataTable data={logs} columns={columns} loading={loading} emptyMessage="No audit logs found" />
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
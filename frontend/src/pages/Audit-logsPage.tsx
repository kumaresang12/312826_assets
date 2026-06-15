import { useState, useEffect } from 'react'
import { list_audit_logs } from '../api-client'
import type { AuditLogResponse, AuditLogListParams } from '../types'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
export default function AuditLogsPage() {
  const [data, setData] = useState<AuditLogResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<AuditLogListParams>({})
  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const res = await list_audit_logs(filters)
        setData(res.items || [])
      } catch (e) {
        setError((e as Error).message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [filters])
  const columns: Column<AuditLogResponse>[] = [
    { key: 'id', header: 'ID' },
    { key: 'performed_by', header: 'Performed By' },
    { key: 'action', header: 'Action' },
    { key: 'entity_type', header: 'Entity Type' },
    { key: 'entity_id', header: 'Entity ID' },
    { key: 'created_at', header: 'Timestamp', render: v => new Date(String(v)).toLocaleString() }
  ]
  return (
    <div className="page">
      <div className="page-header">
        <h1>Audit Logs</h1>
      </div>
      <div className="filters">
        <input type="text" placeholder="Search by entity type" onChange={e => setFilters({ ...filters, entity_type: e.target.value || undefined })} />
        <select onChange={e => setFilters({ ...filters, action: (e.target.value || undefined) as AuditLogListParams['action'] })}>
          <option value="">All Actions</option>
          <option value="create">Create</option>
          <option value="update">Update</option>
          <option value="delete">Delete</option>
          <option value="status_change">Status Change</option>
          <option value="view">View</option>
        </select>
      </div>
      {loading && <div className="loading">Loading...</div>}
      {error && <div className="error">{error}</div>}
      {!loading && !error && data.length === 0 && <div className="empty">No audit logs found.</div>}
      {!loading && !error && data.length > 0 && <DataTable data={data} columns={columns} />}
    </div>
  )
}
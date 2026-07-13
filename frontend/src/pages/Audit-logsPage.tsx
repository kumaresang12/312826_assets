import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_audit_logs } from '../api-client'
import type { AuditLogResponse, AuditLogListParams } from '../types'
import { ENTITY_TYPE_OPTIONS, ACTION_OPTIONS } from '../types'

function AuditLogsPage() {
  const [auditLogs, setAuditLogs] = useState<AuditLogResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<AuditLogListParams>({})
  const [toast, setToast] = useState<string | null>(null)
  const [pagination, setPagination] = useState({ page: 1, page_size: 20, total_items: 0, total_pages: 0 })

  useEffect(() => {
    loadAuditLogs()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadAuditLogs = async () => {
    setLoading(true)
    try {
      const response = await get_audit_logs(filters)
      setAuditLogs(response.data)
      setPagination(response.pagination)
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const formatDateTime = (dateTime: string) => {
    return new Date(dateTime).toLocaleString()
  }

  const columns: Column<AuditLogResponse>[] = [
    { key: 'changed_at', header: 'Date/Time', render: (value) => formatDateTime(String(value)) },
    { key: 'entity_type', header: 'Entity Type' },
    { key: 'entity_id', header: 'Entity ID' },
    { key: 'action', header: 'Action' },
    { key: 'changed_by_name', header: 'Changed By' }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Audit Trail</h1>
      </div>

      <div className="card">
        <div className="filters">
          <div className="form-group">
            <label className="form-label">Entity Type</label>
            <select
              className="form-select"
              value={filters.entity_type || ''}
              onChange={e => setFilters(prev => ({ ...prev, entity_type: e.target.value as any || undefined, page: 1 }))}
            >
              <option value="">All Entity Types</option>
              {ENTITY_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Action</label>
            <select
              className="form-select"
              value={filters.action || ''}
              onChange={e => setFilters(prev => ({ ...prev, action: e.target.value as any || undefined, page: 1 }))}
            >
              <option value="">All Actions</option>
              {ACTION_OPTIONS.map(action => (
                <option key={action} value={action}>{action}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <DataTable data={auditLogs} columns={columns} loading={loading} emptyMessage="No audit logs found" />

      {pagination.total_pages > 1 && (
        <div className="pagination">
          {Array.from({ length: pagination.total_pages }, (_, i) => i + 1).map(page => (
            <button
              key={page}
              className={`page-btn ${page === pagination.page ? 'active' : ''}`}
              onClick={() => setFilters(prev => ({ ...prev, page }))}
            >
              {page}
            </button>
          ))}
        </div>
      )}

      {toast && <div className="toast toast-error">{toast}</div>}
    </div>
  )
}

export default AuditLogsPage
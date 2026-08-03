import { useState, useEffect } from 'react'
import { get_audit_logs } from '../api-client'
import type { AuditLogListResponse, AuditLogListParams } from '../types'
import { ENTITY_TYPE_OPTIONS, ACTION_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<AuditLogListParams>({})
  const [changesModalOpen, setChangesModalOpen] = useState(false)
  const [selectedLog, setSelectedLog] = useState<any>(null)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    loadLogs()
  }, [filters])

  const loadLogs = async () => {
    setLoading(true)
    try {
      const data = await get_audit_logs(filters)
      setLogs(data)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleViewChanges = (log: any) => {
    setSelectedLog(log)
    setChangesModalOpen(true)
  }

  const getActionClassName = (action: string) => {
    switch (action) {
      case 'CREATE': return 'status-pill status-confirmed'
      case 'UPDATE': return 'status-pill status-pending'
      case 'DELETE': return 'status-pill status-cancelled'
      case 'LOGIN': return 'status-pill status-completed'
      case 'LOGOUT': return 'status-pill status-no-show'
      default: return 'status-pill'
    }
  }

  const columns: Column<any>[] = [
    {
      key: 'timestamp',
      header: 'Timestamp',
      render: (value) => new Date(value).toLocaleString()
    },
    { key: 'user_email', header: 'User' },
    {
      key: 'action',
      header: 'Action',
      render: (value) => <span className={getActionClassName(String(value))}>{value}</span>
    },
    { key: 'entity_type', header: 'Entity Type' },
    { key: 'entity_id', header: 'Entity ID', render: (value) => String(value).substring(0, 8) + '...' },
    {
      key: 'changes',
      header: 'Changes',
      render: (_, row) => (
        row.changes ? (
          <button
            className="btn btn-outline"
            onClick={() => handleViewChanges(row)}
          >
            View Changes
          </button>
        ) : '-'
      )
    }
  ]

  return (
    <>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Audit Logs</h2>
        </div>

        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Entity Type</label>
            <select
              className="select"
              value={filters.entity_type || ''}
              onChange={(e) => setFilters({ ...filters, entity_type: e.target.value as any })}
            >
              <option value="">All Types</option>
              {ENTITY_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Action</label>
            <select
              className="select"
              value={filters.action || ''}
              onChange={(e) => setFilters({ ...filters, action: e.target.value as any })}
            >
              <option value="">All Actions</option>
              {ACTION_OPTIONS.map(action => (
                <option key={action} value={action}>{action}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Start Date</label>
            <input
              type="date"
              className="input"
              value={filters.start_date || ''}
              onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
            />
          </div>
          <div className="filter-group">
            <label className="filter-label">End Date</label>
            <input
              type="date"
              className="input"
              value={filters.end_date || ''}
              onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
            />
          </div>
          <button className="btn btn-outline" onClick={loadLogs}>
            Refresh
          </button>
        </div>

        <DataTable
          data={logs?.data || []}
          columns={columns}
          loading={loading}
          emptyMessage="No audit logs found."
        />
      </div>

      {/* Changes Modal */}
      {changesModalOpen && selectedLog && (
        <div className="modal">
          <div className="modal-content" style={{ maxWidth: '48rem' }}>
            <div className="modal-header">
              <h3 className="modal-title">Change Details</h3>
              <button className="close-btn" onClick={() => setChangesModalOpen(false)}>×</button>
            </div>
            <div style={{ display: 'grid', gap: '1rem', marginBottom: '1rem' }}>
              <div><strong>User:</strong> {selectedLog.user_email}</div>
              <div><strong>Action:</strong> <span className={getActionClassName(selectedLog.action)}>{selectedLog.action}</span></div>
              <div><strong>Entity:</strong> {selectedLog.entity_type} ({selectedLog.entity_id})</div>
              <div><strong>Timestamp:</strong> {new Date(selectedLog.timestamp).toLocaleString()}</div>
              {selectedLog.ip_address && <div><strong>IP Address:</strong> {selectedLog.ip_address}</div>}
            </div>
            {selectedLog.changes && (
              <div>
                <h4 style={{ marginBottom: '0.5rem' }}>Changes:</h4>
                <pre style={{
                  background: 'var(--gray-50)',
                  padding: '1rem',
                  borderRadius: '0.375rem',
                  overflow: 'auto',
                  fontSize: '0.875rem'
                }}>
                  {JSON.stringify(selectedLog.changes, null, 2)}
                </pre>
              </div>
            )}
            <div className="form-actions">
              <button className="btn btn-outline" onClick={() => setChangesModalOpen(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </>
  )
}
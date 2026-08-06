import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_audit_logs } from '../api-client'
import type { 
  AuditLogResponse, 
  AuditLogListParams
} from '../types'
import { EVENT_TYPE_OPTIONS } from '../types'

function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [filters, setFilters] = useState<AuditLogListParams>({})
  const [toast, setToast] = useState<string | null>(null)

  const loadData = async (currentFilters: AuditLogListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_audit_logs({ ...currentFilters, page })
      setLogs(response.items)
      setTotal(response.total)
      setTotalPages(response.total_pages)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters, page])

  const handleFilterChange = (key: keyof AuditLogListParams, value: string) => {
    const newFilters = {
      ...filters,
      [key]: value === '' || value === 'all' ? undefined : value
    }
    setFilters(newFilters)
    setPage(1)
  }

  const handleExport = () => {
    if (logs.length === 0) {
      setToast('No data to export')
      return
    }

    const headers = ['Timestamp', 'Event Type', 'User ID', 'Reset Request ID', 'Ticket ID', 'Details']
    const rows = logs.map(log => [
      new Date(log.timestamp).toISOString(),
      log.event_type,
      log.user_id || '',
      log.reset_request_id || '',
      log.ticket_id || '',
      log.details ? JSON.stringify(log.details) : ''
    ])

    const csvContent = [headers, ...rows]
      .map(row => row.map(field => `"${String(field).replace(/"/g, '""')}"`).join(','))
      .join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `audit-logs-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
    setToast('Audit logs exported successfully')
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString() + ' ' + new Date(dateStr).toLocaleTimeString()
  }

  const formatDetails = (details: Record<string, unknown> | undefined) => {
    if (!details) return 'N/A'
    const keys = Object.keys(details)
    if (keys.length === 0) return 'N/A'
    if (keys.length === 1) return `${keys[0]}: ${details[keys[0]]}`
    return `${keys.length} fields`
  }

  const columns: Column<AuditLogResponse>[] = [
    { 
      key: 'timestamp', 
      header: 'Timestamp',
      render: (value) => formatDate(String(value))
    },
    { key: 'event_type', header: 'Event Type' },
    { key: 'user_id', header: 'User ID' },
    { key: 'reset_request_id', header: 'Request ID' },
    { key: 'ticket_id', header: 'Ticket ID' },
    { 
      key: 'details', 
      header: 'Details',
      render: (value) => formatDetails(value as Record<string, unknown>)
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Audit Logs</h1>
        <button 
          className="btn"
          onClick={handleExport}
          disabled={logs.length === 0}
        >
          📥 Export CSV
        </button>
      </div>

      <div className="filters">
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Event Type</label>
            <select 
              className="form-select"
              value={filters.event_type || 'all'}
              onChange={(e) => handleFilterChange('event_type', e.target.value)}
            >
              <option value="all">All Event Types</option>
              {EVENT_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">User ID</label>
            <input 
              type="text"
              className="form-input"
              placeholder="Search by user ID..."
              value={filters.user_id || ''}
              onChange={(e) => handleFilterChange('user_id', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Start Date</label>
            <input 
              type="datetime-local"
              className="form-input"
              value={filters.start_date || ''}
              onChange={(e) => handleFilterChange('start_date', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">End Date</label>
            <input 
              type="datetime-local"
              className="form-input"
              value={filters.end_date || ''}
              onChange={(e) => handleFilterChange('end_date', e.target.value)}
            />
          </div>
          <div className="form-group">
            <button 
              className="btn-secondary"
              onClick={() => loadData(filters)}
            >
              🔄 Refresh
            </button>
          </div>
        </div>
      </div>

      <DataTable 
        data={logs}
        columns={columns}
        loading={loading}
        emptyMessage="No audit logs found"
      />

      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">
            Showing {logs.length} of {total} results
          </div>
          <div className="pagination-controls">
            <button 
              className="btn-secondary btn-sm"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </button>
            <span>Page {page} of {totalPages}</span>
            <button 
              className="btn-secondary btn-sm"
              disabled={page === totalPages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button 
            className="modal-close"
            onClick={() => setToast(null)}
            style={{marginLeft: '1rem'}}
          >
            ×
          </button>
        </div>
      )}
    </div>
  )
}

export default AuditLogsPage
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
import { get_audit_logs } from '../api-client'
import type { AuditLogResponse, AuditLogListParams } from '../types'
import { ACTION_TYPE_OPTIONS } from '../types'

export default function AuditLogsPage() {
  const navigate = useNavigate()
  const [auditLogs, setAuditLogs] = useState<AuditLogResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<AuditLogListParams>({
    page: 1,
    page_size: 25,
    from_date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    to_date: new Date().toISOString().split('T')[0]
  })

  const loadAuditLogs = async (params: AuditLogListParams) => {
    setLoading(true)
    try {
      const response = await get_audit_logs(params)
      setAuditLogs(response.data)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAuditLogs(filters)
  }, [filters])

  const handleCustomerEmailClick = (email: string) => {
    navigate(`/customers?search=${encodeURIComponent(email)}`)
  }

  const handleExport = () => {
    const csvHeaders = ['Customer Email', 'Action Type', 'Description', 'IP Address', 'Created At']
    const csvRows = auditLogs.map(log => [
      log.customer_email || '',
      log.action_type,
      log.description,
      log.ip_address || '',
      new Date(log.created_at).toLocaleString()
    ])
    
    const csvContent = [
      csvHeaders.join(','),
      ...csvRows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n')
    
    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `audit-logs-${new Date().toISOString().split('T')[0]}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const columns: Column<AuditLogResponse>[] = [
    {
      key: 'customer_email',
      header: 'Customer Email',
      render: (value) => value ? (
        <button
          className="btn btn-sm btn-secondary"
          onClick={() => handleCustomerEmailClick(String(value))}
          style={{ textAlign: 'left', padding: '0.25rem 0.5rem' }}
        >
          {String(value)}
        </button>
      ) : '-'
    },
    {
      key: 'action_type',
      header: 'Action Type',
      render: (value) => (
        <span style={{ 
          textTransform: 'capitalize',
          padding: '0.25rem 0.5rem',
          backgroundColor: 'var(--border-light)',
          borderRadius: 'var(--radius-sm)',
          fontSize: '0.75rem'
        }}>
          {String(value).replace(/_/g, ' ')}
        </span>
      )
    },
    {
      key: 'description',
      header: 'Description',
      render: (value) => (
        <span style={{
          maxWidth: '300px',
          display: 'block',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap'
        }}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'ip_address',
      header: 'IP Address',
      render: (value) => (
        <span style={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>
          {value ? String(value) : '-'}
        </span>
      )
    },
    {
      key: 'created_at',
      header: 'Created At',
      render: (value) => new Date(String(value)).toLocaleString()
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Audit Logs</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={handleExport}>
            Export CSV
          </button>
          <button className="btn btn-secondary" onClick={() => loadAuditLogs(filters)}>
            Refresh
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Customer Email</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search by customer email..."
              value={filters.customer_id || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, customer_id: e.target.value }))}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Action Type</label>
            <select
              className="form-select"
              value={filters.action_type || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, action_type: e.target.value as any }))}
            >
              <option value="">All Actions</option>
              {ACTION_TYPE_OPTIONS.map(action => (
                <option key={action} value={action}>
                  {action.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">From Date</label>
            <input
              type="date"
              className="form-input"
              value={filters.from_date || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, from_date: e.target.value }))}
            />
          </div>
          <div className="form-group">
            <label className="form-label">To Date</label>
            <input
              type="date"
              className="form-input"
              value={filters.to_date || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, to_date: e.target.value }))}
            />
          </div>
        </div>
      </div>

      <DataTable
        data={auditLogs}
        columns={columns}
        loading={loading}
        emptyMessage="No audit logs found for the selected criteria"
      />

      {toast && (
        <div className="toast toast-error">
          {toast}
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  )
}
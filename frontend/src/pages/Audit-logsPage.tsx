import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import type { 
  AuditLogResponse, 
  AuditLogListParams, 
  AuditActionType,
  AuditResourceType
} from '../types'
import { AUDIT_ACTION_TYPE_OPTIONS, AUDIT_RESOURCE_TYPE_OPTIONS } from '../types'
import { get_audit_logs } from '../api-client'

export default function AuditLogsPage() {
  const [auditLogs, setAuditLogs] = useState<AuditLogResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<AuditLogListParams>({})
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)

  const loadData = async (params: AuditLogListParams = {}) => {
    setLoading(true)
    setError(null)
    try {
      const response = await get_audit_logs(params)
      setAuditLogs(response.audit_logs)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  const handleFilterChange = (key: keyof AuditLogListParams, value: string) => {
    if (key === 'user_id') {
      if (debounce) clearTimeout(debounce)
      
      const newDebounce = setTimeout(() => {
        setFilters(prev => ({
          ...prev,
          [key]: value === '' ? undefined : value
        }))
      }, 300)
      
      setDebounce(newDebounce)
    } else {
      setFilters(prev => ({
        ...prev,
        [key]: value === '' || value === 'all' ? undefined : value
      }))
    }
  }

  const columns: Column<AuditLogResponse>[] = [
    { 
      key: 'timestamp', 
      header: 'Timestamp',
      render: (value) => new Date(String(value)).toLocaleString()
    },
    { key: 'user_name', header: 'User Name' },
    { 
      key: 'action_type', 
      header: 'Action Type',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    { 
      key: 'resource_type', 
      header: 'Resource Type',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'ip_address', header: 'IP Address' }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Audit Logs</h1>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Action Type</label>
              <select className="select" onChange={(e) => handleFilterChange('action_type', e.target.value)}>
                <option value="all">All Actions</option>
                {AUDIT_ACTION_TYPE_OPTIONS.map(action => (
                  <option key={action} value={action}>{action}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Resource Type</label>
              <select className="select" onChange={(e) => handleFilterChange('resource_type', e.target.value)}>
                <option value="all">All Resources</option>
                {AUDIT_RESOURCE_TYPE_OPTIONS.map(resource => (
                  <option key={resource} value={resource}>{resource}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">User ID</label>
              <input
                type="text"
                className="input"
                placeholder="Filter by user ID..."
                onChange={(e) => handleFilterChange('user_id', e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Date From</label>
              <input
                type="date"
                className="input"
                onChange={(e) => handleFilterChange('date_from', e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Date To</label>
              <input
                type="date"
                className="input"
                onChange={(e) => handleFilterChange('date_to', e.target.value)}
              />
            </div>
          </div>

          <DataTable
            data={auditLogs}
            columns={columns}
            loading={loading}
            error={error}
            emptyMessage="No audit logs found"
          />
        </div>
      </div>
    </div>
  )
}
import { useState, useEffect } from 'react'
import { get_audit_logs } from '../api-client'
import DataTable from '../components/DataTable'
import type { AuditLogResponse, AuditLogListParams, ActionType, ComplianceFramework, Severity } from '../types'
import { ACTION_TYPE_OPTIONS, COMPLIANCE_FRAMEWORK_OPTIONS, SEVERITY_OPTIONS } from '../types'

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<AuditLogListParams>({
    page: 1,
    page_size: 20
  })
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    page_size: 20,
    total_pages: 0
  })

  const loadLogs = async (filterParams = filters) => {
    try {
      setLoading(true)
      const response = await get_audit_logs(filterParams)
      setLogs(response.items)
      setPagination({
        total: response.total,
        page: response.page,
        page_size: response.page_size,
        total_pages: response.total_pages
      })
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadLogs()
  }, [])

  const handleFilterChange = (key: keyof AuditLogListParams, value: any) => {
    const newFilters = { ...filters, [key]: value, page: 1 }
    setFilters(newFilters)
    loadLogs(newFilters)
  }

  const handlePageChange = (page: number) => {
    const newFilters = { ...filters, page }
    setFilters(newFilters)
    loadLogs(newFilters)
  }

  const clearFilters = () => {
    const newFilters: AuditLogListParams = { page: 1, page_size: 20 }
    setFilters(newFilters)
    loadLogs(newFilters)
  }

  const columns = [
    {
      key: 'timestamp' as keyof AuditLogResponse,
      header: 'Timestamp',
      render: (value: any) => new Date(value).toLocaleString()
    },
    {
      key: 'action_type' as keyof AuditLogResponse,
      header: 'Action',
      render: (value: any) => (
        <span className={`pill pill-${
          value === 'CREATE' || value === 'LOGIN' ? 'green' :
          value === 'DELETE' || value === 'LOGOUT' ? 'red' :
          'blue'
        }`}>
          {value}
        </span>
      )
    },
    { key: 'user_id' as keyof AuditLogResponse, header: 'User ID' },
    { key: 'resource_type' as keyof AuditLogResponse, header: 'Resource' },
    {
      key: 'severity' as keyof AuditLogResponse,
      header: 'Severity',
      render: (value: any) => (
        <span className={`pill pill-${
          value === 'LOW' ? 'gray' :
          value === 'MEDIUM' ? 'yellow' :
          value === 'HIGH' ? 'orange' : 'red'
        }`}>
          {value}
        </span>
      )
    },
    {
      key: 'compliance_framework' as keyof AuditLogResponse,
      header: 'Framework',
      render: (value: any) => (
        <span className={`pill pill-${
          value === 'HIPAA' ? 'blue' :
          value === 'PCI_DSS' ? 'purple' : 'green'
        }`}>
          {value}
        </span>
      )
    },
    { key: 'ip_address' as keyof AuditLogResponse, header: 'IP Address' }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Audit Logs</h1>
        <p className="page-subtitle">Security and compliance audit trail</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">User ID</label>
          <input
            type="text"
            className="input"
            value={filters.user_id || ''}
            onChange={e => handleFilterChange('user_id', e.target.value)}
            placeholder="Filter by user ID..."
          />
        </div>

        <div className="filter-group">
          <label className="filter-label">Action Type</label>
          <select
            className="select"
            value={filters.action_type || ''}
            onChange={e => handleFilterChange('action_type', e.target.value as ActionType)}
          >
            <option value="">All actions</option>
            {ACTION_TYPE_OPTIONS.map(option => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Resource Type</label>
          <input
            type="text"
            className="input"
            value={filters.resource_type || ''}
            onChange={e => handleFilterChange('resource_type', e.target.value)}
            placeholder="Filter by resource..."
          />
        </div>

        <div className="filter-group">
          <label className="filter-label">Start Date</label>
          <input
            type="date"
            className="input"
            value={filters.start_date || ''}
            onChange={e => handleFilterChange('start_date', e.target.value)}
          />
        </div>

        <div className="filter-group">
          <label className="filter-label">End Date</label>
          <input
            type="date"
            className="input"
            value={filters.end_date || ''}
            onChange={e => handleFilterChange('end_date', e.target.value)}
          />
        </div>

        <button className="btn btn-secondary" onClick={clearFilters}>
          Clear Filters
        </button>
      </div>

      <DataTable
        data={logs}
        columns={columns}
        loading={loading}
        error={error}
      />

      {pagination.total_pages > 1 && (
        <div className="pagination">
          <button
            onClick={() => handlePageChange(pagination.page - 1)}
            disabled={pagination.page <= 1}
          >
            ←
          </button>
          
          {Array.from({ length: Math.min(5, pagination.total_pages) }, (_, i) => {
            const page = i + 1;
            return (
              <button
                key={page}
                onClick={() => handlePageChange(page)}
                className={pagination.page === page ? 'current' : ''}
              >
                {page}
              </button>
            );
          })}
          
          <button
            onClick={() => handlePageChange(pagination.page + 1)}
            disabled={pagination.page >= pagination.total_pages}
          >
            →
          </button>
          
          <span style={{ marginLeft: '1rem', color: 'var(--text-muted)' }}>
            Page {pagination.page} of {pagination.total_pages} ({pagination.total} total)
          </span>
        </div>
      )}
    </div>
  )
}
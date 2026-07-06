import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_audit_logs } from '../api-client'
import type { AuditLogResponse, AuditLogListParams } from '../types'
import { AUDIT_ACTION_OPTIONS } from '../types'

export default function LogsPage() {
  const [logs, setLogs] = useState<AuditLogResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const [totalPages, setTotalPages] = useState(0)
  const [total, setTotal] = useState(0)

  const [filters, setFilters] = useState<AuditLogListParams>({
    page: 1,
    page_size: 20
  })

  const loadLogs = async (params: AuditLogListParams = filters) => {
    setLoading(true)
    try {
      const response = await get_audit_logs(params)
      setLogs(response.logs)
      setTotalPages(response.total_pages)
      setTotal(response.total)
    } catch (error) {
      setToast((error as Error).message)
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

  const columns: Column<AuditLogResponse>[] = [
    {
      key: 'created_at',
      header: 'Timestamp',
      render: (value) => new Date(String(value)).toLocaleString()
    },
    {
      key: 'customer_id',
      header: 'Customer ID',
      render: (value) => value ? (
        <span style={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>
          {String(value).slice(0, 8)}...
        </span>
      ) : '-'
    },
    {
      key: 'action',
      header: 'Action',
      render: (value) => (
        <span className={`status-pill status-${value}`} style={{ textTransform: 'capitalize' }}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'resource_type',
      header: 'Resource Type'
    },
    {
      key: 'ip_address',
      header: 'IP Address',
      render: (value) => (
        <span style={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
          {String(value || '-')}
        </span>
      )
    },
    {
      key: 'user_agent',
      header: 'User Agent',
      render: (value) => value ? (
        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
          {String(value).slice(0, 50)}...
        </span>
      ) : '-'
    },
    {
      key: 'details',
      header: 'Details',
      render: (value) => value ? (
        <details>
          <summary style={{ cursor: 'pointer', color: 'var(--primary-color)' }}>
            View
          </summary>
          <pre style={{ 
            fontSize: '0.75rem', 
            marginTop: '0.5rem', 
            padding: '0.5rem', 
            backgroundColor: 'var(--gray-50)', 
            borderRadius: 'var(--radius-sm)',
            overflow: 'auto',
            maxWidth: '300px'
          }}>
            {JSON.stringify(value, null, 2)}
          </pre>
        </details>
      ) : '-'
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Audit Logs</h1>
        <p className="page-subtitle">Track customer data access and modifications</p>
      </div>

      <div className="filters-section">
        <div className="form-group">
          <label className="form-label">Customer ID</label>
          <input
            type="text"
            className="form-input"
            placeholder="Customer UUID..."
            value={filters.customer_id || ''}
            onChange={(e) => handleFilterChange('customer_id', e.target.value || undefined)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Action</label>
          <select
            className="form-select"
            value={filters.action || ''}
            onChange={(e) => handleFilterChange('action', e.target.value || undefined)}
          >
            <option value="">All Actions</option>
            {AUDIT_ACTION_OPTIONS.map(action => (
              <option key={action} value={action}>{action}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">From Date</label>
          <input
            type="datetime-local"
            className="form-input"
            value={filters.from_date || ''}
            onChange={(e) => handleFilterChange('from_date', e.target.value || undefined)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">To Date</label>
          <input
            type="datetime-local"
            className="form-input"
            value={filters.to_date || ''}
            onChange={(e) => handleFilterChange('to_date', e.target.value || undefined)}
          />
        </div>

        <div className="form-group">
          <button
            className="btn btn-secondary"
            onClick={() => {
              setFilters({ page: 1, page_size: 20 })
              loadLogs({ page: 1, page_size: 20 })
            }}
          >
            Clear Filters
          </button>
        </div>
      </div>

      <DataTable
        data={logs}
        columns={columns}
        loading={loading}
        emptyMessage="No audit logs found"
      />

      <div className="pagination">
        <div className="pagination-info">
          Showing {logs.length} of {total} log entries
        </div>
        <div className="pagination-controls">
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => handleFilterChange('page', Math.max(1, (filters.page || 1) - 1))}
            disabled={!filters.page || filters.page <= 1}
          >
            Previous
          </button>
          <span style={{ padding: '0 1rem', color: 'var(--text-secondary)' }}>
            Page {filters.page || 1} of {totalPages}
          </span>
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => handleFilterChange('page', (filters.page || 1) + 1)}
            disabled={!filters.page || filters.page >= totalPages}
          >
            Next
          </button>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button 
            onClick={() => setToast(null)} 
            style={{ marginLeft: '1rem', background: 'none', border: 'none', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>
      )}
    </div>
  )
}
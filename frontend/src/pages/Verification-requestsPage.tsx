import { useState, useEffect } from 'react'
import { get_verification_requests } from '../api-client'
import type { VerificationRequestResponse, VerificationRequestListParams } from '../types'
import { VERIFICATION_REQUEST_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function VerificationRequestsPage() {
  const [requests, setRequests] = useState<VerificationRequestResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<VerificationRequestListParams>({
    page: 1,
    page_size: 20,
    sort_by: 'created_at',
    order: 'desc'
  })
  const [total, setTotal] = useState(0)

  const loadRequests = async (params: VerificationRequestListParams = {}) => {
    try {
      setLoading(true)
      setError(null)
      const response = await get_verification_requests({ ...filters, ...params })
      setRequests(response.verification_requests)
      setTotal(response.total)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRequests(filters)
  }, [filters])

  const handleFilterChange = (key: keyof VerificationRequestListParams, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }))
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A'
    return new Date(dateString).toLocaleDateString()
  }

  const columns: Column<VerificationRequestResponse>[] = [
    { 
      key: 'request_type', 
      header: 'Type',
      render: (type) => String(type).replace('_', ' ')
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (status) => (
        <span className={`status-badge status-${status}`}>
          {String(status)}
        </span>
      )
    },
    { 
      key: 'priority', 
      header: 'Priority',
      render: (priority) => (
        <span className={`priority-${priority}`}>
          {String(priority)}
        </span>
      )
    },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (date) => formatDate(String(date))
    },
    { 
      key: 'estimated_completion', 
      header: 'Est. Completion',
      render: (date) => formatDate(date as string | null)
    },
    { key: 'assigned_to', header: 'Assigned To' }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Verification Requests</h1>
        <p className="page-subtitle">Track document and profile verification requests</p>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value || undefined)}
          >
            <option value="">All statuses</option>
            {VERIFICATION_REQUEST_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Sort By</label>
          <select
            className="form-select"
            value={filters.sort_by || 'created_at'}
            onChange={(e) => handleFilterChange('sort_by', e.target.value)}
          >
            <option value="created_at">Created Date</option>
            <option value="updated_at">Updated Date</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Order</label>
          <select
            className="form-select"
            value={filters.order || 'desc'}
            onChange={(e) => handleFilterChange('order', e.target.value)}
          >
            <option value="asc">Ascending</option>
            <option value="desc">Descending</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">&nbsp;</label>
          <button
            className="btn btn-secondary"
            onClick={() => loadRequests()}
          >
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="error">
          {error}
        </div>
      )}

      {loading ? (
        <div className="loading">Loading verification requests...</div>
      ) : requests.length === 0 ? (
        <div className="empty-state">
          No verification requests found
        </div>
      ) : (
        <>
          <DataTable data={requests} columns={columns} />
          
          <div className="pagination">
            <div className="pagination-info">
              Showing {requests.length} of {total} verification requests
            </div>
            <div className="pagination-controls">
              <button
                className="btn btn-secondary btn-sm"
                disabled={filters.page === 1}
                onClick={() => handleFilterChange('page', (filters.page || 1) - 1)}
              >
                Previous
              </button>
              <span>Page {filters.page || 1}</span>
              <button
                className="btn btn-secondary btn-sm"
                disabled={requests.length < (filters.page_size || 20)}
                onClick={() => handleFilterChange('page', (filters.page || 1) + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
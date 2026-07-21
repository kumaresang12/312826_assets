import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_providers } from '../api-client'
import type { ProviderResponse, ProviderListParams } from '../types'
import { PROVIDER_STATUS_OPTIONS } from '../types'

function ProvidersPage() {
  const [providers, setProviders] = useState<ProviderResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<ProviderListParams>({ page: 1, page_size: 20 })

  const loadProviders = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await get_providers(filters)
      setProviders(response.items)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProviders()
  }, [filters])

  const columns: Column<ProviderResponse>[] = [
    {
      key: 'first_name',
      header: 'Name',
      render: (_, row) => `${row.first_name} ${row.last_name}`
    },
    { key: 'specialty', header: 'Specialty' },
    { key: 'license_number', header: 'License Number' },
    { key: 'phone', header: 'Phone' },
    { key: 'email', header: 'Email' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Providers</h1>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Specialty</label>
          <input
            type="text"
            className="form-input"
            placeholder="Filter by specialty"
            value={filters.specialty || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, specialty: e.target.value || undefined, page: 1 }))}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value || undefined, page: 1 }))}
          >
            <option value="">All</option>
            {PROVIDER_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="card">
          <div className="card-content" style={{ color: 'var(--danger-color)' }}>
            {error}
          </div>
        </div>
      )}

      <DataTable
        data={providers}
        columns={columns}
        loading={loading}
        emptyMessage="No providers found"
      />

      <div className="pagination">
        <button
          onClick={() => setFilters(prev => ({ ...prev, page: Math.max(1, (prev.page || 1) - 1) }))}
          disabled={!filters.page || filters.page <= 1}
        >
          Previous
        </button>
        <span>Page {filters.page || 1}</span>
        <button
          onClick={() => setFilters(prev => ({ ...prev, page: (prev.page || 1) + 1 }))}
          disabled={providers.length < (filters.page_size || 20)}
        >
          Next
        </button>
      </div>
    </div>
  )
}

export default ProvidersPage
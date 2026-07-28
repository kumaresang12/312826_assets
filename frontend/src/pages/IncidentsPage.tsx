import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_incidents } from '../api-client'
import type { IncidentResponse, IncidentListParams, Priority, IncidentStatus } from '../types'
import { PRIORITY_OPTIONS, INCIDENT_STATUS_OPTIONS } from '../types'

export default function IncidentsPage() {
  const navigate = useNavigate()
  const [incidents, setIncidents] = useState<IncidentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<IncidentListParams>({
    page: 1,
    page_size: 20
  })
  const [total, setTotal] = useState(0)

  const loadIncidents = async (params: IncidentListParams) => {
    try {
      setLoading(true)
      const response = await get_incidents(params)
      setIncidents(response.incidents)
      setTotal(response.total)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadIncidents(filters)
  }, [filters])

  const handleFilterChange = (key: keyof IncidentListParams, value: any) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: 1
    }))
  }

  const handleMultiSelectChange = (key: 'priority' | 'status', value: string, checked: boolean) => {
    setFilters(prev => {
      const current = prev[key] || []
      const updated = checked
        ? [...current, value as any]
        : current.filter(item => item !== value)
      return {
        ...prev,
        [key]: updated.length > 0 ? updated : undefined,
        page: 1
      }
    })
  }

  const columns: Column<IncidentResponse>[] = [
    {
      key: 'incident_number',
      header: 'Number'
    },
    {
      key: 'short_description',
      header: 'Description'
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (value) => (
        <span className={`badge badge-priority-${String(value).toLowerCase()}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`badge badge-status-${String(value)}`}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    {
      key: 'occurrence_count',
      header: 'Occurrences'
    },
    {
      key: 'category',
      header: 'Category',
      render: (value) => String(value || 'N/A')
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    }
  ]

  if (loading && incidents.length === 0) {
    return <div className="loading">Loading incidents...</div>
  }

  return (
    <div>
      {error && (
        <div className="error">
          Error loading incidents: {error}
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Incidents</h2>
        </div>
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Priority</label>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {PRIORITY_OPTIONS.map(priority => (
                  <label key={priority} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <input
                      type="checkbox"
                      checked={filters.priority?.includes(priority) || false}
                      onChange={(e) => handleMultiSelectChange('priority', priority, e.target.checked)}
                    />
                    <span className={`badge badge-priority-${priority.toLowerCase()}`}>
                      {priority}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="filter-group">
              <label className="filter-label">Status</label>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {INCIDENT_STATUS_OPTIONS.map(status => (
                  <label key={status} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <input
                      type="checkbox"
                      checked={filters.status?.includes(status) || false}
                      onChange={(e) => handleMultiSelectChange('status', status, e.target.checked)}
                    />
                    <span className={`badge badge-status-${status}`}>
                      {status.replace('_', ' ')}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <DataTable
            data={incidents}
            columns={columns}
            onRowClick={(incident) => navigate(`/incidents/${incident.id}`)}
          />

          <div className="pagination">
            <div className="pagination-info">
              Showing {((filters.page || 1) - 1) * (filters.page_size || 20) + 1} to{' '}
              {Math.min((filters.page || 1) * (filters.page_size || 20), total)} of {total} results
            </div>
            <div className="pagination-controls">
              <button
                className="btn btn-secondary"
                onClick={() => handleFilterChange('page', (filters.page || 1) - 1)}
                disabled={filters.page === 1}
              >
                Previous
              </button>
              <span style={{ padding: '0.5rem 1rem' }}>
                Page {filters.page || 1} of {Math.ceil(total / (filters.page_size || 20))}
              </span>
              <button
                className="btn btn-secondary"
                onClick={() => handleFilterChange('page', (filters.page || 1) + 1)}
                disabled={filters.page === Math.ceil(total / (filters.page_size || 20))}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_verification_logs } from '../api-client'
import type { VerificationLogResponse, VerificationLogListParams, EventType } from '../types'
import { EVENT_TYPE_OPTIONS } from '../types'

export default function VerificationLogsPage() {
  const [logs, setLogs] = useState<VerificationLogResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<VerificationLogListParams>({})

  useEffect(() => {
    loadLogs()
  }, [filters])

  const loadLogs = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await get_verification_logs(filters)
      setLogs(response.logs)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleEventTypeChange = (eventType: EventType, checked: boolean) => {
    const current = filters.event_type || []
    const updated = checked 
      ? [...current, eventType]
      : current.filter(t => t !== eventType)
    
    setFilters({ 
      ...filters, 
      event_type: updated.length > 0 ? updated : undefined 
    })
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  const columns: Column<VerificationLogResponse>[] = [
    { key: 'customer_id', header: 'Customer ID' },
    { key: 'event_type', header: 'Event Type' },
    { key: 'ip_address', header: 'IP Address' },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => formatDate(String(value))
    }
  ]

  if (loading) {
    return <div className="loading">Loading verification logs...</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Verification Logs</h1>
      </div>

      {error && (
        <div className="error-message">
          {error}
          <button onClick={() => setError(null)} style={{ float: 'right' }}>×</button>
        </div>
      )}

      <div className="filters">
        <div className="filter-grid">
          <div className="form-group">
            <label className="form-label">Customer ID</label>
            <input
              type="text"
              className="form-input"
              placeholder="Enter customer ID..."
              value={filters.customer_id || ''}
              onChange={(e) => setFilters({ ...filters, customer_id: e.target.value || undefined })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Event Types</label>
            <div className="checkbox-group">
              {EVENT_TYPE_OPTIONS.map(eventType => (
                <div key={eventType} className="checkbox-item">
                  <input
                    type="checkbox"
                    id={eventType}
                    checked={filters.event_type?.includes(eventType) || false}
                    onChange={(e) => handleEventTypeChange(eventType, e.target.checked)}
                  />
                  <label htmlFor={eventType}>{eventType.replace('_', ' ')}</label>
                </div>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">&nbsp;</label>
            <button 
              className="btn btn-secondary"
              onClick={loadLogs}
            >
              Refresh
            </button>
          </div>
        </div>
      </div>

      {logs.length === 0 ? (
        <div className="empty-state">
          No verification logs found.
        </div>
      ) : (
        <DataTable data={logs} columns={columns} />
      )}
    </div>
  )
}
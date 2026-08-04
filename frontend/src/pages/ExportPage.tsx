import { useState } from 'react'
import { export_calculation_history } from '../api-client'
import type { CalculationHistoryParams, Operator } from '../types'
import { OPERATOR_OPTIONS } from '../types'

export default function ExportPage() {
  const [filters, setFilters] = useState<Partial<CalculationHistoryParams>>({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleExport = async () => {
    setLoading(true)
    setError(null)
    setSuccess(false)
    
    try {
      const csv = await export_calculation_history(filters)
      const blob = new Blob([csv], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'calculation_history.csv'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      setSuccess(true)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Export History</h1>
        <p className="page-subtitle">Export calculation history to CSV file</p>
      </div>

      {error && <div className="error-state">{error}</div>}
      {success && <div className="toast success">Export completed successfully!</div>}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Export Filters</h2>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
          <div className="form-group">
            <label className="form-label">Operator</label>
            <select
              className="form-select"
              value={filters.operator || ''}
              onChange={(e) => setFilters({ 
                ...filters, 
                operator: e.target.value ? e.target.value as Operator : undefined
              })}
            >
              <option value="">All</option>
              {OPERATOR_OPTIONS.map(op => (
                <option key={op} value={op}>{op}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">From Date</label>
            <input
              type="date"
              className="form-input"
              value={filters.date_from || ''}
              onChange={(e) => setFilters({ 
                ...filters, 
                date_from: e.target.value || undefined
              })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">To Date</label>
            <input
              type="date"
              className="form-input"
              value={filters.date_to || ''}
              onChange={(e) => setFilters({ 
                ...filters, 
                date_to: e.target.value || undefined
              })}
            />
          </div>
        </div>

        <div style={{ textAlign: 'center' }}>
          <button
            className="btn btn-success"
            onClick={handleExport}
            disabled={loading}
          >
            {loading ? <span className="spinner"></span> : 'Export to CSV'}
          </button>
        </div>
      </div>
    </div>
  )
}
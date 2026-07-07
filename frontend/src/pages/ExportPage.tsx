import React, { useState } from 'react'
import { export_attendance } from '../api-client'
import type { ExportParams } from '../types'

export default function ExportPage() {
  const [filters, setFilters] = useState<ExportParams>({
    date_from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    date_to: new Date().toISOString().split('T')[0],
    class_section: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  React.useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleExport = async () => {
    if (!filters.date_from || !filters.date_to) {
      setError('Please select both start and end dates')
      return
    }

    setLoading(true)
    setError(null)
    
    try {
      const params = {
        date_from: filters.date_from,
        date_to: filters.date_to,
        ...(filters.class_section && { class_section: filters.class_section })
      }
      
      const blob = await export_attendance(params)
      
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `attendance-${filters.date_from}-to-${filters.date_to}.csv`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
      
      setToast('Attendance data exported successfully!')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Export Data</h1>
        <p className="page-subtitle">Download attendance records as CSV</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Export Attendance Data</h2>
        </div>
        
        <div className="card-content">
          <div className="form-grid">
            <div className="filters">
              <div className="input-group">
                <label className="label">From Date *</label>
                <input 
                  type="date"
                  className="input"
                  value={filters.date_from}
                  onChange={(e) => setFilters(prev => ({ ...prev, date_from: e.target.value }))}
                  required
                />
              </div>
              
              <div className="input-group">
                <label className="label">To Date *</label>
                <input 
                  type="date"
                  className="input"
                  value={filters.date_to}
                  onChange={(e) => setFilters(prev => ({ ...prev, date_to: e.target.value }))}
                  required
                />
              </div>
              
              <div className="input-group">
                <label className="label">Class (Optional)</label>
                <select 
                  className="select"
                  value={filters.class_section}
                  onChange={(e) => setFilters(prev => ({ ...prev, class_section: e.target.value }))}
                >
                  <option value="">All Classes</option>
                  <option value="1A">1A</option>
                  <option value="1B">1B</option>
                  <option value="2A">2A</option>
                  <option value="2B">2B</option>
                </select>
              </div>
            </div>

            {error && <div className="error">{error}</div>}

            <div style={{ marginTop: '2rem' }}>
              <button 
                className="btn btn-primary"
                onClick={handleExport}
                disabled={loading}
              >
                {loading ? 'Exporting...' : 'Export CSV'}
              </button>
            </div>

            <div style={{ marginTop: '1rem', padding: '1rem', background: 'var(--bg-secondary)', borderRadius: 'var(--radius)' }}>
              <h3 style={{ marginBottom: '0.5rem' }}>Export Information</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', lineHeight: '1.4' }}>
                The exported CSV file will contain the following columns:
              </p>
              <ul style={{ marginTop: '0.5rem', paddingLeft: '1.5rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                <li>Student Name</li>
                <li>Student ID</li>
                <li>Class Section</li>
                <li>Attendance Date</li>
                <li>Status (Present/Absent/Late)</li>
                <li>Notes</li>
                <li>Marked By</li>
                <li>Marked At</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  )
}
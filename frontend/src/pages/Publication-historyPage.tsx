import { useState, useEffect } from 'react'
import { get_publication_history_report } from '../api-client'
import type { PublicationReport, PublicationHistoryParams } from '../types'

export default function PublicationHistoryPage() {
  const [report, setReport] = useState<PublicationReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [generating, setGenerating] = useState(false)
  
  const [filters, setFilters] = useState<PublicationHistoryParams>({
    start_date: '',
    end_date: ''
  })

  useEffect(() => {
    const loadReport = async () => {
      try {
        setLoading(true)
        const data = await get_publication_history_report(filters)
        setReport(data)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadReport()
  }, [])

  const handleGenerateReport = async () => {
    try {
      setGenerating(true)
      const data = await get_publication_history_report(filters)
      setReport(data)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setGenerating(false)
    }
  }

  const exportToExcel = () => {
    if (!report?.details.length) return
    
    const headers = ['Date', 'Uploads', 'Students Notified', 'Validation Errors']
    const csvContent = [
      headers.join(','),
      ...report.details.map(detail => [
        detail.date || '',
        detail.uploads || 0,
        detail.students_notified || 0,
        detail.validation_errors || 0
      ].join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `publication_report_${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Publication History Report</h1>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Report Filters</h2>
        </div>
        
        <div className="filters">
          <div className="form-group">
            <label className="form-label">Start Date</label>
            <input
              type="date"
              className="form-input"
              value={filters.start_date || ''}
              onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">End Date</label>
            <input
              type="date"
              className="form-input"
              value={filters.end_date || ''}
              onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
            />
          </div>

          <button 
            className="btn btn-primary"
            onClick={handleGenerateReport}
            disabled={generating}
          >
            {generating ? 'Generating...' : 'Generate Report'}
          </button>
        </div>
      </div>

      {loading && (
        <div className="loading">
          <div className="spinner"></div>
        </div>
      )}

      {error && (
        <div className="card">
          <p style={{ color: 'var(--color-danger)' }}>Error: {error}</p>
        </div>
      )}

      {report && !loading && (
        <>
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Report Summary</h2>
              <button className="btn btn-secondary" onClick={exportToExcel}>
                Export Report
              </button>
            </div>
            
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-value">{report.summary.total_publications || 0}</div>
                <div className="stat-label">Total Publications</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{report.summary.total_students_affected || 0}</div>
                <div className="stat-label">Students Affected</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{report.summary.total_results_published || 0}</div>
                <div className="stat-label">Results Published</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{report.summary.avg_validation_time?.toFixed(2) || 'N/A'}</div>
                <div className="stat-label">Avg Validation Time (min)</div>
              </div>
            </div>

            <div style={{ marginTop: '1rem' }}>
              <p><strong>Period:</strong> {report.period.start_date} to {report.period.end_date}</p>
            </div>
          </div>

          {report.details && report.details.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Daily Breakdown</h2>
              </div>
              
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Uploads</th>
                    <th>Students Notified</th>
                    <th>Validation Errors</th>
                  </tr>
                </thead>
                <tbody>
                  {report.details.map((detail, index) => (
                    <tr key={index}>
                      <td>{detail.date ? new Date(detail.date).toLocaleDateString() : 'N/A'}</td>
                      <td>{detail.uploads || 0}</td>
                      <td>{detail.students_notified || 0}</td>
                      <td>
                        <span className={`badge ${(detail.validation_errors || 0) > 0 ? 'badge-warning' : 'badge-success'}`}>
                          {detail.validation_errors || 0}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  )
}
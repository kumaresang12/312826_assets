import { useState, useEffect } from 'react'
import { get_reports, generate_report, delete_report, download_report } from '../api-client'
import type { ReportResponse, ReportRequest, ReportListParams } from '../types'
import { REPORT_CATEGORY_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function ReportsPage() {
  const [reports, setReports] = useState<ReportResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<ReportListParams>({})
  const [downloading, setDownloading] = useState<string | null>(null)

  const [createForm, setCreateForm] = useState<ReportRequest>({
    name: '',
    category: 'system',
    date_range_start: '',
    date_range_end: '',
    filters: {}
  })

  useEffect(() => {
    loadReports()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadReports = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await get_reports(filters)
      setReports(data.reports)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateReport = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newReport = await generate_report(createForm)
      setReports([newReport, ...reports])
      setShowCreateModal(false)
      setCreateForm({
        name: '',
        category: 'system',
        date_range_start: '',
        date_range_end: '',
        filters: {}
      })
      setToast('Report generation started')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDeleteReport = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this report?')) return
    try {
      await delete_report(id)
      setReports(reports.filter(r => r.id !== id))
      setToast('Report deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDownload = async (id: string, format: 'csv' | 'pdf' | 'xlsx' = 'csv') => {
    try {
      setDownloading(id)
      const blob = await download_report(id, { format })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `report.${format}`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setDownloading(null)
    }
  }

  const columns: Column<ReportResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'category',
      header: 'Category',
      render: (value) => (
        <span className={`badge badge-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`badge badge-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'date_range_start',
      header: 'Date Range',
      render: (_, report) => 
        `${new Date(report.date_range_start).toLocaleDateString()} - ${new Date(report.date_range_end).toLocaleDateString()}`
    },
    {
      key: 'file_size_bytes',
      header: 'File Size',
      render: (value) => value ? `${(Number(value) / 1024 / 1024).toFixed(1)} MB` : 'N/A'
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, report) => (
        <div className="actions">
          {report.status === 'completed' && (
            <button
              className="btn btn-secondary btn-small"
              onClick={() => handleDownload(report.id)}
              disabled={downloading === report.id}
            >
              {downloading === report.id ? 'Downloading...' : 'Download'}
            </button>
          )}
          <button
            className="btn btn-secondary btn-small"
            onClick={() => handleDeleteReport(report.id)}
          >
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Reports</h2>
          <button
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + Generate Report
          </button>
        </div>

        <div className="filters">
          <div className="filter-group">
            <label className="form-label">Category</label>
            <select
              className="form-select"
              value={filters.category || ''}
              onChange={(e) => setFilters({ ...filters, category: e.target.value as any })}
            >
              <option value="">All Categories</option>
              {REPORT_CATEGORY_OPTIONS.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="loading">Loading reports...</div>
        ) : error ? (
          <p style={{ color: 'var(--error)' }}>{error}</p>
        ) : (
          <DataTable data={reports} columns={columns} />
        )}
      </div>

      {showCreateModal && (
        <div className="modal" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Generate New Report</h3>
              <button
                className="modal-close"
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreateReport}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select
                  className="form-select"
                  required
                  value={createForm.category}
                  onChange={(e) => setCreateForm({ ...createForm, category: e.target.value as any })}
                >
                  {REPORT_CATEGORY_OPTIONS.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Start Date *</label>
                <input
                  type="date"
                  className="form-input"
                  required
                  value={createForm.date_range_start}
                  onChange={(e) => setCreateForm({ ...createForm, date_range_start: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">End Date *</label>
                <input
                  type="date"
                  className="form-input"
                  required
                  value={createForm.date_range_end}
                  onChange={(e) => setCreateForm({ ...createForm, date_range_end: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Filters (JSON)</label>
                <textarea
                  className="form-input"
                  rows={3}
                  placeholder="{}"
                  value={JSON.stringify(createForm.filters, null, 2)}
                  onChange={(e) => {
                    try {
                      const parsed = JSON.parse(e.target.value)
                      setCreateForm({ ...createForm, filters: parsed })
                    } catch {
                      // Invalid JSON, keep current state
                    }
                  }}
                />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Generate Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') || toast.includes('started') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </>
  )
}
import React, { useState, useEffect } from 'react'
import type { ClassResponse, ExportRequest } from '../types'
import { get_classes, export_attendance_report } from '../api-client'

export default function ExportPage() {
  const [classes, setClasses] = useState<ClassResponse[]>([])
  const [form, setForm] = useState<ExportRequest>({
    format: 'pdf',
    class_id: '',
    date_from: '',
    date_to: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const loadClasses = async () => {
    try {
      const data = await get_classes()
      setClasses(data)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  useEffect(() => {
    loadClasses()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleExport = async (format: 'pdf' | 'excel') => {
    if (!form.date_from || !form.date_to) {
      setToast('Please select start and end dates')
      return
    }

    try {
      setLoading(true)
      setError(null)
      const exportData = {
        ...form,
        format,
        class_id: form.class_id || undefined,
      }
      
      const response = await export_attendance_report(exportData)
      
      // Trigger download
      const link = document.createElement('a')
      link.href = response.download_url
      link.download = response.filename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      
      setToast(`${format.toUpperCase()} report exported successfully`)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Export Reports</h1>
        <p className="page-subtitle">Download attendance reports in PDF or Excel format</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Export Settings</h2>
        </div>
        
        <div style={{ maxWidth: '600px' }}>
          <div className="form-group">
            <label className="form-label">Class</label>
            <select
              className="form-select"
              value={form.class_id}
              onChange={(e) => setForm({ ...form, class_id: e.target.value })}
            >
              <option value="">All Classes</option>
              {classes.map(cls => (
                <option key={cls.id} value={cls.id}>
                  {cls.name} ({cls.grade}-{cls.section})
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">From Date *</label>
              <input
                type="date"
                className="form-input"
                value={form.date_from}
                onChange={(e) => setForm({ ...form, date_from: e.target.value })}
                max={form.date_to || undefined}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">To Date *</label>
              <input
                type="date"
                className="form-input"
                value={form.date_to}
                onChange={(e) => setForm({ ...form, date_to: e.target.value })}
                min={form.date_from || undefined}
                max={new Date().toISOString().split('T')[0]}
                required
              />
            </div>
          </div>

          {error && (
            <div style={{ color: 'var(--error-color)', margin: '1rem 0' }}>
              {error}
            </div>
          )}

          <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
            <button
              className="button button-primary"
              onClick={() => handleExport('pdf')}
              disabled={loading}
            >
              {loading ? 'Exporting...' : 'Export PDF'}
            </button>
            <button
              className="button button-success"
              onClick={() => handleExport('excel')}
              disabled={loading}
            >
              {loading ? 'Exporting...' : 'Export Excel'}
            </button>
          </div>

          <div style={{ marginTop: '2rem', padding: '1rem', background: 'var(--gray-100)', borderRadius: 'var(--border-radius)' }}>
            <h4 style={{ marginBottom: '0.5rem' }}>Export Information:</h4>
            <ul style={{ paddingLeft: '1.5rem', color: 'var(--gray-600)' }}>
              <li>PDF format is ideal for viewing and printing reports</li>
              <li>Excel format allows for further analysis and data manipulation</li>
              <li>Reports include attendance statistics, class summaries, and student details</li>
              <li>Date range is required for generating accurate reports</li>
            </ul>
          </div>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}
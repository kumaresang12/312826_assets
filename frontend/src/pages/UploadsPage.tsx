import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_upload_history, upload_results_file } from '../api-client'
import DataTable from '../components/DataTable'
import type { Upload, UploadsList, UploadHistoryParams } from '../types'
import type { Column } from '../components/DataTable'

export default function UploadsPage() {
  const navigate = useNavigate()
  const [uploads, setUploads] = useState<UploadsList | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadForm, setUploadForm] = useState({
    file: null as File | null,
    semester: '',
    academic_year: ''
  })
  
  const [filters, setFilters] = useState<UploadHistoryParams>({
    status: undefined,
    page: 1,
    page_size: 20
  })

  useEffect(() => {
    const loadUploads = async () => {
      try {
        setLoading(true)
        const data = await get_upload_history(filters)
        setUploads(data)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadUploads()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof UploadHistoryParams, value: string | number | undefined) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: key === 'page' ? Number(value) : 1
    }))
  }

  const handleViewDetails = (upload: Upload) => {
    navigate(`/admin/uploads/${upload.id}`)
  }

  const handleFileUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!uploadForm.file) return

    try {
      setUploading(true)
      const formData = new FormData()
      formData.append('file', uploadForm.file)
      formData.append('semester', uploadForm.semester)
      formData.append('academic_year', uploadForm.academic_year)

      const result = await upload_results_file(formData)
      setToast(`Upload ${result.status}: ${result.message}`)
      setShowUploadModal(false)
      setUploadForm({ file: null, semester: '', academic_year: '' })
      
      // Refresh the uploads list
      handleFilterChange('page', filters.page || 1)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setUploading(false)
    }
  }

  const columns: Column<Upload>[] = [
    { 
      key: 'filename', 
      header: 'Filename',
      render: (value, upload) => (
        <a 
          href="#" 
          onClick={(e) => { e.preventDefault(); /* Download original file logic */ }}
          style={{ color: 'var(--color-primary)' }}
        >
          {String(value)}
        </a>
      )
    },
    { key: 'semester', header: 'Semester' },
    { key: 'academic_year', header: 'Academic Year' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`badge upload-${value}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'uploaded_by', header: 'Uploaded By' },
    { 
      key: 'total_records', 
      header: 'Total Records',
      render: (value) => value ? String(value) : 'N/A'
    },
    { 
      key: 'error_count', 
      header: 'Errors',
      render: (value) => value ? String(value) : '0'
    },
    {
      key: 'created_at',
      header: 'Created At',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, upload) => (
        <button 
          className="btn btn-secondary" 
          style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
          onClick={() => handleViewDetails(upload)}
        >
          Details
        </button>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Upload Management</h1>
        <button 
          className="btn btn-primary"
          onClick={() => setShowUploadModal(true)}
        >
          Upload Results
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value || undefined)}
          >
            <option value="">All Status</option>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="scheduled">Scheduled</option>
            <option value="failed">Failed</option>
          </select>
        </div>
      </div>

      <DataTable
        data={uploads?.items || []}
        columns={columns}
        loading={loading}
        emptyMessage="No uploads found."
      />

      {uploads && uploads.total_pages && uploads.total_pages > 1 && (
        <div className="pagination">
          <button 
            onClick={() => handleFilterChange('page', Math.max(1, (filters.page || 1) - 1))}
            disabled={filters.page === 1}
          >
            Previous
          </button>
          
          <span>Page {filters.page} of {uploads.total_pages}</span>
          
          <button 
            onClick={() => handleFilterChange('page', Math.min(uploads.total_pages || 1, (filters.page || 1) + 1))}
            disabled={filters.page === uploads.total_pages}
          >
            Next
          </button>
        </div>
      )}

      {showUploadModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Upload Results File</h2>
              <button 
                className="modal-close"
                onClick={() => setShowUploadModal(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleFileUpload}>
              <div className="form-group">
                <label className="form-label">File *</label>
                <input
                  type="file"
                  className="form-input"
                  accept=".csv,.xlsx,.xls"
                  onChange={(e) => setUploadForm({ ...uploadForm, file: e.target.files?.[0] || null })}
                  required
                />
                <small style={{ color: 'var(--color-gray-500)' }}>
                  Supported formats: CSV, Excel
                </small>
              </div>

              <div className="form-group">
                <label className="form-label">Semester *</label>
                <select
                  className="form-select"
                  value={uploadForm.semester}
                  onChange={(e) => setUploadForm({ ...uploadForm, semester: e.target.value })}
                  required
                >
                  <option value="">Select Semester</option>
                  <option value="Fall">Fall</option>
                  <option value="Spring">Spring</option>
                  <option value="Summer">Summer</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Academic Year *</label>
                <select
                  className="form-select"
                  value={uploadForm.academic_year}
                  onChange={(e) => setUploadForm({ ...uploadForm, academic_year: e.target.value })}
                  required
                >
                  <option value="">Select Academic Year</option>
                  <option value="2023">2023</option>
                  <option value="2024">2024</option>
                  <option value="2025">2025</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowUploadModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={uploading}
                >
                  {uploading ? 'Uploading...' : 'Upload File'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'error' : ''}`}>
          {toast}
        </div>
      )}

      {error && (
        <div className="card">
          <p style={{ color: 'var(--color-danger)' }}>Error: {error}</p>
        </div>
      )}
    </div>
  )
}
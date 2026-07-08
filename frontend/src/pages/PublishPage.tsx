import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { get_upload_detail, publish_upload } from '../api-client'
import type { Upload, PublishRequest } from '../types'

export default function PublishPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const uploadId = searchParams.get('id')
  
  const [upload, setUpload] = useState<Upload | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [publishing, setPublishing] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  
  const [publishForm, setPublishForm] = useState<PublishRequest>({
    publish_type: 'immediate',
    notify_students: true
  })

  useEffect(() => {
    if (!uploadId) {
      navigate('/admin/uploads')
      return
    }

    const loadUpload = async () => {
      try {
        const data = await get_upload_detail(uploadId)
        setUpload(data)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadUpload()
  }, [uploadId, navigate])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!upload) return

    try {
      setPublishing(true)
      const updatedUpload = await publish_upload(upload.id, publishForm)
      setUpload(updatedUpload)
      setToast('Upload published successfully')
      
      setTimeout(() => {
        navigate('/admin/uploads')
      }, 2000)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setPublishing(false)
    }
  }

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    )
  }

  if (error || !upload) {
    return (
      <div className="page-header">
        <h1 className="page-title">Publish Upload</h1>
        <div className="card">
          <p style={{ color: 'var(--color-danger)' }}>
            {error || 'Upload not found'}
          </p>
          <button 
            className="btn btn-secondary"
            onClick={() => navigate('/admin/uploads')}
          >
            Back to Uploads
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Publish Upload</h1>
        <button 
          className="btn btn-secondary"
          onClick={() => navigate('/admin/uploads')}
        >
          Back to Uploads
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Upload Details</h2>
        </div>
        <div>
          <p><strong>Filename:</strong> {upload.filename}</p>
          <p><strong>Semester:</strong> {upload.semester}</p>
          <p><strong>Academic Year:</strong> {upload.academic_year}</p>
          <p><strong>Status:</strong> 
            <span className={`badge upload-${upload.status}`} style={{ marginLeft: '0.5rem' }}>
              {upload.status}
            </span>
          </p>
          <p><strong>Total Records:</strong> {upload.total_records || 'N/A'}</p>
          <p><strong>Valid Records:</strong> {upload.valid_records || 'N/A'}</p>
          <p><strong>Errors:</strong> {upload.error_count || 0}</p>
        </div>
      </div>

      {upload.status === 'valid' && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Publish Options</h2>
          </div>
          
          <form onSubmit={handlePublish}>
            <div className="form-group">
              <label className="form-label">Publish Type *</label>
              <div>
                <label style={{ display: 'flex', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <input
                    type="radio"
                    name="publish_type"
                    value="immediate"
                    checked={publishForm.publish_type === 'immediate'}
                    onChange={(e) => setPublishForm({ ...publishForm, publish_type: 'immediate' })}
                    style={{ marginRight: '0.5rem' }}
                  />
                  Publish Immediately
                </label>
                <label style={{ display: 'flex', alignItems: 'center' }}>
                  <input
                    type="radio"
                    name="publish_type"
                    value="scheduled"
                    checked={publishForm.publish_type === 'scheduled'}
                    onChange={(e) => setPublishForm({ ...publishForm, publish_type: 'scheduled' })}
                    style={{ marginRight: '0.5rem' }}
                  />
                  Schedule for Later
                </label>
              </div>
            </div>

            {publishForm.publish_type === 'scheduled' && (
              <div className="form-group">
                <label className="form-label">Scheduled Date & Time *</label>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={publishForm.scheduled_at || ''}
                  onChange={(e) => setPublishForm({ ...publishForm, scheduled_at: e.target.value })}
                  required
                />
              </div>
            )}

            <div className="form-group">
              <label style={{ display: 'flex', alignItems: 'center' }}>
                <input
                  type="checkbox"
                  checked={publishForm.notify_students}
                  onChange={(e) => setPublishForm({ ...publishForm, notify_students: e.target.checked })}
                  style={{ marginRight: '0.5rem' }}
                />
                Notify Students
              </label>
            </div>

            <button 
              type="submit" 
              className="btn btn-success"
              disabled={publishing}
            >
              {publishing ? 'Publishing...' : 
               publishForm.publish_type === 'immediate' ? 'Publish Now' : 'Schedule Publish'}
            </button>
          </form>
        </div>
      )}

      {upload.validation_errors && upload.validation_errors.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Validation Errors ({upload.validation_errors.length})</h2>
          </div>
          <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Row</th>
                  <th>Field</th>
                  <th>Error</th>
                </tr>
              </thead>
              <tbody>
                {upload.validation_errors.map((error, index) => (
                  <tr key={index}>
                    <td>{error.row || 'N/A'}</td>
                    <td>{error.field || 'N/A'}</td>
                    <td>{error.error || 'N/A'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'error' : ''}`}>
          {toast}
        </div>
      )}
    </div>
  )
}
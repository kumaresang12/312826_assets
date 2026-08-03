import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_application, submit_application } from '../api-client'
import type { ApplicationResponse } from '../types'

export default function SubmitPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [application, setApplication] = useState<ApplicationResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const loadApplication = async () => {
    if (!id) return
    
    setLoading(true)
    try {
      const data = await get_application(id)
      setApplication(data)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadApplication()
  }, [id])

  const handleSubmit = async () => {
    if (!id || !application) return
    
    setSubmitting(true)
    try {
      await submit_application(id)
      setToast('Application submitted successfully')
      setTimeout(() => navigate('/applications'), 2000)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  if (loading) {
    return <div className="loading">Loading application...</div>
  }

  if (!application) {
    return (
      <div className="empty-state">
        <h3>Application Not Found</h3>
        <p>The requested application could not be found.</p>
        <button className="btn btn-primary" onClick={() => navigate('/applications')}>
          Back to Applications
        </button>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Submit Application</h1>
        <button className="btn btn-secondary" onClick={() => navigate('/applications')}>
          Back
        </button>
      </div>
      
      {toast && <div className={`toast ${toast.includes('successfully') ? '' : 'error'}`}>{toast}</div>}
      
      <div className="card">
        <h2 className="card-title">Application Summary</h2>
        
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
            <div>
              <strong>Status:</strong>
              <span className={`status-pill status-${application.status}`} style={{ marginLeft: '0.5rem' }}>
                {application.status.replace('_', ' ').toUpperCase()}
              </span>
            </div>
            <div>
              <strong>Created:</strong> {new Date(application.created_at).toLocaleDateString()}
            </div>
            {application.submitted_at && (
              <div>
                <strong>Submitted:</strong> {new Date(application.submitted_at).toLocaleDateString()}
              </div>
            )}
          </div>
        </div>
        
        <div style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ marginBottom: '0.5rem' }}>Personal Statement</h3>
          <div style={{ 
            background: 'var(--secondary)', 
            padding: '1rem', 
            borderRadius: '6px', 
            whiteSpace: 'pre-wrap' 
          }}>
            {application.personal_statement}
          </div>
        </div>
        
        {application.additional_information && (
          <div style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ marginBottom: '0.5rem' }}>Additional Information</h3>
            <div style={{ 
              background: 'var(--secondary)', 
              padding: '1rem', 
              borderRadius: '6px', 
              whiteSpace: 'pre-wrap' 
            }}>
              {application.additional_information}
            </div>
          </div>
        )}
        
        {application.status === 'draft' && (
          <div style={{ 
            background: '#fef3c7', 
            border: '1px solid #f59e0b', 
            borderRadius: '6px', 
            padding: '1rem',
            marginBottom: '1.5rem'
          }}>
            <strong>Important:</strong> Once you submit this application, you will not be able to make changes. 
            Please review all information carefully before submitting.
          </div>
        )}
        
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
          <button 
            className="btn btn-secondary" 
            onClick={() => navigate('/applications')}
          >
            Cancel
          </button>
          
          {application.status === 'draft' && (
            <button 
              className="btn btn-primary" 
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? 'Submitting...' : 'Submit Application'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_admin_application, make_application_decision } from '../api-client'
import type { AdminApplicationResponse, ApplicationDecisionRequest } from '../types'
import { DECISION_OPTIONS } from '../types'

export default function DecisionPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [application, setApplication] = useState<AdminApplicationResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState<ApplicationDecisionRequest>({
    decision: 'approved',
    notes: ''
  })
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const loadApplication = async () => {
    if (!id) return
    
    setLoading(true)
    try {
      const data = await get_admin_application(id)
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

  const handleDecision = (decision: 'approved' | 'rejected') => {
    setForm({ decision, notes: '' })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return
    
    setSubmitting(true)
    try {
      await make_application_decision(id, {
        decision: form.decision,
        notes: form.notes || null
      })
      setToast('Decision recorded successfully')
      setShowModal(false)
      loadApplication()
      setTimeout(() => navigate('/admin/applications'), 2000)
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
        <button className="btn btn-primary" onClick={() => navigate('/admin/applications')}>
          Back to Applications
        </button>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Application Review</h1>
        <button className="btn btn-secondary" onClick={() => navigate('/admin/applications')}>
          Back
        </button>
      </div>
      
      {toast && <div className={`toast ${toast.includes('successfully') ? '' : 'error'}`}>{toast}</div>}
      
      <div className="card">
        <h2 className="card-title">Student Information</h2>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
          <div>
            <strong>Name:</strong> {application.student_name}
          </div>
          <div>
            <strong>Email:</strong> {application.student_email}
          </div>
          <div>
            <strong>Status:</strong>
            <span className={`status-pill status-${application.status}`} style={{ marginLeft: '0.5rem' }}>
              {application.status.replace('_', ' ').toUpperCase()}
            </span>
          </div>
          <div>
            <strong>Submitted:</strong> {application.submitted_at ? new Date(application.submitted_at).toLocaleDateString() : 'Not submitted'}
          </div>
        </div>
      </div>
      
      <div className="card">
        <h2 className="card-title">Program Selection</h2>
        
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{ marginBottom: '1rem' }}>
            <strong>Primary Program:</strong> {application.primary_program_name}
          </div>
          {application.secondary_program_name && (
            <div>
              <strong>Secondary Program:</strong> {application.secondary_program_name}
            </div>
          )}
        </div>
      </div>
      
      <div className="card">
        <h2 className="card-title">Personal Statement</h2>
        
        <div style={{ 
          background: 'var(--secondary)', 
          padding: '1rem', 
          borderRadius: '6px', 
          whiteSpace: 'pre-wrap',
          marginBottom: '1.5rem'
        }}>
          {application.personal_statement}
        </div>
        
        {application.additional_information && (
          <>
            <h3 style={{ marginBottom: '0.5rem' }}>Additional Information</h3>
            <div style={{ 
              background: 'var(--secondary)', 
              padding: '1rem', 
              borderRadius: '6px', 
              whiteSpace: 'pre-wrap'
            }}>
              {application.additional_information}
            </div>
          </>
        )}
      </div>
      
      {application.decision_notes && (
        <div className="card">
          <h2 className="card-title">Decision Notes</h2>
          <div style={{ 
            background: 'var(--secondary)', 
            padding: '1rem', 
            borderRadius: '6px', 
            whiteSpace: 'pre-wrap'
          }}>
            {application.decision_notes}
          </div>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
            Decision made on: {application.decision_date ? new Date(application.decision_date).toLocaleDateString() : 'Unknown'}
          </p>
        </div>
      )}
      
      {application.status === 'submitted' && (
        <div className="card">
          <h2 className="card-title">Make Decision</h2>
          
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
            <button 
              className="btn btn-success" 
              onClick={() => handleDecision('approved')}
            >
              Approve Application
            </button>
            <button 
              className="btn btn-danger" 
              onClick={() => handleDecision('rejected')}
            >
              Reject Application
            </button>
          </div>
        </div>
      )}
      
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {form.decision === 'approved' ? 'Approve' : 'Reject'} Application
              </h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Decision</label>
                <select
                  className="form-select"
                  value={form.decision}
                  onChange={(e) => setForm({ ...form, decision: e.target.value as 'approved' | 'rejected' })}
                  required
                >
                  {DECISION_OPTIONS.map(decision => (
                    <option key={decision} value={decision}>
                      {decision.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="form-group">
                <label className="form-label">Notes {form.decision === 'rejected' ? '(Required)' : '(Optional)'}</label>
                <textarea
                  className="form-textarea"
                  value={form.notes || ''}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Enter any additional notes about this decision..."
                  required={form.decision === 'rejected'}
                  style={{ minHeight: '100px' }}
                />
              </div>
              
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className={`btn ${form.decision === 'approved' ? 'btn-success' : 'btn-danger'}`}
                  disabled={submitting}
                >
                  {submitting ? 'Processing...' : `${form.decision === 'approved' ? 'Approve' : 'Reject'} Application`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_claim, update_claim, submit_claim, get_patients, get_invoices } from '../api-client'
import type { ClaimResponse, UpdateClaimInput, PatientResponse, InvoiceResponse } from '../types'

export default function ClaimDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [claim, setClaim] = useState<ClaimResponse | null>(null)
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [invoices, setInvoices] = useState<InvoiceResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editForm, setEditForm] = useState<UpdateClaimInput | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    if (id) {
      loadClaim()
      loadPatients()
      loadInvoices()
    }
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadClaim = async () => {
    if (!id) return
    setLoading(true)
    try {
      const data = await get_claim(id)
      setClaim(data)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadPatients = async () => {
    try {
      const data = await get_patients({ page_size: 100 })
      setPatients(data.data)
    } catch (e) {
      console.error('Failed to load patients:', e)
    }
  }

  const loadInvoices = async () => {
    try {
      const data = await get_invoices({ page_size: 100 })
      setInvoices(data.data)
    } catch (e) {
      console.error('Failed to load invoices:', e)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id || !editForm) return
    try {
      const updatedClaim = await update_claim(id, {
        ...editForm,
        procedure_codes: editForm.procedure_codes.length ? editForm.procedure_codes : undefined,
        diagnosis_codes: editForm.diagnosis_codes.length ? editForm.diagnosis_codes : undefined
      })
      setClaim(updatedClaim)
      setShowEditModal(false)
      setEditForm(null)
      setToast('Claim updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleSubmitClaim = async () => {
    if (!id || !window.confirm('Are you sure you want to submit this claim?')) return
    setSubmitting(true)
    try {
      const updatedClaim = await submit_claim(id)
      setClaim(updatedClaim)
      setToast('Claim submitted successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const formatCurrency = (amount: number) => 
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount)

  if (loading) return <div className="loading">Loading claim details...</div>
  if (error) return <div className="error">{error}</div>
  if (!claim) return <div className="error">Claim not found</div>

  return (
    <>
      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}

      <div className="actions">
        <button className="btn" onClick={() => navigate(-1)}>
          ← Back
        </button>
        <button 
          className="btn btn-primary" 
          onClick={() => {
            setEditForm({
              patient_id: claim.patient_id,
              invoice_id: claim.invoice_id,
              payer_name: claim.payer_name,
              claim_amount: claim.claim_amount,
              procedure_codes: claim.procedure_codes,
              diagnosis_codes: claim.diagnosis_codes,
              notes: claim.notes || ''
            })
            setShowEditModal(true)
          }}
        >
          Edit Claim
        </button>
        {claim.status === 'pending' && (
          <button 
            className="btn btn-primary" 
            onClick={handleSubmitClaim}
            disabled={submitting}
          >
            {submitting ? 'Submitting...' : 'Submit Claim'}
          </button>
        )}
      </div>

      <div className="detail-grid">
        <div className="detail-section">
          <h3>Claim Information</h3>
          <div className="detail-field">
            <span className="detail-label">Claim Number</span>
            <span className="detail-value monospace">{claim.claim_number}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Patient</span>
            <span className="detail-value">{claim.patient_name}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Invoice</span>
            <span className="detail-value monospace">{claim.invoice_number}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Payer</span>
            <span className="detail-value">{claim.payer_name}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Status</span>
            <span className={`pill ${claim.status}`}>{claim.status}</span>
          </div>
        </div>

        <div className="detail-section">
          <h3>Financial Details</h3>
          <div className="detail-field">
            <span className="detail-label">Claim Amount</span>
            <span className="detail-value currency">{formatCurrency(claim.claim_amount)}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Approved Amount</span>
            <span className="detail-value currency">
              {claim.approved_amount ? formatCurrency(claim.approved_amount) : 'Pending'}
            </span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Submitted</span>
            <span className="detail-value">
              {claim.submitted_at ? new Date(claim.submitted_at).toLocaleDateString() : 'Not submitted'}
            </span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Processed</span>
            <span className="detail-value">
              {claim.processed_at ? new Date(claim.processed_at).toLocaleDateString() : 'Not processed'}
            </span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Created</span>
            <span className="detail-value">{new Date(claim.created_at).toLocaleDateString()}</span>
          </div>
        </div>

        <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
          <h3>Medical Details</h3>
          <div className="detail-field">
            <span className="detail-label">Procedure Codes</span>
            <span className="detail-value">{claim.procedure_codes.join(', ') || 'None'}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Diagnosis Codes</span>
            <span className="detail-value">{claim.diagnosis_codes.join(', ') || 'None'}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Notes</span>
            <span className="detail-value">{claim.notes || 'None'}</span>
          </div>
          {claim.denial_reason && (
            <div className="detail-field">
              <span className="detail-label">Denial Reason</span>
              <span className="detail-value" style={{ color: 'var(--error)' }}>{claim.denial_reason}</span>
            </div>
          )}
        </div>
      </div>

      {showEditModal && editForm && (
        <div className="modal" onClick={(e) => e.target === e.currentTarget && setShowEditModal(false)}>
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Claim</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <form className="form" onSubmit={handleEditSubmit}>
                <div className="form-group">
                  <label className="form-label required">Patient</label>
                  <select
                    className="select"
                    required
                    value={editForm.patient_id}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, patient_id: e.target.value } : null)}
                  >
                    <option value="">Select Patient</option>
                    {patients.map(patient => (
                      <option key={patient.id} value={patient.id}>
                        {patient.first_name} {patient.last_name} ({patient.patient_number})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Invoice</label>
                  <select
                    className="select"
                    required
                    value={editForm.invoice_id}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, invoice_id: e.target.value } : null)}
                  >
                    <option value="">Select Invoice</option>
                    {invoices.map(invoice => (
                      <option key={invoice.id} value={invoice.id}>
                        {invoice.invoice_number} - {invoice.patient_name} (${invoice.amount})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Payer Name</label>
                  <input
                    type="text"
                    className="input"
                    required
                    value={editForm.payer_name}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, payer_name: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Claim Amount</label>
                  <input
                    type="number"
                    className="input"
                    required
                    min="0"
                    step="0.01"
                    value={editForm.claim_amount}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, claim_amount: Number(e.target.value) } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Procedure Codes (JSON)</label>
                  <textarea
                    className="textarea"
                    placeholder='["99213", "99214"]'
                    value={JSON.stringify(editForm.procedure_codes)}
                    onChange={(e) => {
                      try {
                        const codes = JSON.parse(e.target.value || '[]')
                        setEditForm(prev => prev ? { ...prev, procedure_codes: codes } : null)
                      } catch {
                        setEditForm(prev => prev ? { ...prev, procedure_codes: [] } : null)
                      }
                    }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Diagnosis Codes (JSON)</label>
                  <textarea
                    className="textarea"
                    placeholder='["Z00.00", "Z51.11"]'
                    value={JSON.stringify(editForm.diagnosis_codes)}
                    onChange={(e) => {
                      try {
                        const codes = JSON.parse(e.target.value || '[]')
                        setEditForm(prev => prev ? { ...prev, diagnosis_codes: codes } : null)
                      } catch {
                        setEditForm(prev => prev ? { ...prev, diagnosis_codes: [] } : null)
                      }
                    }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="textarea"
                    value={editForm.notes || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, notes: e.target.value } : null)}
                  />
                </div>
                <div className="form-actions">
                  <button type="button" className="btn" onClick={() => setShowEditModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Update Claim</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
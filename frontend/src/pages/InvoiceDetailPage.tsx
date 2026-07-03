import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_invoice, update_invoice, get_patients } from '../api-client'
import type { InvoiceResponse, UpdateInvoiceInput, PatientResponse } from '../types'

export default function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [invoice, setInvoice] = useState<InvoiceResponse | null>(null)
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editForm, setEditForm] = useState<UpdateInvoiceInput | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (id) {
      loadInvoice()
      loadPatients()
    }
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadInvoice = async () => {
    if (!id) return
    setLoading(true)
    try {
      const data = await get_invoice(id)
      setInvoice(data)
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

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id || !editForm) return
    try {
      const updatedInvoice = await update_invoice(id, {
        ...editForm,
        procedure_codes: editForm.procedure_codes.length ? editForm.procedure_codes : undefined,
        diagnosis_codes: editForm.diagnosis_codes.length ? editForm.diagnosis_codes : undefined
      })
      setInvoice(updatedInvoice)
      setShowEditModal(false)
      setEditForm(null)
      setToast('Invoice updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const formatCurrency = (amount: number) => 
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount)

  if (loading) return <div className="loading">Loading invoice details...</div>
  if (error) return <div className="error">{error}</div>
  if (!invoice) return <div className="error">Invoice not found</div>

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
              patient_id: invoice.patient_id,
              service_date: invoice.service_date,
              amount: invoice.amount,
              description: invoice.description,
              procedure_codes: invoice.procedure_codes,
              diagnosis_codes: invoice.diagnosis_codes,
              notes: invoice.notes || ''
            })
            setShowEditModal(true)
          }}
        >
          Edit Invoice
        </button>
      </div>

      <div className="detail-grid">
        <div className="detail-section">
          <h3>Invoice Information</h3>
          <div className="detail-field">
            <span className="detail-label">Invoice Number</span>
            <span className="detail-value monospace">{invoice.invoice_number}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Patient</span>
            <span className="detail-value">{invoice.patient_name}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Service Date</span>
            <span className="detail-value">{new Date(invoice.service_date).toLocaleDateString()}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Status</span>
            <span className={`pill ${invoice.status}`}>{invoice.status}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Due Date</span>
            <span className="detail-value">{new Date(invoice.due_date).toLocaleDateString()}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Overdue</span>
            <span className="detail-value">{invoice.is_overdue ? 'Yes' : 'No'}</span>
          </div>
        </div>

        <div className="detail-section">
          <h3>Financial Details</h3>
          <div className="detail-field">
            <span className="detail-label">Amount</span>
            <span className="detail-value currency">{formatCurrency(invoice.amount)}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Paid Amount</span>
            <span className="detail-value currency">{formatCurrency(invoice.paid_amount)}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Balance</span>
            <span className="detail-value currency">{formatCurrency(invoice.balance)}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Created</span>
            <span className="detail-value">{new Date(invoice.created_at).toLocaleDateString()}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Last Updated</span>
            <span className="detail-value">{new Date(invoice.updated_at).toLocaleDateString()}</span>
          </div>
        </div>

        <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
          <h3>Service Details</h3>
          <div className="detail-field">
            <span className="detail-label">Description</span>
            <span className="detail-value">{invoice.description}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Procedure Codes</span>
            <span className="detail-value">{invoice.procedure_codes.join(', ') || 'None'}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Diagnosis Codes</span>
            <span className="detail-value">{invoice.diagnosis_codes.join(', ') || 'None'}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Notes</span>
            <span className="detail-value">{invoice.notes || 'None'}</span>
          </div>
        </div>
      </div>

      {showEditModal && editForm && (
        <div className="modal" onClick={(e) => e.target === e.currentTarget && setShowEditModal(false)}>
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Invoice</h3>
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
                  <label className="form-label required">Service Date</label>
                  <input
                    type="date"
                    className="input"
                    required
                    value={editForm.service_date}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, service_date: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Amount</label>
                  <input
                    type="number"
                    className="input"
                    required
                    min="0"
                    step="0.01"
                    value={editForm.amount}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, amount: Number(e.target.value) } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Description</label>
                  <textarea
                    className="textarea"
                    required
                    value={editForm.description}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, description: e.target.value } : null)}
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
                  <button type="submit" className="btn btn-primary">Update Invoice</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
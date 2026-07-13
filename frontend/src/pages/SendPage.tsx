import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_invoice, send_invoice } from '../api-client'
import type { Invoice, SendInvoiceRequest } from '../types'
import { DELIVERY_METHOD_OPTIONS } from '../types'

export default function SendPage() {
  const { invoiceId } = useParams<{ invoiceId: string }>()
  const navigate = useNavigate()
  const [invoice, setInvoice] = useState<Invoice | null>(null)
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState<SendInvoiceRequest>({
    delivery_method: 'email',
  })
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (invoiceId) {
      loadInvoice()
    }
  }, [invoiceId])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadInvoice = async () => {
    if (!invoiceId) return
    try {
      const invoiceData = await get_invoice(invoiceId)
      setInvoice(invoiceData)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!invoiceId) return
    setSubmitting(true)
    try {
      await send_invoice(invoiceId, form)
      setToast('Invoice sent successfully')
      setTimeout(() => navigate('/invoices'), 2000)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="page-container">
        <div className="loading">
          <div className="spinner"></div>
          Loading invoice...
        </div>
      </div>
    )
  }

  if (!invoice) {
    return (
      <div className="page-container">
        <div className="empty-state">
          Invoice not found
        </div>
      </div>
    )
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Send Invoice</h1>
        <button 
          className="btn btn-secondary"
          onClick={() => navigate(-1)}
        >
          Back
        </button>
      </div>

      <div className="card">
        <div style={{ padding: '24px' }}>
          <h3 style={{ marginBottom: '16px' }}>Invoice Information</h3>
          <p><strong>Invoice Number:</strong> {invoice.invoice_number}</p>
          <p><strong>Total Amount:</strong> <span className="currency">${invoice.total_amount.toFixed(2)}</span></p>
          <p><strong>Status:</strong> 
            <span className={`status-pill status-${invoice.status}`} style={{ marginLeft: '8px' }}>
              {invoice.status}
            </span>
          </p>
          <p><strong>Invoice Date:</strong> {new Date(invoice.invoice_date).toLocaleDateString()}</p>
          {invoice.due_date && (
            <p><strong>Due Date:</strong> {new Date(invoice.due_date).toLocaleDateString()}</p>
          )}
        </div>
      </div>

      <div className="card" style={{ marginTop: '24px' }}>
        <form onSubmit={handleSubmit} style={{ padding: '24px' }}>
          <h3 style={{ marginBottom: '16px' }}>Send Details</h3>
          
          <div className="form-group">
            <label className="form-label">Delivery Method *</label>
            <select
              className="form-input"
              value={form.delivery_method}
              onChange={(e) => setForm({ ...form, delivery_method: e.target.value as any })}
              required
            >
              {DELIVERY_METHOD_OPTIONS.map(method => (
                <option key={method} value={method}>{method}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Email</label>
            <input
              type="email"
              className="form-input"
              value={form.email || ''}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="Recipient email address..."
            />
          </div>

          <div className="form-group">
            <label className="form-label">Phone</label>
            <input
              type="tel"
              className="form-input"
              value={form.phone || ''}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="Recipient phone number..."
            />
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
            <button 
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate(-1)}
            >
              Cancel
            </button>
            <button 
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? 'Sending...' : 'Send Invoice'}
            </button>
          </div>
        </form>
      </div>

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  )
}
import { useState, useEffect } from 'react'
import { get_payments, create_payment } from '../api-client'
import DataTable from '../components/DataTable'
import type { PaymentResponse, PaymentRequest, PaymentListParams } from '../types'
import { PAYMENT_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types'

export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [filters, setFilters] = useState<PaymentListParams>({})
  
  const [createForm, setCreateForm] = useState<PaymentRequest>({
    application_id: '',
    amount_paid: 0,
    payment_date: new Date().toISOString().split('T')[0],
    payment_method: 'online'
  })

  useEffect(() => {
    loadPayments()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadPayments = async () => {
    try {
      setLoading(true)
      const data = await get_payments(filters)
      setPayments(data.payments)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newPayment = await create_payment(createForm)
      setPayments([newPayment, ...payments])
      setShowCreateModal(false)
      setCreateForm({
        application_id: '',
        amount_paid: 0,
        payment_date: new Date().toISOString().split('T')[0],
        payment_method: 'online'
      })
      setToast('Payment recorded successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN')}`
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN')
  }

  const columns = [
    { key: 'payment_number' as keyof PaymentResponse, header: 'Payment #' },
    { key: 'application_number' as keyof PaymentResponse, header: 'Application #' },
    { key: 'customer_name' as keyof PaymentResponse, header: 'Customer' },
    { key: 'emi_number' as keyof PaymentResponse, header: 'EMI #' },
    { 
      key: 'due_amount' as keyof PaymentResponse, 
      header: 'Due Amount',
      render: (value: any) => <span className="currency">{formatCurrency(value)}</span>
    },
    { 
      key: 'amount_paid' as keyof PaymentResponse, 
      header: 'Amount Paid',
      render: (value: any) => <span className="currency">{formatCurrency(value)}</span>
    },
    { 
      key: 'status' as keyof PaymentResponse, 
      header: 'Status',
      render: (value: any, row: PaymentResponse) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span className={`status-badge status-${value}`}>{value}</span>
          {row.days_overdue && row.days_overdue > 0 && (
            <span style={{ 
              background: 'var(--danger)', 
              color: 'white', 
              padding: '0.25rem 0.5rem', 
              borderRadius: '4px', 
              fontSize: '0.75rem' 
            }}>
              {row.days_overdue} days overdue
            </span>
          )}
        </div>
      )
    },
    { 
      key: 'due_date' as keyof PaymentResponse, 
      header: 'Due Date',
      render: (value: any) => formatDate(value)
    },
    { 
      key: 'payment_date' as keyof PaymentResponse, 
      header: 'Payment Date',
      render: (value: any) => formatDate(value)
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Payments</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Record Payment
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Application ID</label>
          <input
            type="text"
            className="form-control"
            value={filters.application_id || ''}
            onChange={(e) => setFilters({ ...filters, application_id: e.target.value || undefined })}
            placeholder="Search by application ID"
          />
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select 
            className="form-control"
            value={filters.status?.[0] || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value ? [e.target.value] : undefined })}
          >
            <option value="">All Statuses</option>
            {PAYMENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Due From</label>
          <input
            type="date"
            className="form-control"
            value={filters.due_from || ''}
            onChange={(e) => setFilters({ ...filters, due_from: e.target.value || undefined })}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Due To</label>
          <input
            type="date"
            className="form-control"
            value={filters.due_to || ''}
            onChange={(e) => setFilters({ ...filters, due_to: e.target.value || undefined })}
          />
        </div>
      </div>

      <DataTable 
        data={payments}
        columns={columns}
        loading={loading}
        emptyMessage="No payments found."
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Payment</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Application ID *</label>
                    <input
                      type="text"
                      className="form-control"
                      value={createForm.application_id}
                      onChange={(e) => setCreateForm({ ...createForm, application_id: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">EMI Number</label>
                    <input
                      type="number"
                      className="form-control"
                      value={createForm.emi_number || ''}
                      onChange={(e) => setCreateForm({ ...createForm, emi_number: e.target.value ? Number(e.target.value) : undefined })}
                      min="1"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Amount Paid *</label>
                    <input
                      type="number"
                      step="0.01"
                      className="form-control"
                      value={createForm.amount_paid}
                      onChange={(e) => setCreateForm({ ...createForm, amount_paid: Number(e.target.value) })}
                      min="0.01"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Date *</label>
                    <input
                      type="date"
                      className="form-control"
                      value={createForm.payment_date}
                      onChange={(e) => setCreateForm({ ...createForm, payment_date: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Method *</label>
                    <select
                      className="form-control"
                      value={createForm.payment_method}
                      onChange={(e) => setCreateForm({ ...createForm, payment_method: e.target.value as any })}
                      required
                    >
                      {PAYMENT_METHOD_OPTIONS.map(method => (
                        <option key={method} value={method}>{method.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Transaction Reference</label>
                    <input
                      type="text"
                      className="form-control"
                      value={createForm.transaction_reference || ''}
                      onChange={(e) => setCreateForm({ ...createForm, transaction_reference: e.target.value })}
                      maxLength={100}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Notes</label>
                    <textarea
                      className="form-control"
                      value={createForm.notes || ''}
                      onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })}
                      rows={3}
                      maxLength={500}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Record Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}
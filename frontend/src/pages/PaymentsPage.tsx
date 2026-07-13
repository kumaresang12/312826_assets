import { useState, useEffect } from 'react'
import { get_payments, create_payment } from '../api-client'
import type { Payment, PaymentListParams, PaymentCreateRequest } from '../types'
import { PAYMENT_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState<PaymentListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [createForm, setCreateForm] = useState<PaymentCreateRequest>({
    billing_account_id: '',
    amount: 0,
    payment_method: 'card',
  })
  const [toast, setToast] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const loadPayments = async (params: PaymentListParams = {}) => {
    setLoading(true)
    try {
      const response = await get_payments(params)
      setPayments(response.items)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPayments(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setActionLoading('create')
    try {
      const newPayment = await create_payment(createForm)
      setPayments([...payments, newPayment])
      setShowCreateModal(false)
      setCreateForm({
        billing_account_id: '',
        amount: 0,
        payment_method: 'card',
      })
      setToast('Payment processed successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const columns: Column<Payment>[] = [
    { 
      key: 'processed_at', 
      header: 'Processed At',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : 'Pending'
    },
    { 
      key: 'amount', 
      header: 'Amount',
      render: (value) => <span className="currency">${Number(value).toFixed(2)}</span>
    },
    { key: 'payment_method', header: 'Method' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'transaction_id', header: 'Transaction ID' }
  ]

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Payments</h1>
        <div className="page-actions">
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + Process Payment
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
          >
            <option value="">All</option>
            {PAYMENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Billing Account ID</label>
          <input
            type="text"
            className="input"
            placeholder="Filter by account ID..."
            value={filters.billing_account_id || ''}
            onChange={(e) => setFilters({ ...filters, billing_account_id: e.target.value || undefined })}
          />
        </div>
      </div>

      <DataTable
        data={payments}
        columns={columns}
        loading={loading}
        emptyMessage="No payments found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Process Payment</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Billing Account ID *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.billing_account_id}
                    onChange={(e) => setCreateForm({ ...createForm, billing_account_id: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Amount *</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={createForm.amount}
                    onChange={(e) => setCreateForm({ ...createForm, amount: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Method *</label>
                  <select
                    className="form-input"
                    value={createForm.payment_method}
                    onChange={(e) => setCreateForm({ ...createForm, payment_method: e.target.value as any })}
                    required
                  >
                    {PAYMENT_METHOD_OPTIONS.map(method => (
                      <option key={method} value={method}>{method}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Invoice IDs (comma separated)</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="invoice-id-1, invoice-id-2, ..."
                    onChange={(e) => {
                      const ids = e.target.value.split(',').map(id => id.trim()).filter(Boolean)
                      setCreateForm({ ...createForm, invoice_ids: ids })
                    }}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-success"
                  disabled={actionLoading === 'create'}
                >
                  {actionLoading === 'create' ? 'Processing...' : 'Process Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  )
}
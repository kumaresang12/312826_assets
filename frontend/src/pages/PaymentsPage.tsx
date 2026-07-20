import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_payments, process_payment } from '../api-client'
import type { PaymentResponse, PaymentRequest, PaymentListParams } from '../types'
import { PAYMENT_METHOD_OPTIONS, PAYMENT_STATUS_OPTIONS } from '../types'

function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [retrying, setRetrying] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<PaymentListParams>({
    status: '',
    application_id: '',
    page: 1,
    page_size: 20
  })

  const [paymentForm, setPaymentForm] = useState<PaymentRequest>({
    application_id: '',
    amount: 100,
    payment_method: 'ach',
    payment_source: {}
  })

  const loadPayments = async (filterParams = filters) => {
    setLoading(true)
    try {
      const cleanFilters = { ...filterParams }
      if (!cleanFilters.status) delete cleanFilters.status
      if (!cleanFilters.application_id) delete cleanFilters.application_id
      
      const response = await get_payments(cleanFilters)
      setPayments(response.payments)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPayments()
  }, [])

  useEffect(() => {
    loadPayments(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof PaymentListParams, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }))
  }

  const handleProcessPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newPayment = await process_payment(paymentForm)
      setPayments(prev => [newPayment, ...prev])
      setShowPaymentModal(false)
      setToast('Payment processed successfully')
      setPaymentForm({
        application_id: '',
        amount: 100,
        payment_method: 'ach',
        payment_source: {}
      })
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleRetryPayment = async (payment: PaymentResponse) => {
    if (!window.confirm('Retry this failed payment?')) return
    
    setRetrying(payment.id)
    try {
      const retryRequest: PaymentRequest = {
        application_id: payment.application_id,
        amount: payment.amount,
        payment_method: payment.payment_method,
        payment_source: {}
      }
      const newPayment = await process_payment(retryRequest)
      setPayments(prev => [newPayment, ...prev])
      setToast('Payment retry initiated')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setRetrying(null)
    }
  }

  const columns: Column<PaymentResponse>[] = [
    { 
      key: 'application_id', 
      header: 'Application',
      render: (value) => String(value).substring(0, 8) + '...'
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (value) => `$${Number(value).toLocaleString()}`
    },
    { key: 'payment_method', header: 'Method' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    {
      key: 'payment_date',
      header: 'Payment Date',
      render: (value) => new Date(String(value)).toLocaleString()
    },
    { key: 'transaction_id', header: 'Transaction ID' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          {row.status === 'failed' && (
            <button
              className="icon-btn"
              onClick={() => handleRetryPayment(row)}
              disabled={retrying === row.id}
              title="Retry Payment"
            >
              {retrying === row.id ? '⏳' : '🔄'}
            </button>
          )}
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Payment Management</h1>
        <button className="btn btn-primary" onClick={() => setShowPaymentModal(true)}>
          + Process Payment
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {PAYMENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Application ID</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search by application ID..."
            value={filters.application_id || ''}
            onChange={(e) => handleFilterChange('application_id', e.target.value)}
          />
        </div>

        <button className="btn btn-secondary" onClick={() => loadPayments()}>
          🔄 Refresh
        </button>
      </div>

      <div className="card">
        <DataTable
          data={payments}
          columns={columns}
          loading={loading}
          error={error}
          emptyMessage="No payments found"
        />
      </div>

      {showPaymentModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Process Payment</h2>
              <button 
                className="modal-close"
                onClick={() => setShowPaymentModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleProcessPayment}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Application ID</label>
                  <input
                    type="text"
                    className="form-input"
                    value={paymentForm.application_id}
                    onChange={(e) => setPaymentForm({...paymentForm, application_id: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label required">Amount</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0.01"
                    step="0.01"
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm({...paymentForm, amount: Number(e.target.value)})}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label required">Payment Method</label>
                  <select
                    className="form-select"
                    value={paymentForm.payment_method}
                    onChange={(e) => setPaymentForm({...paymentForm, payment_method: e.target.value as any})}
                    required
                  >
                    {PAYMENT_METHOD_OPTIONS.map(method => (
                      <option key={method} value={method}>{method}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Payment Source Details</label>
                  <textarea
                    className="form-input"
                    rows={3}
                    placeholder="Enter payment source details (JSON format)"
                    value={JSON.stringify(paymentForm.payment_source, null, 2)}
                    onChange={(e) => {
                      try {
                        const parsed = JSON.parse(e.target.value)
                        setPaymentForm({...paymentForm, payment_source: parsed})
                      } catch {
                        // Invalid JSON, keep current value
                      }
                    }}
                  />
                  <small style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>
                    Example: {"{"}"account_number": "123456789", "routing_number": "021000021"{"}"}
                  </small>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowPaymentModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Process Payment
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

export default PaymentsPage
import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_payments, create_payment, get_loans } from '../api-client'
import type { PaymentResponse, CreatePaymentRequest, PaymentListParams, LoanResponse, PaymentStatus, PaymentType, PaymentMethod } from '../types'
import { PAYMENT_STATUS_OPTIONS, PAYMENT_TYPE_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types'

export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentResponse[]>([])
  const [loans, setLoans] = useState<LoanResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [filters, setFilters] = useState<PaymentListParams>({})
  const [form, setForm] = useState<CreatePaymentRequest>({
    loan_id: '',
    amount: 0,
    payment_type: 'emi',
    payment_method: 'bank_transfer'
  })
  const [toast, setToast] = useState<string | null>(null)

  const loadData = async (params: PaymentListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_payments(params)
      setPayments(response.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadLoans = async () => {
    try {
      const response = await get_loans({ page_size: 100 })
      setLoans(response.items)
    } catch (err) {
      console.error('Failed to load loans:', err)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  useEffect(() => {
    loadLoans()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const created = await create_payment(form)
      setPayments([created, ...payments])
      setShowModal(false)
      resetForm()
      setToast('Payment recorded successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const resetForm = () => {
    setForm({
      loan_id: '',
      amount: 0,
      payment_type: 'emi',
      payment_method: 'bank_transfer'
    })
  }

  const openCreateModal = () => {
    resetForm()
    setShowModal(true)
  }

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN')}`
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-IN')
  }

  const columns: Column<PaymentResponse>[] = [
    { 
      key: 'payment_number', 
      header: 'Payment #',
      render: (value) => <span className="payment-number">{value}</span>
    },
    { 
      key: 'loan_number', 
      header: 'Loan #',
      render: (value) => <span className="loan-number">{value}</span>
    },
    { key: 'customer_name', header: 'Customer' },
    {
      key: 'amount',
      header: 'Amount',
      render: (value) => <span className="currency">{formatCurrency(Number(value))}</span>
    },
    {
      key: 'payment_type',
      header: 'Type',
      render: (value) => String(value).toUpperCase()
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => formatDate(String(value))
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Payments</h1>
        <p className="page-subtitle">Payment transaction history and processing</p>
      </div>

      <div className="card">
        <div className="filters">
          <select
            className="select"
            value={filters.loan_id || ''}
            onChange={(e) => setFilters({ ...filters, loan_id: e.target.value || undefined })}
          >
            <option value="">All Loans</option>
            {loans.map(loan => (
              <option key={loan.id} value={loan.id}>
                {loan.loan_number} - {loan.customer_name}
              </option>
            ))}
          </select>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: (e.target.value || undefined) as PaymentStatus | undefined })}
          >
            <option value="">All Status</option>
            {PAYMENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
          <select
            className="select"
            value={filters.payment_type || ''}
            onChange={(e) => setFilters({ ...filters, payment_type: (e.target.value || undefined) as PaymentType | undefined })}
          >
            <option value="">All Types</option>
            {PAYMENT_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type.toUpperCase()}</option>
            ))}
          </select>
          <button className="btn btn-primary" onClick={openCreateModal}>
            + Record Payment
          </button>
        </div>

        {loading ? (
          <div className="loading">Loading payments...</div>
        ) : error ? (
          <div className="empty-state">
            <p>Error: {error}</p>
          </div>
        ) : (
          <DataTable data={payments} columns={columns} />
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Payment</h2>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Loan *</label>
                <select
                  className="form-select"
                  value={form.loan_id}
                  onChange={(e) => setForm({ ...form, loan_id: e.target.value })}
                  required
                >
                  <option value="">Select Loan</option>
                  {loans.map(loan => (
                    <option key={loan.id} value={loan.id}>
                      {loan.loan_number} - {loan.customer_name} (₹{loan.outstanding_balance.toLocaleString('en-IN')} outstanding)
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Amount *</label>
                <input
                  type="number"
                  step="0.01"
                  className="form-input"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                  required
                  min="0.01"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Payment Type *</label>
                <select
                  className="form-select"
                  value={form.payment_type}
                  onChange={(e) => setForm({ ...form, payment_type: e.target.value as PaymentType })}
                  required
                >
                  {PAYMENT_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type.toUpperCase()}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Payment Method *</label>
                <select
                  className="form-select"
                  value={form.payment_method}
                  onChange={(e) => setForm({ ...form, payment_method: e.target.value as PaymentMethod })}
                  required
                >
                  {PAYMENT_METHOD_OPTIONS.map(method => (
                    <option key={method} value={method}>{method.replace('_', ' ').toUpperCase()}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Reference Number</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.reference_number || ''}
                  onChange={(e) => setForm({ ...form, reference_number: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Remarks</label>
                <textarea
                  className="form-textarea"
                  value={form.remarks || ''}
                  onChange={(e) => setForm({ ...form, remarks: e.target.value })}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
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
        <div className="toast" onClick={() => setToast(null)}>
          <p>{toast}</p>
        </div>
      )}
    </div>
  )
}
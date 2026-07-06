import { useState, useEffect } from 'react'
import DataTable from '../components/DataTable'
import { get_payments, create_payment, get_loans } from '../api-client'
import type { PaymentResponse, PaymentRequest, PaymentListParams, LoanResponse } from '../types'
import { PAYMENT_STATUS_OPTIONS, PAYMENT_TYPE_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types'

export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentResponse[]>([])
  const [loans, setLoans] = useState<LoanResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<PaymentListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [form, setForm] = useState<PaymentRequest>({
    loan_id: '',
    amount: 0,
    payment_method: 'online',
    payment_type: 'emi',
    reference_number: '',
    payment_date: new Date().toISOString().split('T')[0],
    notes: ''
  })

  const loadPayments = async (params: PaymentListParams = {}) => {
    try {
      setLoading(true)
      const data = await get_payments(params)
      setPayments(data.items)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadLoans = async () => {
    try {
      const data = await get_loans()
      setLoans(data.items)
    } catch (err) {
      console.error('Failed to load loans:', err)
    }
  }

  useEffect(() => {
    loadPayments(filters)
  }, [filters])

  useEffect(() => {
    loadLoans()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof PaymentListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }))
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newPayment = await create_payment(form)
      setPayments(prev => [newPayment, ...prev])
      setShowCreateModal(false)
      setForm({
        loan_id: '',
        amount: 0,
        payment_method: 'online',
        payment_type: 'emi',
        reference_number: '',
        payment_date: new Date().toISOString().split('T')[0],
        notes: ''
      })
      setToast('Payment recorded successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN')
  }

  const getLoanNumber = (loanId: string) => {
    const loan = loans.find(l => l.id === loanId)
    return loan ? loan.loan_number : 'Unknown'
  }

  const columns = [
    { key: 'payment_number' as const, header: 'Payment Number' },
    {
      key: 'loan_id' as const,
      header: 'Loan Number',
      render: (value: PaymentResponse[keyof PaymentResponse]) => getLoanNumber(value as string)
    },
    {
      key: 'amount' as const,
      header: 'Amount',
      render: (value: PaymentResponse[keyof PaymentResponse]) => <span className="currency">{formatCurrency(value as number)}</span>
    },
    {
      key: 'payment_method' as const,
      header: 'Payment Method',
      render: (value: PaymentResponse[keyof PaymentResponse]) => (value as string).replace('_', ' ')
    },
    {
      key: 'payment_type' as const,
      header: 'Payment Type',
      render: (value: PaymentResponse[keyof PaymentResponse]) => <span className={`badge badge-${value as string}`}>{value as string}</span>
    },
    {
      key: 'status' as const,
      header: 'Status',
      render: (value: PaymentResponse[keyof PaymentResponse]) => <span className={`badge badge-${value as string}`}>{value as string}</span>
    },
    {
      key: 'payment_date' as const,
      header: 'Payment Date',
      render: (value: PaymentResponse[keyof PaymentResponse]) => formatDate(value as string)
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Payment History</h2>
        <button className="button" onClick={() => setShowCreateModal(true)}>
          + Record Payment
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {PAYMENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Payment Type</label>
          <select
            className="select"
            onChange={(e) => handleFilterChange('payment_type', e.target.value)}
          >
            <option value="">All Types</option>
            {PAYMENT_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      <DataTable 
        data={payments} 
        columns={columns} 
        loading={loading}
        emptyMessage="No payments found"
      />

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Record Payment</h3>
              <button className="close-button" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="label">Loan <span className="required">*</span></label>
                <select
                  className="select"
                  required
                  value={form.loan_id}
                  onChange={(e) => setForm(prev => ({ ...prev, loan_id: e.target.value }))}
                >
                  <option value="">Select Loan</option>
                  {loans.map(loan => (
                    <option key={loan.id} value={loan.id}>{loan.loan_number}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="label">Amount <span className="required">*</span></label>
                <input
                  type="number"
                  className="input"
                  required
                  min="0.01"
                  step="0.01"
                  value={form.amount}
                  onChange={(e) => setForm(prev => ({ ...prev, amount: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="label">Payment Method <span className="required">*</span></label>
                <select
                  className="select"
                  required
                  value={form.payment_method}
                  onChange={(e) => setForm(prev => ({ ...prev, payment_method: e.target.value as typeof form.payment_method }))}
                >
                  {PAYMENT_METHOD_OPTIONS.map(method => (
                    <option key={method} value={method}>{method.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="label">Payment Type</label>
                <select
                  className="select"
                  value={form.payment_type}
                  onChange={(e) => setForm(prev => ({ ...prev, payment_type: e.target.value as typeof form.payment_type }))}
                >
                  {PAYMENT_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="label">Reference Number</label>
                <input
                  type="text"
                  className="input"
                  value={form.reference_number}
                  onChange={(e) => setForm(prev => ({ ...prev, reference_number: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="label">Payment Date</label>
                <input
                  type="date"
                  className="input"
                  value={form.payment_date}
                  onChange={(e) => setForm(prev => ({ ...prev, payment_date: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="label">Notes</label>
                <input
                  type="text"
                  className="input"
                  value={form.notes}
                  onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="button button-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="button">
                  Record Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
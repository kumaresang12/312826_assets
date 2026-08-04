import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_loan, get_loan_payments, create_payment } from '../api-client'
import DataTable from '../components/DataTable'
import type { LoanResponse, PaymentResponse, PaymentRequest, PaymentMethod } from '../types'
import { PAYMENT_METHOD_OPTIONS } from '../types'

export default function LoanDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [loan, setLoan] = useState<LoanResponse | null>(null)
  const [payments, setPayments] = useState<PaymentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [paymentsLoading, setPaymentsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [creating, setCreating] = useState(false)
  const [paymentPagination, setPaymentPagination] = useState({ page: 1, page_size: 20, total_items: 0, total_pages: 0 })

  const [paymentForm, setPaymentForm] = useState<PaymentRequest>({
    amount: 0,
    payment_method: 'online',
    payment_date: new Date().toISOString().split('T')[0],
    transaction_reference: '',
    notes: ''
  })

  useEffect(() => {
    if (id) {
      loadLoan(id)
      loadPayments(id, { page: 1 })
    }
  }, [id])

  const loadLoan = async (loanId: string) => {
    setLoading(true)
    try {
      const data = await get_loan(loanId)
      setLoan(data)
      setPaymentForm({
        amount: data.emi_amount,
        payment_method: 'online',
        payment_date: new Date().toISOString().split('T')[0],
        transaction_reference: '',
        notes: ''
      })
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadPayments = async (loanId: string, params: { page?: number; page_size?: number } = {}) => {
    setPaymentsLoading(true)
    try {
      const response = await get_loan_payments(loanId, params)
      setPayments(response.data)
      setPaymentPagination(response.pagination)
    } catch (e) {
      console.error('Failed to load payments:', e)
    } finally {
      setPaymentsLoading(false)
    }
  }

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!loan) return
    
    setCreating(true)
    try {
      await create_payment(loan.id, paymentForm)
      setShowPaymentModal(false)
      setToast('Payment recorded successfully')
      loadLoan(loan.id) // Refresh loan data
      loadPayments(loan.id, { page: 1 }) // Refresh payments
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setCreating(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-GB')
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount)
  }

  const getBadgeClass = (status: string) => {
    const statusMap: Record<string, string> = {
      active: 'badge-active',
      closed: 'badge-closed',
      default: 'badge-default',
      restructured: 'badge-restructured',
      pending: 'badge-pending',
      completed: 'badge-completed',
      failed: 'badge-failed',
      cancelled: 'badge-cancelled'
    }
    return `badge ${statusMap[status] || 'badge-pending'}`
  }

  const paymentColumns = [
    {
      key: 'payment_number' as keyof PaymentResponse,
      header: 'Payment #',
    },
    {
      key: 'amount' as keyof PaymentResponse,
      header: 'Amount',
      render: (value: any) => formatCurrency(value)
    },
    {
      key: 'payment_method' as keyof PaymentResponse,
      header: 'Method',
      render: (value: any) => value.replace('_', ' ')
    },
    {
      key: 'payment_date' as keyof PaymentResponse,
      header: 'Date',
      render: (value: any) => formatDate(value)
    },
    {
      key: 'status' as keyof PaymentResponse,
      header: 'Status',
      render: (value: any) => <span className={getBadgeClass(value)}>{value}</span>
    },
    {
      key: 'created_at' as keyof PaymentResponse,
      header: 'Recorded',
      render: (value: any) => formatDate(value)
    }
  ]

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="card">
        <div className="error">Error loading loan: {error}</div>
      </div>
    )
  }

  if (!loan) return null

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Loan #{loan.loan_number}</h1>
          <p className="page-subtitle">{loan.customer_name}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back to Loans
          </button>
          <button className="btn btn-primary" onClick={() => setShowPaymentModal(true)}>
            Record Payment
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Loan Details</h2>
          <span className={getBadgeClass(loan.status)}>{loan.status}</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
          <div>
            <h3 style={{ marginBottom: '1rem', color: 'var(--gray-700)' }}>Loan Information</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <strong>Loan Number:</strong> {loan.loan_number}
              </div>
              <div>
                <strong>Customer:</strong> {loan.customer_name}
              </div>
              <div>
                <strong>Loan Type:</strong> {loan.loan_type}
              </div>
              <div>
                <strong>Principal Amount:</strong> {formatCurrency(loan.principal_amount)}
              </div>
              <div>
                <strong>Outstanding Amount:</strong> {formatCurrency(loan.outstanding_amount)}
              </div>
              <div>
                <strong>Interest Rate:</strong> {loan.interest_rate}%
              </div>
              <div>
                <strong>Tenure:</strong> {loan.tenure_months} months
              </div>
              <div>
                <strong>EMI Amount:</strong> {formatCurrency(loan.emi_amount)}
              </div>
            </div>
          </div>

          <div>
            <h3 style={{ marginBottom: '1rem', color: 'var(--gray-700)' }}>Important Dates</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <strong>Disbursement Date:</strong> {formatDate(loan.disbursement_date)}
              </div>
              <div>
                <strong>Maturity Date:</strong> {formatDate(loan.maturity_date)}
              </div>
              <div>
                <strong>Next Due Date:</strong> {formatDate(loan.next_due_date)}
              </div>
              {loan.overdue_days > 0 && (
                <div>
                  <strong>Overdue Days:</strong> 
                  <span className="overdue-badge" style={{ marginLeft: '0.5rem' }}>
                    {loan.overdue_days} days
                  </span>
                </div>
              )}
            </div>
          </div>

          <div>
            <h3 style={{ marginBottom: '1rem', color: 'var(--gray-700)' }}>Payment Information</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <strong>Status:</strong> <span className={getBadgeClass(loan.status)}>{loan.status}</span>
              </div>
              {loan.penalty_amount > 0 && (
                <div>
                  <strong>Penalty Amount:</strong> 
                  <span style={{ color: 'var(--error)' }}>{formatCurrency(loan.penalty_amount)}</span>
                </div>
              )}
            </div>
          </div>

          <div>
            <h3 style={{ marginBottom: '1rem', color: 'var(--gray-700)' }}>Timeline</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <strong>Created:</strong> {formatDate(loan.created_at)}
              </div>
              <div>
                <strong>Last Updated:</strong> {formatDate(loan.updated_at)}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Payment History</h2>
        </div>

        <DataTable
          data={payments}
          columns={paymentColumns}
          loading={paymentsLoading}
          emptyMessage="No payments recorded yet"
        />

        {paymentPagination.total_pages > 1 && (
          <div className="pagination">
            <button
              className="page-btn"
              disabled={paymentPagination.page === 1}
              onClick={() => loadPayments(loan.id, { page: paymentPagination.page - 1 })}
            >
              Previous
            </button>
            <span className="page-btn active">
              Page {paymentPagination.page} of {paymentPagination.total_pages}
            </span>
            <button
              className="page-btn"
              disabled={paymentPagination.page === paymentPagination.total_pages}
              onClick={() => loadPayments(loan.id, { page: paymentPagination.page + 1 })}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {showPaymentModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Record Payment - {loan.loan_number}</h2>
              <button className="modal-close" onClick={() => setShowPaymentModal(false)}>×</button>
            </div>
            <form onSubmit={handlePayment}>
              <div className="modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Amount *</label>
                    <input
                      type="number"
                      className="form-input"
                      required
                      min="0"
                      step="0.01"
                      value={paymentForm.amount}
                      onChange={(e) => setPaymentForm({...paymentForm, amount: Number(e.target.value)})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Method *</label>
                    <select
                      className="form-input"
                      required
                      value={paymentForm.payment_method}
                      onChange={(e) => setPaymentForm({...paymentForm, payment_method: e.target.value as PaymentMethod})}
                    >
                      {PAYMENT_METHOD_OPTIONS.map(method => (
                        <option key={method} value={method}>{method.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    required
                    value={paymentForm.payment_date}
                    onChange={(e) => setPaymentForm({...paymentForm, payment_date: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Transaction Reference</label>
                  <input
                    type="text"
                    className="form-input"
                    value={paymentForm.transaction_reference}
                    onChange={(e) => setPaymentForm({...paymentForm, transaction_reference: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="textarea"
                    value={paymentForm.notes}
                    onChange={(e) => setPaymentForm({...paymentForm, notes: e.target.value})}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowPaymentModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? 'Recording...' : 'Record Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'toast-error' : 'toast-success'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </div>
  )
}
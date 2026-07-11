import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_loan, get_loan_payments, process_payment } from '../api-client'
import type { LoanResponse, PaymentResponse, PaymentRequest } from '../types'
import { PAYMENT_METHOD_OPTIONS, PAYMENT_STATUS_OPTIONS } from '../types'

export default function PaymentsPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [loan, setLoan] = useState<LoanResponse | null>(null)
  const [payments, setPayments] = useState<PaymentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [processing, setProcessing] = useState(false)
  
  const [paymentForm, setPaymentForm] = useState<PaymentRequest>({
    amount: 0,
    payment_method: 'ach'
  })

  useEffect(() => {
    const loadData = async () => {
      if (!id) return
      
      try {
        setLoading(true)
        const [loanData, paymentsData] = await Promise.all([
          get_loan(id),
          get_loan_payments(id, { sort_by: 'payment_date', order: 'desc' })
        ])
        setLoan(loanData)
        setPayments(paymentsData)
        setPaymentForm(prev => ({ ...prev, amount: loanData.monthly_payment }))
      } catch (error) {
        setToast((error as Error).message)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!loan) return
    
    try {
      setProcessing(true)
      const newPayment = await process_payment(loan.id, paymentForm)
      setPayments(prev => [newPayment, ...prev])
      setShowPaymentModal(false)
      setPaymentForm({
        amount: loan.monthly_payment,
        payment_method: 'ach'
      })
      setToast('Payment processed successfully')
      
      // Refresh loan data to get updated balance
      const updatedLoan = await get_loan(loan.id)
      setLoan(updatedLoan)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setProcessing(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US')
  }

  const columns: Column<PaymentResponse>[] = [
    { 
      key: 'payment_date', 
      header: 'Date',
      render: (value) => formatDate(value as string)
    },
    { 
      key: 'amount', 
      header: 'Amount',
      render: (value) => <span className="currency">{formatCurrency(value as number)}</span>
    },
    {
      key: 'payment_method',
      header: 'Method',
      render: (value) => String(value).replace('_', ' ')
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{value}</span>
    },
    { 
      key: 'principal_applied', 
      header: 'Principal',
      render: (value) => <span className="currency">{formatCurrency(value as number)}</span>
    },
    { 
      key: 'interest_applied', 
      header: 'Interest',
      render: (value) => <span className="currency">{formatCurrency(value as number)}</span>
    },
    { key: 'transaction_id', header: 'Transaction ID', render: (value) => value || '-' }
  ]

  if (loading) {
    return <div className="loading">Loading loan details...</div>
  }

  if (!loan) {
    return <div className="empty-state">Loan not found</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loan Details</h1>
        <p className="page-subtitle">{loan.loan_number} - {loan.borrower_name}</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Loan Information</h2>
          <button className="btn btn-success" onClick={() => setShowPaymentModal(true)}>
            Process Payment
          </button>
        </div>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
          <div>
            <strong>Borrower:</strong> {loan.borrower_name}
          </div>
          <div>
            <strong>Principal Amount:</strong> {formatCurrency(loan.principal_amount)}
          </div>
          <div>
            <strong>Interest Rate:</strong> {loan.interest_rate}%
          </div>
          <div>
            <strong>Term:</strong> {loan.term_months} months
          </div>
          <div>
            <strong>Monthly Payment:</strong> {formatCurrency(loan.monthly_payment)}
          </div>
          <div>
            <strong>Outstanding Balance:</strong> <span className="currency">{formatCurrency(loan.outstanding_balance)}</span>
          </div>
          <div>
            <strong>Next Due Date:</strong> {formatDate(loan.next_due_date!)}
          </div>
          <div>
            <strong>Days Overdue:</strong> 
            {loan.days_overdue > 0 ? (
              <span className="overdue"> {loan.days_overdue} days</span>
            ) : (
              <span> Current</span>
            )}
          </div>
          <div>
            <strong>Status:</strong> <span className={`status-pill status-${loan.status}`}>{loan.status.replace('_', ' ')}</span>
          </div>
          <div>
            <strong>Funded Date:</strong> {formatDate(loan.funded_date)}
          </div>
          <div>
            <strong>Maturity Date:</strong> {formatDate(loan.maturity_date)}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Payment History</h2>
        </div>
        
        {payments.length === 0 ? (
          <div className="empty-state">
            <p>No payments recorded</p>
            <button className="btn btn-success" onClick={() => setShowPaymentModal(true)}>
              Process First Payment
            </button>
          </div>
        ) : (
          <DataTable data={payments} columns={columns} />
        )}
      </div>

      <div style={{ marginTop: '24px' }}>
        <button className="btn btn-secondary" onClick={() => navigate('/loans')}>
          Back to Loans
        </button>
      </div>

      {showPaymentModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Process Payment</h3>
              <button className="modal-close" onClick={() => setShowPaymentModal(false)}>×</button>
            </div>
            <form onSubmit={handlePaymentSubmit}>
              <div className="modal-body">
                <div style={{ marginBottom: '16px', padding: '12px', background: '#f8fafc', borderRadius: '6px' }}>
                  <strong>Outstanding Balance:</strong> {formatCurrency(loan.outstanding_balance)}<br />
                  <strong>Monthly Payment:</strong> {formatCurrency(loan.monthly_payment)}
                </div>

                <div className="form-group">
                  <label className="form-label">Payment Amount *</label>
                  <input 
                    type="number"
                    className="form-input"
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm(prev => ({ ...prev, amount: Number(e.target.value) }))}
                    min="0.01"
                    step="0.01"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Payment Method *</label>
                  <select 
                    className="form-select"
                    value={paymentForm.payment_method}
                    onChange={(e) => setPaymentForm(prev => ({ ...prev, payment_method: e.target.value as any }))}
                    required
                  >
                    {PAYMENT_METHOD_OPTIONS.map(method => (
                      <option key={method} value={method}>
                        {method.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Payment Source</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={paymentForm.payment_source || ''}
                    onChange={(e) => setPaymentForm(prev => ({ ...prev, payment_source: e.target.value }))}
                    placeholder="e.g. Account ending in 1234"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Scheduled Date</label>
                  <input 
                    type="date"
                    className="form-input"
                    value={paymentForm.scheduled_date || ''}
                    onChange={(e) => setPaymentForm(prev => ({ ...prev, scheduled_date: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea 
                    className="form-textarea"
                    value={paymentForm.notes || ''}
                    onChange={(e) => setPaymentForm(prev => ({ ...prev, notes: e.target.value }))}
                    maxLength={500}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowPaymentModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-success" disabled={processing}>
                  {processing ? 'Processing...' : 'Process Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}
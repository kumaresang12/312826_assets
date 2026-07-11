import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_loans, process_payment } from '../api-client'
import type { LoanResponse, LoanListParams, PaymentRequest } from '../types'
import { LOAN_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types'

export default function LoansPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [loans, setLoans] = useState<LoanResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [selectedLoan, setSelectedLoan] = useState<LoanResponse | null>(null)
  const [processing, setProcessing] = useState<string | null>(null)
  
  const [filters, setFilters] = useState<LoanListParams>({
    status: searchParams.get('status') as any || undefined,
    borrower_name: searchParams.get('borrower_name') || undefined,
    overdue: searchParams.get('overdue') === 'true' || undefined,
    sort_by: 'created_at',
    order: 'desc'
  })

  const [paymentForm, setPaymentForm] = useState<PaymentRequest>({
    amount: 0,
    payment_method: 'ach'
  })

  const loadLoans = async () => {
    try {
      setLoading(true)
      const response = await get_loans(filters)
      setLoans(response.data)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadLoans()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof LoanListParams, value: any) => {
    const newFilters = { ...filters, [key]: value === '' ? undefined : value }
    setFilters(newFilters)
    
    const newSearchParams = new URLSearchParams()
    Object.entries(newFilters).forEach(([k, v]) => {
      if (v !== undefined && v !== '') {
        newSearchParams.set(k, String(v))
      }
    })
    setSearchParams(newSearchParams)
  }

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedLoan) return
    
    try {
      setProcessing(selectedLoan.id)
      await process_payment(selectedLoan.id, paymentForm)
      setShowPaymentModal(false)
      setSelectedLoan(null)
      setPaymentForm({
        amount: 0,
        payment_method: 'ach'
      })
      setToast('Payment processed successfully')
      await loadLoans()
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setProcessing(null)
    }
  }

  const handlePayNowClick = (loan: LoanResponse) => {
    setSelectedLoan(loan)
    setPaymentForm({
      amount: loan.monthly_payment,
      payment_method: 'ach'
    })
    setShowPaymentModal(true)
  }

  const formatCurrency = (amount: number) => {
    return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  const formatDate = (date: string | null) => {
    if (!date) return '-'
    return new Date(date).toLocaleDateString('en-US')
  }

  const columns: Column<LoanResponse>[] = [
    { key: 'loan_number', header: 'Loan #' },
    { key: 'borrower_name', header: 'Borrower' },
    { 
      key: 'principal_amount', 
      header: 'Principal',
      render: (value) => <span className="currency">{formatCurrency(value as number)}</span>
    },
    { 
      key: 'outstanding_balance', 
      header: 'Balance',
      render: (value) => <span className="currency">{formatCurrency(value as number)}</span>
    },
    { 
      key: 'monthly_payment', 
      header: 'Payment',
      render: (value) => <span className="currency">{formatCurrency(value as number)}</span>
    },
    { 
      key: 'next_due_date', 
      header: 'Next Due',
      render: (value) => formatDate(value as string | null)
    },
    {
      key: 'days_overdue',
      header: 'Overdue',
      render: (value, row) => {
        const days = value as number
        return days > 0 ? (
          <span className="overdue">{days} days</span>
        ) : (
          <span>Current</span>
        )
      }
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value).replace('_', ' ')}</span>
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '8px' }}>
          <button 
            className="btn btn-success"
            onClick={(e) => { e.stopPropagation(); handlePayNowClick(row); }}
            disabled={processing === row.id || row.status !== 'active'}
          >
            {processing === row.id ? 'Processing...' : 'Pay Now'}
          </button>
          <button 
            className="btn btn-secondary"
            onClick={(e) => { e.stopPropagation(); navigate(`/loans/${row.id}`); }}
          >
            Details
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loans</h1>
        <p className="page-subtitle">Manage loan portfolio and payments</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Filters</h2>
        </div>
        
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select 
              className="select"
              value={filters.status || ''}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">All</option>
              {LOAN_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>
                  {status.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Borrower Name</label>
            <input 
              type="text"
              className="input"
              value={filters.borrower_name || ''}
              onChange={(e) => handleFilterChange('borrower_name', e.target.value)}
              placeholder="Search by name..."
            />
          </div>

          <div className="filter-group">
            <label className="filter-label">
              <input 
                type="checkbox"
                checked={filters.overdue || false}
                onChange={(e) => handleFilterChange('overdue', e.target.checked || undefined)}
                style={{ marginRight: '8px' }}
              />
              Overdue Only
            </label>
          </div>

          <button className="btn btn-secondary" onClick={() => loadLoans()}>
            Refresh
          </button>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <div className="loading">Loading loans...</div>
        ) : (
          <DataTable data={loans} columns={columns} />
        )}
      </div>

      {showPaymentModal && selectedLoan && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Process Payment - {selectedLoan.loan_number}</h3>
              <button className="modal-close" onClick={() => setShowPaymentModal(false)}>×</button>
            </div>
            <form onSubmit={handlePaymentSubmit}>
              <div className="modal-body">
                <div style={{ marginBottom: '16px', padding: '12px', background: '#f8fafc', borderRadius: '6px' }}>
                  <strong>Loan Details:</strong><br />
                  Borrower: {selectedLoan.borrower_name}<br />
                  Outstanding Balance: {formatCurrency(selectedLoan.outstanding_balance)}<br />
                  Monthly Payment: {formatCurrency(selectedLoan.monthly_payment)}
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
                <button type="submit" className="btn btn-success" disabled={processing === selectedLoan.id}>
                  {processing === selectedLoan.id ? 'Processing...' : 'Process Payment'}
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
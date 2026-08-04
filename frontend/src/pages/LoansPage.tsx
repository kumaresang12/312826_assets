import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { get_loans, create_payment, get_customers } from '../api-client'
import DataTable from '../components/DataTable'
import type { LoanResponse, LoanListParams, LoanStatus, LoanType, PaymentRequest, CustomerResponse, PaymentMethod } from '../types'
import { LOAN_STATUS_OPTIONS, LOAN_TYPE_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types'

export default function LoansPage() {
  const [loans, setLoans] = useState<LoanResponse[]>([])
  const [customers, setCustomers] = useState<CustomerResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [pagination, setPagination] = useState({ page: 1, page_size: 20, total_items: 0, total_pages: 0 })
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [selectedLoan, setSelectedLoan] = useState<LoanResponse | null>(null)
  const [creating, setCreating] = useState(false)
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()

  const [filters, setFilters] = useState<LoanListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as LoanStatus) || undefined,
    loan_type: searchParams.getAll('loan_type') as LoanType[] || [],
    customer_id: searchParams.get('customer_id') || undefined,
    page: Number(searchParams.get('page')) || 1,
    page_size: 20
  })

  const [paymentForm, setPaymentForm] = useState<PaymentRequest>({
    amount: 0,
    payment_method: 'online',
    payment_date: new Date().toISOString().split('T')[0],
    transaction_reference: '',
    notes: ''
  })

  useEffect(() => {
    loadLoans(filters)
    loadCustomers()
  }, [filters])

  const loadLoans = async (params: LoanListParams) => {
    setLoading(true)
    try {
      const response = await get_loans(params)
      setLoans(response.data)
      setPagination(response.pagination)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadCustomers = async () => {
    try {
      const response = await get_customers({ page_size: 1000 })
      setCustomers(response.data)
    } catch (e) {
      console.error('Failed to load customers:', e)
    }
  }

  const handleFilterChange = (key: keyof LoanListParams, value: any) => {
    const newFilters = { ...filters, [key]: value, page: 1 }
    setFilters(newFilters)
    
    const params = new URLSearchParams()
    Object.entries(newFilters).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null) {
        if (Array.isArray(v)) {
          v.forEach(item => params.append(k, String(item)))
        } else {
          params.set(k, String(v))
        }
      }
    })
    setSearchParams(params)
  }

  const openPaymentModal = (loan: LoanResponse) => {
    setSelectedLoan(loan)
    setPaymentForm({
      amount: loan.emi_amount,
      payment_method: 'online',
      payment_date: new Date().toISOString().split('T')[0],
      transaction_reference: '',
      notes: ''
    })
    setShowPaymentModal(true)
  }

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedLoan) return
    
    setCreating(true)
    try {
      await create_payment(selectedLoan.id, paymentForm)
      setShowPaymentModal(false)
      setSelectedLoan(null)
      setToast('Payment recorded successfully')
      loadLoans(filters) // Refresh to show updated loan data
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
      restructured: 'badge-restructured'
    }
    return `badge ${statusMap[status] || 'badge-pending'}`
  }

  const columns = [
    {
      key: 'loan_number' as keyof LoanResponse,
      header: 'Loan #',
    },
    {
      key: 'customer_name' as keyof LoanResponse,
      header: 'Customer',
    },
    {
      key: 'loan_type' as keyof LoanResponse,
      header: 'Type',
      render: (value: any) => value.replace('_', ' ')
    },
    {
      key: 'principal_amount' as keyof LoanResponse,
      header: 'Principal',
      render: (value: any) => formatCurrency(value)
    },
    {
      key: 'outstanding_amount' as keyof LoanResponse,
      header: 'Outstanding',
      render: (value: any) => formatCurrency(value)
    },
    {
      key: 'emi_amount' as keyof LoanResponse,
      header: 'EMI',
      render: (value: any) => formatCurrency(value)
    },
    {
      key: 'next_due_date' as keyof LoanResponse,
      header: 'Next Due',
      render: (value: any, row: LoanResponse) => (
        <div>
          {formatDate(value)}
          {row.overdue_days > 0 && (
            <div className="overdue-badge">
              {row.overdue_days} days overdue
            </div>
          )}
        </div>
      )
    },
    {
      key: 'status' as keyof LoanResponse,
      header: 'Status',
      render: (value: any) => <span className={getBadgeClass(value)}>{value}</span>
    },
    {
      key: 'id' as keyof LoanResponse,
      header: 'Actions',
      render: (_: any, row: LoanResponse) => (
        <div className="actions">
          <button className="btn btn-sm btn-success" onClick={() => openPaymentModal(row)}>
            Record Payment
          </button>
          <button className="btn btn-sm btn-primary" onClick={() => navigate(`/loans/${row.id}`)}>
            View Details
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loans</h1>
      </div>

      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input
              type="text"
              className="input"
              placeholder="Search loans..."
              value={filters.search || ''}
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="select"
              value={filters.status || ''}
              onChange={(e) => handleFilterChange('status', e.target.value || undefined)}
            >
              <option value="">All</option>
              {LOAN_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Loan Type</label>
            <select
              className="select"
              multiple
              value={filters.loan_type || []}
              onChange={(e) => {
                const values = Array.from(e.target.selectedOptions, option => option.value as LoanType)
                handleFilterChange('loan_type', values)
              }}
            >
              {LOAN_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Customer</label>
            <select
              className="select"
              value={filters.customer_id || ''}
              onChange={(e) => handleFilterChange('customer_id', e.target.value || undefined)}
            >
              <option value="">All Customers</option>
              {customers.map(customer => (
                <option key={customer.id} value={customer.id}>
                  {customer.first_name} {customer.last_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <DataTable
          data={loans}
          columns={columns}
          loading={loading}
          emptyMessage="No loans found"
        />

        {pagination.total_pages > 1 && (
          <div className="pagination">
            <button
              className="page-btn"
              disabled={pagination.page === 1}
              onClick={() => handleFilterChange('page', pagination.page - 1)}
            >
              Previous
            </button>
            <span className="page-btn active">
              Page {pagination.page} of {pagination.total_pages}
            </span>
            <button
              className="page-btn"
              disabled={pagination.page === pagination.total_pages}
              onClick={() => handleFilterChange('page', pagination.page + 1)}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {showPaymentModal && selectedLoan && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Record Payment - {selectedLoan.loan_number}</h2>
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
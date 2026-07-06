import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import DataTable from '../components/DataTable'
import { get_loans, disburse_loan, get_customers } from '../api-client'
import type { LoanResponse, LoanListParams, CustomerResponse } from '../types'
import { LOAN_STATUS_OPTIONS } from '../types'

export default function LoansPage() {
  const [loans, setLoans] = useState<LoanResponse[]>([])
  const [customers, setCustomers] = useState<CustomerResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<LoanListParams>({})
  const [showDisburseModal, setShowDisburseModal] = useState(false)
  const [selectedLoan, setSelectedLoan] = useState<LoanResponse | null>(null)
  const [disburseForm, setDisburseForm] = useState({
    bank_account_id: '',
    disbursement_date: new Date().toISOString().split('T')[0]
  })
  const [searchParams] = useSearchParams()

  const loadLoans = async (params: LoanListParams = {}) => {
    try {
      setLoading(true)
      const data = await get_loans(params)
      setLoans(data.items)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadCustomers = async () => {
    try {
      const data = await get_customers()
      setCustomers(data.items)
    } catch (err) {
      console.error('Failed to load customers:', err)
    }
  }

  useEffect(() => {
    const statusParam = searchParams.get('status')
    if (statusParam) {
      setFilters(prev => ({ ...prev, status: statusParam }))
    }
  }, [searchParams])

  useEffect(() => {
    loadLoans(filters)
  }, [filters])

  useEffect(() => {
    loadCustomers()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof LoanListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }))
  }

  const handleDisburse = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedLoan) return
    try {
      const updatedLoan = await disburse_loan(selectedLoan.id, disburseForm)
      setLoans(prev => prev.map(loan => loan.id === updatedLoan.id ? updatedLoan : loan))
      setShowDisburseModal(false)
      setSelectedLoan(null)
      setToast('Loan disbursed successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openDisburseModal = (loan: LoanResponse) => {
    setSelectedLoan(loan)
    setShowDisburseModal(true)
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0
    }).format(amount)
  }

  const formatDate = (dateString: string | null) => {
    return dateString ? new Date(dateString).toLocaleDateString('en-IN') : 'N/A'
  }

  const getCustomerName = (customerId: string) => {
    const customer = customers.find(c => c.id === customerId)
    return customer ? customer.name : 'Unknown'
  }

  const columns = [
    { key: 'loan_number' as const, header: 'Loan Number' },
    {
      key: 'customer_id' as const,
      header: 'Customer Name',
      render: (value: LoanResponse[keyof LoanResponse]) => getCustomerName(value as string)
    },
    {
      key: 'principal_amount' as const,
      header: 'Principal Amount',
      render: (value: LoanResponse[keyof LoanResponse]) => <span className="currency">{formatCurrency(value as number)}</span>
    },
    {
      key: 'emi_amount' as const,
      header: 'EMI Amount',
      render: (value: LoanResponse[keyof LoanResponse]) => <span className="currency">{formatCurrency(value as number)}</span>
    },
    {
      key: 'outstanding_balance' as const,
      header: 'Outstanding Balance',
      render: (value: LoanResponse[keyof LoanResponse]) => <span className="currency">{formatCurrency(value as number)}</span>
    },
    {
      key: 'next_due_date' as const,
      header: 'Next Due Date',
      render: (value: LoanResponse[keyof LoanResponse]) => formatDate(value as string | null)
    },
    {
      key: 'status' as const,
      header: 'Status',
      render: (value: LoanResponse[keyof LoanResponse]) => <span className={`badge badge-${value as string}`}>{value as string}</span>
    },
    {
      key: 'id' as const,
      header: 'Actions',
      render: (value: LoanResponse[keyof LoanResponse], row: LoanResponse) => (
        <div className="actions">
          {!row.disbursement_date && (
            <button className="button button-sm button-success" onClick={() => openDisburseModal(row)}>
              Disburse
            </button>
          )}
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Active Loans</h2>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search Customer</label>
          <input
            type="text"
            className="input"
            placeholder="Search by customer name"
            onChange={(e) => handleFilterChange('customer_search' as keyof LoanListParams, e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {LOAN_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      <DataTable 
        data={loans} 
        columns={columns} 
        loading={loading}
        emptyMessage="No loans found"
      />

      {showDisburseModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Disburse Loan</h3>
              <button className="close-button" onClick={() => setShowDisburseModal(false)}>×</button>
            </div>
            <form onSubmit={handleDisburse}>
              <div className="form-group">
                <label className="label">Bank Account ID <span className="required">*</span></label>
                <input
                  type="text"
                  className="input"
                  required
                  value={disburseForm.bank_account_id}
                  onChange={(e) => setDisburseForm(prev => ({ ...prev, bank_account_id: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="label">Disbursement Date</label>
                <input
                  type="date"
                  className="input"
                  value={disburseForm.disbursement_date}
                  onChange={(e) => setDisburseForm(prev => ({ ...prev, disbursement_date: e.target.value }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="button button-secondary" onClick={() => setShowDisburseModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="button button-success">
                  Disburse Loan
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
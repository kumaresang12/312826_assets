import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_loans, get_customers } from '../api-client'
import type { LoanResponse, LoanListParams, CustomerResponse, LoanStatus, LoanType } from '../types'
import { LOAN_STATUS_OPTIONS, LOAN_TYPE_OPTIONS } from '../types'

export default function LoansPage() {
  const [loans, setLoans] = useState<LoanResponse[]>([])
  const [customers, setCustomers] = useState<CustomerResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<LoanListParams>({})

  const loadData = async (params: LoanListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_loans(params)
      setLoans(response.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadCustomers = async () => {
    try {
      const response = await get_customers({ page_size: 100 })
      setCustomers(response.items)
    } catch (err) {
      console.error('Failed to load customers:', err)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  useEffect(() => {
    loadCustomers()
  }, [])

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN')}`
  }

  const formatDate = (date: string | null) => {
    if (!date) return '—'
    return new Date(date).toLocaleDateString('en-IN')
  }

  const columns: Column<LoanResponse>[] = [
    { 
      key: 'loan_number', 
      header: 'Loan #',
      render: (value) => <span className="loan-number">{value}</span>
    },
    { key: 'customer_name', header: 'Customer' },
    {
      key: 'loan_type',
      header: 'Type',
      render: (value) => String(value).toUpperCase()
    },
    {
      key: 'principal_amount',
      header: 'Principal',
      render: (value) => <span className="currency">{formatCurrency(Number(value))}</span>
    },
    {
      key: 'outstanding_balance',
      header: 'Outstanding',
      render: (value) => <span className="currency">{formatCurrency(Number(value))}</span>
    },
    {
      key: 'next_emi_date',
      header: 'Next EMI',
      render: (value) => formatDate(String(value))
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loans</h1>
        <p className="page-subtitle">Active loan portfolio management</p>
      </div>

      <div className="card">
        <div className="filters">
          <select
            className="select"
            value={filters.customer_id || ''}
            onChange={(e) => setFilters({ ...filters, customer_id: e.target.value || undefined })}
          >
            <option value="">All Customers</option>
            {customers.map(customer => (
              <option key={customer.id} value={customer.id}>
                {customer.first_name} {customer.last_name}
              </option>
            ))}
          </select>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: (e.target.value || undefined) as LoanStatus | undefined })}
          >
            <option value="">All Status</option>
            {LOAN_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
          <select
            className="select"
            value={filters.loan_type || ''}
            onChange={(e) => setFilters({ ...filters, loan_type: (e.target.value || undefined) as LoanType | undefined })}
          >
            <option value="">All Types</option>
            {LOAN_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type.toUpperCase()}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="loading">Loading loans...</div>
        ) : error ? (
          <div className="empty-state">
            <p>Error: {error}</p>
          </div>
        ) : (
          <DataTable data={loans} columns={columns} />
        )}
      </div>
    </div>
  )
}
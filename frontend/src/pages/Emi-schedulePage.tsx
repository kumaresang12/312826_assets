import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import DataTable from '../components/DataTable'
import { get_emi_schedule, get_loan } from '../api-client'
import type { EMIScheduleResponse, LoanResponse } from '../types'

export default function EmiSchedulePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [schedule, setSchedule] = useState<EMIScheduleResponse[]>([])
  const [loan, setLoan] = useState<LoanResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    const loadData = async () => {
      try {
        setLoading(true)
        const [scheduleData, loanData] = await Promise.all([
          get_emi_schedule(id),
          get_loan(id)
        ])
        setSchedule(scheduleData)
        setLoan(loanData)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [id])

  if (loading) {
    return <div className="loading">Loading EMI schedule...</div>
  }

  if (error) {
    return <div className="error">Error: {error}</div>
  }

  if (!loan) {
    return <div className="empty-state">Loan not found</div>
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

  const columns = [
    { key: 'emi_number' as const, header: 'EMI #' },
    {
      key: 'due_date' as const,
      header: 'Due Date',
      render: (value: EMIScheduleResponse[keyof EMIScheduleResponse]) => formatDate(value as string)
    },
    {
      key: 'principal_amount' as const,
      header: 'Principal',
      render: (value: EMIScheduleResponse[keyof EMIScheduleResponse]) => <span className="currency">{formatCurrency(value as number)}</span>
    },
    {
      key: 'interest_amount' as const,
      header: 'Interest',
      render: (value: EMIScheduleResponse[keyof EMIScheduleResponse]) => <span className="currency">{formatCurrency(value as number)}</span>
    },
    {
      key: 'total_emi' as const,
      header: 'Total EMI',
      render: (value: EMIScheduleResponse[keyof EMIScheduleResponse]) => <span className="currency">{formatCurrency(value as number)}</span>
    },
    {
      key: 'outstanding_balance' as const,
      header: 'Outstanding',
      render: (value: EMIScheduleResponse[keyof EMIScheduleResponse]) => <span className="currency">{formatCurrency(value as number)}</span>
    },
    {
      key: 'payment_status' as const,
      header: 'Status',
      render: (value: EMIScheduleResponse[keyof EMIScheduleResponse]) => <span className={`badge badge-${value as string}`}>{value as string}</span>
    },
    {
      key: 'paid_amount' as const,
      header: 'Paid Amount',
      render: (value: EMIScheduleResponse[keyof EMIScheduleResponse]) => <span className="currency">{formatCurrency(value as number)}</span>
    },
    {
      key: 'payment_date' as const,
      header: 'Payment Date',
      render: (value: EMIScheduleResponse[keyof EMIScheduleResponse]) => (value as string | null) ? formatDate(value as string) : 'N/A'
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">EMI Schedule - {loan.loan_number}</h2>
        <button className="button button-secondary" onClick={() => navigate('/loans')}>
          Back to Loans
        </button>
      </div>

      <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <h3>Loan Summary</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
          <div>
            <strong>Principal Amount:</strong> {formatCurrency(loan.principal_amount)}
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
          <div>
            <strong>Outstanding Balance:</strong> {formatCurrency(loan.outstanding_balance)}
          </div>
        </div>
      </div>

      <DataTable 
        data={schedule} 
        columns={columns} 
        loading={loading}
        emptyMessage="No EMI schedule available"
      />
    </div>
  )
}
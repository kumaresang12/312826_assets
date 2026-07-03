import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_loan_emi_schedule, get_loan } from '../api-client'
import type { EmiScheduleItem, LoanResponse, EmiStatus } from '../types'

export default function EmiSchedulePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [schedule, setSchedule] = useState<EmiScheduleItem[]>([])
  const [loan, setLoan] = useState<LoanResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    const loadData = async () => {
      try {
        const [scheduleData, loanData] = await Promise.all([
          get_loan_emi_schedule(id),
          get_loan(id)
        ])
        setSchedule(scheduleData.schedule.map(item => ({
          ...item,
          status: item.status as EmiStatus
        })))
        setLoan(loanData)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [id])

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN')}`
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-IN')
  }

  const columns: Column<EmiScheduleItem>[] = [
    { key: 'installment_number', header: 'EMI #' },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (value) => formatDate(String(value))
    },
    {
      key: 'principal_amount',
      header: 'Principal',
      render: (value) => <span className="currency">{formatCurrency(Number(value))}</span>
    },
    {
      key: 'interest_amount',
      header: 'Interest',
      render: (value) => <span className="currency">{formatCurrency(Number(value))}</span>
    },
    {
      key: 'total_amount',
      header: 'Total EMI',
      render: (value) => <span className="currency">{formatCurrency(Number(value))}</span>
    },
    {
      key: 'outstanding_balance',
      header: 'Outstanding',
      render: (value) => <span className="currency">{formatCurrency(Number(value))}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    }
  ]

  if (loading) return <div className="loading">Loading EMI schedule...</div>
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">EMI Schedule</h1>
        <p className="page-subtitle">Loan payment schedule and status</p>
      </div>

      {loan && (
        <div className="card">
          <h3>Loan Details</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            <div>
              <strong>Loan #:</strong>
              <br />
              <span className="loan-number">{loan.loan_number}</span>
            </div>
            <div>
              <strong>Customer:</strong>
              <br />
              {loan.customer_name}
            </div>
            <div>
              <strong>Principal:</strong>
              <br />
              <span className="currency">{formatCurrency(loan.principal_amount)}</span>
            </div>
            <div>
              <strong>Interest Rate:</strong>
              <br />
              {loan.interest_rate}%
            </div>
            <div>
              <strong>Outstanding:</strong>
              <br />
              <span className="currency">{formatCurrency(loan.outstanding_balance)}</span>
            </div>
            <div>
              <strong>Status:</strong>
              <br />
              <span className={`status-pill status-${loan.status}`}>{loan.status}</span>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3>Payment Schedule</h3>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
        <DataTable data={schedule} columns={columns} />
      </div>
    </div>
  )
}
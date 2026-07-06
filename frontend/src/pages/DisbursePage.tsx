import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_loan, disburse_loan } from '../api-client'
import type { LoanResponse } from '../types'

export default function DisbursePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [loan, setLoan] = useState<LoanResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({
    bank_account_id: '',
    disbursement_date: new Date().toISOString().split('T')[0]
  })

  useEffect(() => {
    if (!id) return
    const loadLoan = async () => {
      try {
        setLoading(true)
        const data = await get_loan(id)
        setLoan(data)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadLoan()
  }, [id])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return
    try {
      setSubmitting(true)
      await disburse_loan(id, form)
      navigate('/loans')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div className="loading">Loading loan...</div>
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

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Disburse Loan</h2>
        <button className="button button-secondary" onClick={() => navigate('/loans')}>
          Back to Loans
        </button>
      </div>

      <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <h3>Loan Details</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
          <div>
            <strong>Loan Number:</strong> {loan.loan_number}
          </div>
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
            <strong>Status:</strong> <span className={`badge badge-${loan.status}`}>{loan.status}</span>
          </div>
        </div>
      </div>

      <div className="card" style={{ padding: '1.5rem' }}>
        <h3>Disbursement Details</h3>
        <form onSubmit={handleSubmit} style={{ marginTop: '1rem' }}>
          <div className="form-group">
            <label className="label">Bank Account ID <span className="required">*</span></label>
            <input
              type="text"
              className="input"
              required
              value={form.bank_account_id}
              onChange={(e) => setForm(prev => ({ ...prev, bank_account_id: e.target.value }))}
              placeholder="Enter bank account identifier"
            />
          </div>
          <div className="form-group">
            <label className="label">Disbursement Date</label>
            <input
              type="date"
              className="input"
              value={form.disbursement_date}
              onChange={(e) => setForm(prev => ({ ...prev, disbursement_date: e.target.value }))}
            />
          </div>
          <div className="form-actions">
            <button type="button" className="button button-secondary" onClick={() => navigate('/loans')}>
              Cancel
            </button>
            <button type="submit" className="button button-success" disabled={submitting}>
              {submitting ? 'Disbursing...' : 'Disburse Loan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
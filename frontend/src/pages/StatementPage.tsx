import { useParams, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { get_loan, get_loan_statement } from '../api-client'
import type { LoanResponse, LoanStatementResponse } from '../types'
export default function StatementPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [loan, setLoan] = useState<LoanResponse | null>(null)
  const [statement, setStatement] = useState<LoanStatementResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    const load = async () => {
      if (!id) return
      try {
        const [loanData, statementData] = await Promise.all([
          get_loan(id),
          get_loan_statement(id)
        ])
        setLoan(loanData)
        setStatement(statementData)
      } catch (e) {
        setError((e as Error).message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id])
  if (loading) return <div className="loading">Loading...</div>
  if (error) return <div className="error">{error}</div>
  if (!loan) return <div className="error">Loan not found</div>
  return (
    <div className="page">
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
        <h1>Loan Statement</h1>
        <button className="btn btn-primary" onClick={() => navigate(`/loans/${id}/foreclosure`)}>Foreclosure Quote</button>
      </div>
      <div className="card">
        <h2>Loan Details</h2>
        <p><strong>ID:</strong> {loan.id}</p>
        <p><strong>Amount:</strong> ₹{loan.loan_amount.toLocaleString()}</p>
        <p><strong>Interest Rate:</strong> {loan.interest_rate}%</p>
        <p><strong>Status:</strong> {loan.status}</p>
      </div>
      {statement && (
        <div className="card">
          <h2>Statement Summary</h2>
          <p><strong>Loan ID:</strong> {statement.loan_id}</p>
          <p><strong>Customer ID:</strong> {statement.customer_id}</p>
          <p><strong>Principal Amount:</strong> ₹{statement.principal_amount.toLocaleString()}</p>
          <p><strong>Interest Rate:</strong> {statement.interest_rate}%</p>
          <p><strong>Statement Date:</strong> {new Date(statement.statement_date).toLocaleDateString()}</p>
        </div>
      )}
    </div>
  )
}
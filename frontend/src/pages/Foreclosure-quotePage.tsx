import { useParams, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { get_foreclosure_quote } from '../api-client'
import type { ForeclosureQuoteResponse } from '../types'
export default function ForeclosureQuotePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [quote, setQuote] = useState<ForeclosureQuoteResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    const load = async () => {
      if (!id) return
      try {
        const data = await get_foreclosure_quote(id)
        setQuote(data)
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
  if (!quote) return <div className="error">Quote not found</div>
  return (
    <div className="page">
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
        <h1>Foreclosure Quote</h1>
      </div>
      <div className="card">
        <p><strong>Loan ID:</strong> {quote.loan_id}</p>
        <p><strong>Principal Outstanding:</strong> ₹{quote.principal_outstanding.toLocaleString()}</p>
        <p><strong>Interest Outstanding:</strong> ₹{quote.interest_outstanding.toLocaleString()}</p>
        <p><strong>Foreclosure Charges:</strong> ₹{quote.foreclosure_charges.toLocaleString()}</p>
        <p><strong>Total Amount:</strong> ₹{quote.total_amount.toLocaleString()}</p>
        <p><strong>Valid Until:</strong> {new Date(quote.valid_until).toLocaleDateString()}</p>
      </div>
    </div>
  )
}
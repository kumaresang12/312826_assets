import { useParams, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { calculate_emi } from '../api-client'
import type { EmiCalculateResponse } from '../types'
export default function CalculatePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [principal, setPrincipal] = useState('')
  const [rate, setRate] = useState('')
  const [tenure, setTenure] = useState('')
  const [result, setResult] = useState<EmiCalculateResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const handleCalculate = async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    try {
      const data = await calculate_emi(id, {
        principal: Number(principal),
        interest_rate: Number(rate),
        tenure_months: Number(tenure)
      })
      setResult(data)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }
  return (
    <div className="page">
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
        <h1>EMI Calculator</h1>
      </div>
      <div className="card">
        <div className="form-group">
          <label>Principal Amount</label>
          <input type="number" value={principal} onChange={e => setPrincipal(e.target.value)} placeholder="Enter principal" />
        </div>
        <div className="form-group">
          <label>Interest Rate (%)</label>
          <input type="number" value={rate} onChange={e => setRate(e.target.value)} placeholder="Enter rate" />
        </div>
        <div className="form-group">
          <label>Tenure (Months)</label>
          <input type="number" value={tenure} onChange={e => setTenure(e.target.value)} placeholder="Enter tenure" />
        </div>
        <button className="btn btn-primary" onClick={handleCalculate} disabled={loading}>
          {loading ? 'Calculating...' : 'Calculate'}
        </button>
        {error && <div className="error">{error}</div>}
        {result && (
          <div className="result">
            <p><strong>Monthly EMI:</strong> ₹{result.emi_amount.toLocaleString()}</p>
            <p><strong>Total Interest:</strong> ₹{result.total_interest.toLocaleString()}</p>
            <p><strong>Total Amount:</strong> ₹{result.total_amount.toLocaleString()}</p>
          </div>
        )}
      </div>
    </div>
  )
}
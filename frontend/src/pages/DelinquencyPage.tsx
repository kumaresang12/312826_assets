import { useState, useEffect } from 'react'
import { get_delinquency_report } from '../api-client'
import type { DelinquencyReport } from '../types'
export default function DelinquencyPage() {
  const [data, setData] = useState<DelinquencyReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    const load = async () => {
      try {
        const res = await get_delinquency_report()
        setData(res)
      } catch (e) {
        setError((e as Error).message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])
  return (
    <div className="page">
      <div className="page-header">
        <h1>Delinquency Report</h1>
      </div>
      {loading && <div className="loading">Loading...</div>}
      {error && <div className="error">{error}</div>}
      {!loading && !error && data && (
        <div className="stats-grid">
          <div className="stat-card">
            <h3>Total Delinquent Loans</h3>
            <p className="stat-value">{data.total_delinquent_loans}</p>
          </div>
          <div className="stat-card">
            <h3>Delinquent Amount</h3>
            <p className="stat-value">₹{data.total_delinquent_amount?.toLocaleString()}</p>
          </div>
          <div className="stat-card">
            <h3>Delinquency Rate</h3>
            <p className="stat-value">{data.delinquency_rate}%</p>
          </div>
        </div>
      )}
    </div>
  )
}
import { useState, useEffect } from 'react'
import { get_portfolio_summary_report } from '../api-client'
import type { PortfolioSummaryReport } from '../types'
export default function PortfolioSummaryPage() {
  const [data, setData] = useState<PortfolioSummaryReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    const load = async () => {
      try {
        const res = await get_portfolio_summary_report()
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
        <h1>Portfolio Summary</h1>
      </div>
      {loading && <div className="loading">Loading...</div>}
      {error && <div className="error">{error}</div>}
      {!loading && !error && data && (
        <div className="stats-grid">
          <div className="stat-card">
            <h3>Total Loans</h3>
            <p className="stat-value">{data.total_loans}</p>
          </div>
          <div className="stat-card">
            <h3>Total Outstanding</h3>
            <p className="stat-value">₹{data.total_outstanding?.toLocaleString()}</p>
          </div>
          <div className="stat-card">
            <h3>Active Loans</h3>
            <p className="stat-value">{data.active_loans}</p>
          </div>
          <div className="stat-card">
            <h3>Average Loan Size</h3>
            <p className="stat-value">₹{data.average_loan_size?.toLocaleString()}</p>
          </div>
        </div>
      )}
    </div>
  )
}
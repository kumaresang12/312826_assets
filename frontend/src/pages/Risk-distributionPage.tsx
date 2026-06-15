import { useState, useEffect } from 'react'
import { get_risk_distribution } from '../api-client'
import type { RiskDistributionData } from '../types'
export default function RiskDistributionPage() {
  const [data, setData] = useState<RiskDistributionData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    const load = async () => {
      try {
        const res = await get_risk_distribution()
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
        <h1>Risk Distribution</h1>
      </div>
      {loading && <div className="loading">Loading...</div>}
      {error && <div className="error">{error}</div>}
      {!loading && !error && data && (
        <div className="stats-grid">
          <div className="stat-card">
            <h3>Low Risk</h3>
            <p className="stat-value">{data.low_risk_count}</p>
            <p className="stat-label">{data.low_risk_percentage}%</p>
          </div>
          <div className="stat-card">
            <h3>Medium Risk</h3>
            <p className="stat-value">{data.medium_risk_count}</p>
            <p className="stat-label">{data.medium_risk_percentage}%</p>
          </div>
          <div className="stat-card">
            <h3>High Risk</h3>
            <p className="stat-value">{data.high_risk_count}</p>
            <p className="stat-label">{data.high_risk_percentage}%</p>
          </div>
        </div>
      )}
    </div>
  )
}
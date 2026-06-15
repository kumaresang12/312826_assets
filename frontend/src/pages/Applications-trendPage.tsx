import { useState, useEffect } from 'react'
import { get_applications_trend } from '../api-client'
import type { ApplicationsTrendData } from '../types'
export default function ApplicationsTrendPage() {
  const [data, setData] = useState<ApplicationsTrendData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('monthly')
  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const res = await get_applications_trend(period)
        setData(res)
      } catch (e) {
        setError((e as Error).message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [period])
  return (
    <div className="page">
      <div className="page-header">
        <h1>Applications Trend</h1>
      </div>
      <div className="filters">
        <select value={period} onChange={e => setPeriod(e.target.value as 'daily' | 'weekly' | 'monthly')}>
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
        </select>
      </div>
      {loading && <div className="loading">Loading...</div>}
      {error && <div className="error">{error}</div>}
      {!loading && !error && data && (
        <div className="card">
          <h2>Trend Data</h2>
          <div className="trend-chart">
            <p><strong>Period:</strong> {data.period}</p>
            <p><strong>Total Applications:</strong> {data.total_applications}</p>
            <p><strong>Approved:</strong> {data.approved_count}</p>
            <p><strong>Rejected:</strong> {data.rejected_count}</p>
            <p><strong>Pending:</strong> {data.pending_count}</p>
          </div>
        </div>
      )}
    </div>
  )
}
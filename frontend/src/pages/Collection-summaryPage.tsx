import { useState, useEffect } from 'react'
import { get_collection_summary_report } from '../api-client'
import type { CollectionSummaryReport } from '../types'
export default function CollectionSummaryPage() {
  const [data, setData] = useState<CollectionSummaryReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const res = await get_collection_summary_report(startDate || '', endDate || undefined)
        setData(res)
      } catch (e) {
        setError((e as Error).message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [startDate, endDate])
  return (
    <div className="page">
      <div className="page-header">
        <h1>Collection Summary</h1>
      </div>
      <div className="filters">
        <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} placeholder="Start Date" />
        <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} placeholder="End Date" />
      </div>
      {loading && <div className="loading">Loading...</div>}
      {error && <div className="error">{error}</div>}
      {!loading && !error && data && (
        <div className="stats-grid">
          <div className="stat-card">
            <h3>Total Collections</h3>
            <p className="stat-value">₹{data.total_collections?.toLocaleString()}</p>
          </div>
          <div className="stat-card">
            <h3>Total Amount Due</h3>
            <p className="stat-value">₹{data.total_amount_due?.toLocaleString()}</p>
          </div>
          <div className="stat-card">
            <h3>Overdue Amount</h3>
            <p className="stat-value">₹{data.overdue_amount?.toLocaleString()}</p>
          </div>
        </div>
      )}
    </div>
  )
}
import { useState, useEffect } from 'react'
import { get_disbursement_summary_report } from '../api-client'
import type { DisbursementSummaryReport } from '../types'
export default function DisbursementSummaryPage() {
  const [data, setData] = useState<DisbursementSummaryReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const res = await get_disbursement_summary_report(startDate || '', endDate || undefined)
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
        <h1>Disbursement Summary</h1>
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
            <h3>Total Disbursed</h3>
            <p className="stat-value">₹{data.total_amount?.toLocaleString()}</p>
          </div>
          <div className="stat-card">
            <h3>Total Disbursements</h3>
            <p className="stat-value">{data.total_disbursements}</p>
          </div>
          <div className="stat-card">
            <h3>Pending Disbursements</h3>
            <p className="stat-value">{data.pending_disbursements}</p>
          </div>
        </div>
      )}
    </div>
  )
}
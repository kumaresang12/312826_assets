import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_dashboard_stats } from '../api-client'
import type { DashboardStats } from '../types'

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    loadStats()
  }, [])

  const loadStats = async () => {
    try {
      setLoading(true)
      const data = await get_dashboard_stats()
      setStats(data)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN')}`
  }

  if (loading) {
    return (
      <div className="loading">
        <div>Loading dashboard...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="card">
        <div style={{ color: 'var(--danger)' }}>Error: {error}</div>
        <button className="btn btn-primary" onClick={loadStats}>Retry</button>
      </div>
    )
  }

  if (!stats) {
    return <div>No data available</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-outline" onClick={loadStats}>
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-value">{stats.total_applications}</div>
          <div className="stat-label">Total Applications</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/applications?status=pending')}>
          <div className="stat-value">{stats.pending_applications}</div>
          <div className="stat-label">Pending Applications</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/applications?status=under_review')}>
          <div className="stat-value">{stats.approved_applications}</div>
          <div className="stat-label">Approved Applications</div>
        </div>

        <div className="stat-card">
          <div className="stat-value">{stats.rejected_applications}</div>
          <div className="stat-label">Rejected Applications</div>
        </div>

        <div className="stat-card">
          <div className="stat-value">{formatCurrency(stats.total_disbursed)}</div>
          <div className="stat-label">Total Disbursed</div>
        </div>

        <div className="stat-card">
          <div className="stat-value">{stats.pending_disbursements}</div>
          <div className="stat-label">Pending Disbursements</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/payments?status=overdue')}>
          <div className="stat-value">{stats.overdue_payments}</div>
          <div className="stat-label">Overdue Payments</div>
        </div>

        <div className="stat-card">
          <div className="stat-value">{formatCurrency(stats.collections_this_month)}</div>
          <div className="stat-label">Collections This Month</div>
        </div>
      </div>
    </div>
  )
}
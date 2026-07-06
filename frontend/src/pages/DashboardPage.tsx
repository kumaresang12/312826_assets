import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_dashboard_stats } from '../api-client'
import type { DashboardStatsResponse } from '../types'

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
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
    loadStats()
  }, [])

  if (loading) {
    return <div className="loading">Loading dashboard...</div>
  }

  if (error) {
    return <div className="error">Error loading dashboard: {error}</div>
  }

  if (!stats) {
    return <div className="empty-state">No dashboard data available</div>
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0
    }).format(amount)
  }

  return (
    <div>
      <div className="stats-grid">
        <div 
          className="stat-card customers"
          onClick={() => navigate('/customers')}
        >
          <div className="stat-label">Total Customers</div>
          <div className="stat-value">{stats.total_customers}</div>
        </div>

        <div 
          className="stat-card active-loans"
          onClick={() => navigate('/loans?status=active')}
        >
          <div className="stat-label">Active Loans</div>
          <div className="stat-value">{stats.active_loans}</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Total Disbursed</div>
          <div className="stat-value currency">{formatCurrency(stats.total_disbursed)}</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Outstanding Amount</div>
          <div className="stat-value currency">{formatCurrency(stats.outstanding_amount)}</div>
        </div>

        <div 
          className="stat-card overdue"
          onClick={() => navigate('/loans?status=overdue')}
        >
          <div className="stat-label">Overdue Loans</div>
          <div className="stat-value">{stats.overdue_loans}</div>
        </div>

        <div className="stat-card overdue">
          <div className="stat-label">Overdue Amount</div>
          <div className="stat-value currency">{formatCurrency(stats.overdue_amount)}</div>
        </div>

        <div 
          className="stat-card pending"
          onClick={() => navigate('/applications?status=pending')}
        >
          <div className="stat-label">Pending Applications</div>
          <div className="stat-value">{stats.pending_applications}</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Collections This Month</div>
          <div className="stat-value currency">{formatCurrency(stats.collections_this_month)}</div>
        </div>
      </div>
    </div>
  )
}
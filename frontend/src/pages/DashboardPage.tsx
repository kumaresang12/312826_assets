import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_analytics_dashboard } from '../api-client'
import type { AnalyticsResponse } from '../types'

export default function DashboardPage() {
  const navigate = useNavigate()
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const [period, setPeriod] = useState<'7d' | '30d' | '90d' | '1y'>('30d')

  const loadAnalytics = async () => {
    try {
      setLoading(true)
      const data = await get_analytics_dashboard({ period })
      setAnalytics(data)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAnalytics()
  }, [period])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const formatCurrency = (amount: number) => {
    return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`
  }

  const formatPercent = (value: number) => {
    return `${value.toFixed(1)}%`
  }

  const formatActivityTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      hour: 'numeric', 
      minute: '2-digit'
    })
  }

  const handleTotalApplicationsClick = () => {
    navigate('/applications')
  }

  const handlePendingReviewClick = () => {
    navigate('/applications?status=under_review')
  }

  const handleOverdueLoansClick = () => {
    navigate('/loans?overdue=true')
  }

  if (loading) {
    return <div className="loading">Loading dashboard...</div>
  }

  if (!analytics) {
    return <div className="empty-state">Failed to load dashboard data</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Loan portfolio overview and key metrics</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Period</h2>
          <button className="btn btn-secondary" onClick={() => loadAnalytics()}>
            Refresh
          </button>
        </div>
        
        <div style={{ marginBottom: '24px' }}>
          <select 
            className="select"
            value={period}
            onChange={(e) => setPeriod(e.target.value as any)}
            style={{ maxWidth: '200px' }}
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="1y">Last Year</option>
          </select>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={handleTotalApplicationsClick}>
          <div className="stat-value">{analytics.total_applications.toLocaleString()}</div>
          <div className="stat-label">Total Applications</div>
        </div>

        <div className="stat-card" onClick={handlePendingReviewClick}>
          <div className="stat-value">{(analytics.total_applications - analytics.total_approved - analytics.total_declined).toLocaleString()}</div>
          <div className="stat-label">Pending Review</div>
        </div>

        <div className="stat-card">
          <div className="stat-value">{formatPercent(analytics.approval_rate)}</div>
          <div className="stat-label">Approval Rate</div>
        </div>

        <div className="stat-card">
          <div className="stat-value">{formatCurrency(analytics.average_loan_amount)}</div>
          <div className="stat-label">Average Loan Amount</div>
        </div>

        <div className="stat-card">
          <div className="stat-value">{formatCurrency(analytics.total_portfolio_value)}</div>
          <div className="stat-label">Total Portfolio Value</div>
        </div>

        <div className="stat-card">
          <div className="stat-value">{analytics.active_loans_count.toLocaleString()}</div>
          <div className="stat-label">Active Loans</div>
        </div>

        <div className="stat-card" onClick={handleOverdueLoansClick}>
          <div className="stat-value">{analytics.overdue_loans_count.toLocaleString()}</div>
          <div className="stat-label">Overdue Loans</div>
        </div>

        <div className="stat-card">
          <div className="stat-value">{formatCurrency(analytics.payments_this_month)}</div>
          <div className="stat-label">Payments This Month</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recent Activity</h2>
        </div>
        
        {analytics.recent_activity.length === 0 ? (
          <div className="empty-state">No recent activity</div>
        ) : (
          <ul className="activity-list">
            {analytics.recent_activity.map((activity, index) => (
              <li key={index} className="activity-item">
                <div className="activity-description">
                  <strong>{activity.type.replace('_', ' ')}</strong> - {activity.description}
                  <div className="activity-time">{formatActivityTime(activity.timestamp)}</div>
                </div>
                {activity.amount && (
                  <div className="activity-amount">
                    {formatCurrency(activity.amount)}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {toast && (
        <div className="toast toast-error">
          {toast}
        </div>
      )}
    </div>
  )
}
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_revenue_dashboard } from '../api-client'
import type { RevenueDashboardResponse } from '../types'

export default function DashboardPage() {
  const [dashboard, setDashboard] = useState<RevenueDashboardResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [period, setPeriod] = useState('30d')
  const navigate = useNavigate()

  useEffect(() => {
    loadDashboard()
  }, [period])

  const loadDashboard = async () => {
    setLoading(true)
    try {
      const data = await get_revenue_dashboard(period)
      setDashboard(data)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (amount: number) => 
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount)

  if (loading) return <div className="loading">Loading dashboard...</div>
  if (error) return <div className="error">{error}</div>
  if (!dashboard) return <div className="error">No data available</div>

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Period</label>
            <select 
              className="select" 
              value={period} 
              onChange={(e) => setPeriod(e.target.value)}
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
              <option value="1y">Last year</option>
            </select>
          </div>
        </div>
        <button className="btn btn-primary" onClick={loadDashboard}>
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/invoices')}>
          <div className="stat-label">Total Revenue</div>
          <div className="stat-value currency">{formatCurrency(dashboard.total_revenue)}</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/invoices?status=sent,overdue')}>
          <div className="stat-label">Outstanding A/R</div>
          <div className="stat-value currency">{formatCurrency(dashboard.outstanding_ar)}</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-label">Days Sales Outstanding</div>
          <div className="stat-value">{dashboard.days_sales_outstanding.toFixed(1)}</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-label">Claim Submission Rate</div>
          <div className="stat-value">{(dashboard.claim_submission_rate * 100).toFixed(1)}%</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/invoices?status=sent,overdue')}>
          <div className="stat-label">Pending Invoices</div>
          <div className="stat-value">{dashboard.pending_invoices_count}</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/invoices?status=overdue')}>
          <div className="stat-label">Overdue Invoices</div>
          <div className="stat-value">{dashboard.overdue_invoices_count}</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/claims?status=pending')}>
          <div className="stat-label">Pending Claims</div>
          <div className="stat-value">{dashboard.pending_claims_count}</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/claims?status=denied')}>
          <div className="stat-label">Denied Claims</div>
          <div className="stat-value">{dashboard.denied_claims_count}</div>
        </div>
      </div>
    </>
  )
}
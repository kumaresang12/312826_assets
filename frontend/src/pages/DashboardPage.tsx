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
    const loadStats = async () => {
      try {
        const data = await get_dashboard_stats()
        setStats(data)
      } catch (e) {
        setError((e as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadStats()
  }, [])

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount)
  }

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="card">
        <div className="error">Error loading dashboard: {error}</div>
      </div>
    )
  }

  if (!stats) return null

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Overview of loan management system</p>
      </div>

      <div className="stats-grid">
        <div 
          className="stat-card"
          onClick={() => navigate('/customers?status=active')}
        >
          <div className="stat-label">Total Customers</div>
          <div className="stat-value">{stats.total_customers.toLocaleString()}</div>
        </div>

        <div 
          className="stat-card"
          onClick={() => navigate('/applications?status=submitted&status=under_review')}
        >
          <div className="stat-label">Pending Applications</div>
          <div className="stat-value">{stats.pending_applications.toLocaleString()}</div>
        </div>

        <div 
          className="stat-card"
          onClick={() => navigate('/loans?status=active')}
        >
          <div className="stat-label">Active Loans</div>
          <div className="stat-value">{stats.active_loans.toLocaleString()}</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Total Disbursed</div>
          <div className="stat-value stat-currency">{formatCurrency(stats.total_disbursed)}</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Monthly Collections</div>
          <div className="stat-value stat-currency">{formatCurrency(stats.monthly_collections)}</div>
        </div>

        <div 
          className="stat-card"
          onClick={() => navigate('/loans')}
        >
          <div className="stat-label">Overdue Amount</div>
          <div className="stat-value" style={{ color: stats.overdue_amount > 0 ? 'var(--error)' : 'var(--gray-900)' }}>
            {formatCurrency(stats.overdue_amount)}
          </div>
        </div>
      </div>
    </div>
  )
}
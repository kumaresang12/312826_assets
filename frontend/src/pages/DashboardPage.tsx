import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_dashboard_stats, get_leave_requests } from '../api-client'
import type { DashboardStatsResponse, LeaveRequestResponse } from '../types'

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null)
  const [recentRequests, setRecentRequests] = useState<LeaveRequestResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadData = async () => {
    try {
      setLoading(true)
      const [statsData, requestsData] = await Promise.all([
        get_dashboard_stats(),
        get_leave_requests({ page_size: 5 })
      ])
      setStats(statsData)
      setRecentRequests(requestsData.requests)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleStatCardClick = (type: string) => {
    switch (type) {
      case 'pending':
        navigate('/requests?status=SUBMITTED')
        break
      case 'approved':
        navigate('/requests?status=APPROVED')
        break
      case 'balances':
        navigate('/balances')
        break
      default:
        navigate('/requests')
    }
  }

  if (loading) {
    return (
      <div className="loading">Loading dashboard...</div>
    )
  }

  if (error) {
    return (
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <div className="card">
          <div className="card-content">
            <p style={{ color: 'var(--error)' }}>Error: {error}</p>
            <button className="btn btn-primary" onClick={loadData}>
              Retry
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Overview of your leave status and recent activity</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => handleStatCardClick('pending')}>
          <div className="stat-value">{stats?.pending_requests ?? 0}</div>
          <div className="stat-label">Pending Requests</div>
        </div>
        <div className="stat-card" onClick={() => handleStatCardClick('approved')}>
          <div className="stat-value">{stats?.approved_requests ?? 0}</div>
          <div className="stat-label">Approved Requests</div>
        </div>
        <div className="stat-card" onClick={() => handleStatCardClick('balances')}>
          <div className="stat-value">{stats?.total_leave_days_used ?? 0}</div>
          <div className="stat-label">Days Used</div>
        </div>
        <div className="stat-card" onClick={() => handleStatCardClick('balances')}>
          <div className="stat-value">{stats?.total_leave_days_remaining ?? 0}</div>
          <div className="stat-label">Days Remaining</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats?.team_on_leave_today ?? 0}</div>
          <div className="stat-label">Team On Leave Today</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="card-title">Recent Leave Requests</div>
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + New Request
          </button>
        </div>
        <div className="card-content">
          {recentRequests.length === 0 ? (
            <div className="empty-state">
              <p>No recent requests</p>
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Dates</th>
                  <th>Days</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {recentRequests.map((request) => (
                  <tr key={request.id}>
                    <td>{request.leave_type}</td>
                    <td>{request.start_date} - {request.end_date}</td>
                    <td>{request.total_days}</td>
                    <td>
                      <span className={`status-badge status-${request.status.toLowerCase()}`}>
                        {request.status}
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => navigate(`/requests/${request.id}`)}
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {toast && (
        <div className="toast toast-success">
          {toast}
        </div>
      )}
    </div>
  )
}
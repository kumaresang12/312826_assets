import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_purchase_requests, get_approvals } from '../api-client'

function DashboardPage() {
  const navigate = useNavigate()
  const [stats, setStats] = useState({
    totalRequests: 0,
    pendingApprovals: 0,
    activeOrders: 0,
    totalVendors: 0
  })
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    loadStats()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadStats = async () => {
    try {
      setLoading(true)
      const [requestsData, approvalsData] = await Promise.all([
        get_purchase_requests({ page_size: 1 }),
        get_approvals({ status: 'pending', page_size: 1 })
      ])
      
      setStats({
        totalRequests: requestsData.total,
        pendingApprovals: approvalsData.total,
        activeOrders: 0,
        totalVendors: 0
      })
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleRefresh = () => {
    loadStats()
  }

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
        </div>
        <div className="stats-grid">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card stat-card">
              <div className="loading-skeleton" style={{ height: '32px', width: '60px', marginBottom: '8px' }}></div>
              <div className="loading-skeleton" style={{ height: '14px', width: '120px' }}></div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <div className="page-actions">
          <button onClick={handleRefresh} className="btn btn-secondary">
            Refresh
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="card stat-card" onClick={() => navigate('/requests')}>
          <div className="stat-number">{stats.totalRequests}</div>
          <div className="stat-label">Recent Requests</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/approvals?status=pending')}>
          <div className="stat-number">{stats.pendingApprovals}</div>
          <div className="stat-label">Pending Approvals</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/orders?status=sent,acknowledged')}>
          <div className="stat-number">{stats.activeOrders}</div>
          <div className="stat-label">Active Orders</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/vendors')}>
          <div className="stat-number">{stats.totalVendors}</div>
          <div className="stat-label">Total Vendors</div>
        </div>
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}

export default DashboardPage
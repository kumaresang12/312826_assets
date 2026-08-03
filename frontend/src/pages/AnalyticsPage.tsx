import React, { useState, useEffect } from 'react'
import { get_analytics } from '../api-client'
import type { AnalyticsResponse } from '../types'

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState({
    start_date: '',
    end_date: ''
  })
  const [toast, setToast] = useState<string | null>(null)

  const loadAnalytics = async () => {
    setLoading(true)
    try {
      const params: any = {}
      if (filters.start_date) params.start_date = filters.start_date
      if (filters.end_date) params.end_date = filters.end_date
      
      const data = await get_analytics(params)
      setAnalytics(data)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAnalytics()
  }, [])

  const handleRefresh = () => {
    loadAnalytics()
  }

  const handleDateFilter = () => {
    loadAnalytics()
  }

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  if (loading) {
    return <div className="loading">Loading analytics...</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Application Analytics</h1>
        <button className="btn btn-secondary" onClick={handleRefresh}>
          Refresh Data
        </button>
      </div>
      
      {toast && <div className="toast error">{toast}</div>}
      
      <div className="filters-section">
        <h3>Date Range Filter</h3>
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Start Date</label>
            <input
              type="date"
              className="form-input"
              value={filters.start_date}
              onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
            />
          </div>
          
          <div className="form-group">
            <label className="form-label">End Date</label>
            <input
              type="date"
              className="form-input"
              value={filters.end_date}
              onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
            />
          </div>
          
          <div className="form-group" style={{ display: 'flex', alignItems: 'end' }}>
            <button className="btn btn-primary" onClick={handleDateFilter}>
              Apply Filter
            </button>
          </div>
        </div>
      </div>
      
      {analytics && (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-value">{analytics.total_applications}</div>
              <div className="stat-label">Total Applications</div>
            </div>
            
            <div className="stat-card">
              <div className="stat-value">{analytics.applications_by_status.submitted || 0}</div>
              <div className="stat-label">Submitted</div>
            </div>
            
            <div className="stat-card">
              <div className="stat-value">{analytics.applications_by_status.under_review || 0}</div>
              <div className="stat-label">Under Review</div>
            </div>
            
            <div className="stat-card">
              <div className="stat-value">{analytics.applications_by_status.approved || 0}</div>
              <div className="stat-label">Approved</div>
            </div>
            
            <div className="stat-card">
              <div className="stat-value">{analytics.applications_by_status.rejected || 0}</div>
              <div className="stat-label">Rejected</div>
            </div>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem' }}>
            <div className="card">
              <h2 className="card-title">Applications by Program</h2>
              
              {analytics.applications_by_program.length > 0 ? (
                <div>
                  {analytics.applications_by_program.slice(0, 10).map((item, index) => (
                    <div key={index} style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      alignItems: 'center',
                      padding: '0.75rem 0',
                      borderBottom: index < 9 ? '1px solid var(--border)' : 'none'
                    }}>
                      <span>{item.program_name || 'Unknown Program'}</span>
                      <span style={{ 
                        background: 'var(--primary)', 
                        color: 'white',
                        padding: '0.25rem 0.5rem',
                        borderRadius: '4px',
                        fontSize: '0.875rem'
                      }}>
                        {item.count || 0}
                      </span>
                    </div>
                  ))}
                  {analytics.applications_by_program.length > 10 && (
                    <p style={{ color: 'var(--text-secondary)', marginTop: '1rem' }}>
                      ... and {analytics.applications_by_program.length - 10} more
                    </p>
                  )}
                </div>
              ) : (
                <p style={{ color: 'var(--text-secondary)' }}>No program data available</p>
              )}
            </div>
            
            <div className="card">
              <h2 className="card-title">Recent Activity</h2>
              
              {analytics.recent_activity.length > 0 ? (
                <div>
                  {analytics.recent_activity.slice(0, 7).map((item, index) => (
                    <div key={index} style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      alignItems: 'center',
                      padding: '0.75rem 0',
                      borderBottom: index < 6 ? '1px solid var(--border)' : 'none'
                    }}>
                      <span>{item.date ? new Date(item.date).toLocaleDateString() : 'Unknown Date'}</span>
                      <span style={{ 
                        background: 'var(--accent)', 
                        color: 'white',
                        padding: '0.25rem 0.5rem',
                        borderRadius: '4px',
                        fontSize: '0.875rem'
                      }}>
                        {item.applications_count || 0} applications
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ color: 'var(--text-secondary)' }}>No recent activity data available</p>
              )}
            </div>
          </div>
        </>
      )}
      
      {!analytics && !loading && (
        <div className="empty-state">
          <h3>No Analytics Data</h3>
          <p>Unable to load analytics data at this time.</p>
        </div>
      )}
    </div>
  )
}
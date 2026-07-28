import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_metrics } from '../api-client'
import type { MetricsResponse } from '../types'

export default function MetricsPage() {
  const navigate = useNavigate()
  const [metrics, setMetrics] = useState<MetricsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadMetrics = async () => {
    try {
      setLoading(true)
      const response = await get_metrics()
      setMetrics(response)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadMetrics()
  }, [])

  if (loading) {
    return <div className="loading">Loading metrics...</div>
  }

  if (error) {
    return (
      <div className="error">
        Error loading metrics: {error}
        <button className="btn btn-primary" onClick={loadMetrics} style={{ marginLeft: '1rem' }}>
          Retry
        </button>
      </div>
    )
  }

  if (!metrics) {
    return <div className="loading">No metrics available</div>
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1 style={{ margin: 0 }}>Dashboard</h1>
        <button className="btn btn-primary" onClick={loadMetrics}>
          Refresh
        </button>
      </div>

      <div className="metrics-grid">
        <div 
          className="metric-card"
          onClick={() => navigate('/kb-drafts?status=manual_review')}
        >
          <div className="metric-value">{metrics.review_queue_count}</div>
          <div className="metric-label">Pending Review</div>
        </div>

        <div 
          className="metric-card"
          onClick={() => navigate('/kb-drafts?status=approved')}
        >
          <div className="metric-value">{metrics.approved_count}</div>
          <div className="metric-label">Approved Drafts</div>
        </div>

        <div 
          className="metric-card"
          onClick={() => navigate('/kb-drafts?status=rejected')}
        >
          <div className="metric-value">{metrics.rejected_count}</div>
          <div className="metric-label">Rejected Drafts</div>
        </div>

        <div className="metric-card">
          <div className="metric-value">{metrics.generation_success_rate.toFixed(1)}%</div>
          <div className="metric-label">Success Rate</div>
        </div>

        <div className="metric-card">
          <div className="metric-value">{metrics.average_accuracy.toFixed(1)}%</div>
          <div className="metric-label">Average Accuracy</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Category Coverage</h2>
        </div>
        <div className="card-content">
          {metrics.categories.length > 0 ? (
            <div style={{ display: 'grid', gap: '1rem' }}>
              {metrics.categories.map((category, index) => (
                <div key={index} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', background: 'var(--gray-50)', borderRadius: 'var(--border-radius)' }}>
                  <div>
                    <div style={{ fontWeight: '600', marginBottom: '0.25rem' }}>{category.name}</div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>
                      {category.draft_count} drafts
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '1.25rem', fontWeight: '600', color: 'var(--primary-color)' }}>
                      {category.coverage_percentage.toFixed(1)}%
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--gray-600)' }}>
                      Coverage
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-title">No categories found</div>
              <p>No KB drafts have been generated yet.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
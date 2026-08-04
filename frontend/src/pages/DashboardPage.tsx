import { useState, useEffect } from 'react'
import { get_stats, get_categories } from '../api-client'
import type { StatsResponse, CategoryResponse } from '../types'

export default function DashboardPage() {
  const [stats, setStats] = useState<StatsResponse | null>(null)
  const [categories, setCategories] = useState<CategoryResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)
      const [statsData, categoriesData] = await Promise.all([
        get_stats(),
        get_categories()
      ])
      setStats(statsData)
      setCategories(categoriesData)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleRefresh = () => {
    loadData()
  }

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Statistics</h1>
          <p className="page-subtitle">Overview of your todos and categories</p>
        </div>
        <div className="loading">Loading statistics...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Statistics</h1>
          <p className="page-subtitle">Overview of your todos and categories</p>
        </div>
        <div className="error">Error loading statistics: {error}</div>
        <button className="button" onClick={handleRefresh}>Try Again</button>
      </div>
    )
  }

  if (!stats) return null

  const getCategoryColorClass = (color: string) => {
    switch (color) {
      case 'blue': return 'bg-blue-100 text-blue-800'
      case 'green': return 'bg-green-100 text-green-800'
      case 'red': return 'bg-red-100 text-red-800'
      case 'yellow': return 'bg-yellow-100 text-yellow-800'
      case 'purple': return 'bg-purple-100 text-purple-800'
      case 'gray': return 'bg-gray-100 text-gray-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
          <div>
            <h1 className="page-title">Statistics</h1>
            <p className="page-subtitle">Overview of your todos and categories</p>
          </div>
          <button className="button" onClick={handleRefresh}>
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{stats.total_todos}</div>
          <div className="stat-label">Total Todos</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.completed_todos}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.pending_todos}</div>
          <div className="stat-label">Pending</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.completion_rate.toFixed(1)}%</div>
          <div className="stat-label">Completion Rate</div>
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginBottom: '1rem', fontSize: '1.25rem', fontWeight: '600' }}>Categories Breakdown</h2>
        {stats.categories_with_counts && stats.categories_with_counts.length > 0 ? (
          <div style={{ display: 'grid', gap: '1rem' }}>
            {stats.categories_with_counts.map((item, index) => (
              <div key={index} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', background: '#f9fafb', borderRadius: '6px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  {item.category_color && (
                    <div className={`color-dot color-${item.category_color}`}></div>
                  )}
                  <span style={{ fontWeight: '500' }}>
                    {item.category_name || 'Uncategorized'}
                  </span>
                </div>
                <span style={{ fontWeight: '600', color: 'var(--primary-color)' }}>
                  {item.todo_count || 0} todos
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-state-text">No category data available</div>
          </div>
        )}
      </div>
    </div>
  )
}
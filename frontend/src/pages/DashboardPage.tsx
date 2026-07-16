import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_dashboard_stats } from '../api-client'
import type { DashboardStats, TestExecutionResponse } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function DashboardPage() {
  const navigate = useNavigate()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const loadStats = async () => {
    try {
      setLoading(true)
      const data = await get_dashboard_stats()
      setStats(data)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStats()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleRefresh = async () => {
    await loadStats()
    setToast('Dashboard refreshed')
  }

  const formatDuration = (seconds?: number | null): string => {
    if (!seconds) return 'N/A'
    if (seconds < 60) return `${seconds}s`
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    if (minutes < 60) return `${minutes}m ${remainingSeconds}s`
    const hours = Math.floor(minutes / 60)
    const remainingMinutes = minutes % 60
    return `${hours}h ${remainingMinutes}m`
  }

  const getStatusBadgeClass = (status: string): string => {
    switch (status) {
      case 'running': return 'badge-running'
      case 'passed': return 'badge-passed'
      case 'failed': return 'badge-failed'
      case 'cancelled': return 'badge-cancelled'
      default: return 'badge-cancelled'
    }
  }

  const getEnvironmentBadgeClass = (environment: string): string => {
    switch (environment) {
      case 'dev': return 'badge-dev'
      case 'staging': return 'badge-staging'
      case 'production': return 'badge-production'
      default: return 'badge-dev'
    }
  }

  const executionColumns: Column<TestExecutionResponse>[] = [
    { key: 'test_suite_name', header: 'Test Suite' },
    { key: 'service_name', header: 'Service' },
    {
      key: 'environment',
      header: 'Environment',
      render: (value) => (
        <span className={`badge ${getEnvironmentBadgeClass(String(value))}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`badge ${getStatusBadgeClass(String(value))}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'duration_seconds',
      header: 'Duration',
      render: (value) => formatDuration(value as number | null)
    },
    {
      key: 'started_at',
      header: 'Started',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button
          className="btn btn-sm btn-primary"
          onClick={() => navigate(`/executions/${row.id}`)}
        >
          Details
        </button>
      )
    }
  ]

  if (error) {
    return (
      <div className="card">
        <div style={{ color: 'var(--danger)', textAlign: 'center' }}>
          <p>Error loading dashboard: {error}</p>
          <button className="btn btn-primary" onClick={loadStats}>
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-primary" onClick={handleRefresh}>
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div
          className="stat-card"
          onClick={() => navigate('/test-suites')}
        >
          <div className="stat-value">{stats?.total_test_suites || 0}</div>
          <div className="stat-label">Total Test Suites</div>
        </div>
        <div
          className="stat-card"
          onClick={() => navigate('/test-suites?status=active')}
        >
          <div className="stat-value">{stats?.active_test_suites || 0}</div>
          <div className="stat-label">Active Test Suites</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats?.total_executions || 0}</div>
          <div className="stat-label">Total Executions</div>
        </div>
        <div
          className="stat-card"
          onClick={() => navigate('/executions?status=passed')}
        >
          <div className="stat-value">
            {stats?.success_rate ? `${Math.round(stats.success_rate)}%` : 'N/A'}
          </div>
          <div className="stat-label">Success Rate</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            {stats?.avg_execution_time ? formatDuration(Math.round(stats.avg_execution_time)) : 'N/A'}
          </div>
          <div className="stat-label">Avg Execution Time</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            {stats?.coverage_percentage ? `${Math.round(stats.coverage_percentage)}%` : 'N/A'}
          </div>
          <div className="stat-label">Coverage</div>
        </div>
      </div>

      {stats?.recent_executions && stats.recent_executions.length > 0 && (
        <div className="card">
          <h2 style={{ marginTop: 0, marginBottom: '1rem' }}>Recent Executions</h2>
          <DataTable
            data={stats.recent_executions}
            columns={executionColumns}
            loading={loading}
            emptyMessage="No recent executions found."
          />
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
        </div>
      )}
    </div>
  )
}
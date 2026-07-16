import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { get_test_executions, get_test_suites, update_test_execution_status } from '../api-client'
import type { TestExecutionResponse, TestExecutionListParams, TestSuiteResponse } from '../types'
import { EXECUTION_STATUS_OPTIONS, ENVIRONMENT_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function TestExecutionsPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [executions, setExecutions] = useState<TestExecutionResponse[]>([])
  const [testSuites, setTestSuites] = useState<TestSuiteResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [cancellingExecution, setCancellingExecution] = useState<string | null>(null)
  const [filters, setFilters] = useState<TestExecutionListParams>({
    test_suite_id: searchParams.get('test_suite_id') || undefined,
    status: searchParams.get('status') ? [searchParams.get('status')!] as any : [],
    environment: searchParams.get('environment') ? [searchParams.get('environment')!] as any : [],
    date_from: searchParams.get('date_from') || undefined,
    date_to: searchParams.get('date_to') || undefined
  })

  const loadExecutions = async (params: TestExecutionListParams = {}) => {
    try {
      setLoading(true)
      const cleanParams = Object.fromEntries(
        Object.entries(params).filter(([_, v]) => {
          if (Array.isArray(v)) return v.length > 0
          return v !== '' && v !== null && v !== undefined
        })
      )
      const response = await get_test_executions(cleanParams)
      setExecutions(response.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadTestSuites = async () => {
    try {
      const response = await get_test_suites({ page_size: 1000 })
      setTestSuites(response.items)
    } catch (err) {
      console.error('Failed to load test suites:', err)
    }
  }

  useEffect(() => {
    loadExecutions(filters)
  }, [filters])

  useEffect(() => {
    loadTestSuites()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof TestExecutionListParams, value: any) => {
    const newFilters = { ...filters, [key]: value }
    setFilters(newFilters)
  }

  const handleStatusFilterChange = (status: string, checked: boolean) => {
    const currentStatuses = filters.status || []
    let newStatuses
    if (checked) {
      newStatuses = [...currentStatuses, status]
    } else {
      newStatuses = currentStatuses.filter(s => s !== status)
    }
    handleFilterChange('status', newStatuses)
  }

  const handleEnvironmentFilterChange = (env: string, checked: boolean) => {
    const currentEnvs = filters.environment || []
    let newEnvs
    if (checked) {
      newEnvs = [...currentEnvs, env]
    } else {
      newEnvs = currentEnvs.filter(e => e !== env)
    }
    handleFilterChange('environment', newEnvs)
  }

  const handleCancelExecution = async (id: string) => {
    if (!window.confirm('Are you sure you want to cancel this execution?')) return
    setCancellingExecution(id)
    try {
      const updated = await update_test_execution_status(id, { status: 'cancelled' })
      setExecutions(executions.map(e => e.id === id ? updated : e))
      setToast('Execution cancelled successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setCancellingExecution(null)
    }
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

  const columns: Column<TestExecutionResponse>[] = [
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
        <div className="actions">
          <button
            className="btn btn-sm btn-primary"
            onClick={() => navigate(`/executions/${row.id}`)}
          >
            Details
          </button>
          {row.status === 'running' && (
            <button
              className="btn btn-sm btn-danger"
              onClick={() => handleCancelExecution(row.id)}
              disabled={cancellingExecution === row.id}
            >
              {cancellingExecution === row.id ? 'Cancelling...' : 'Cancel'}
            </button>
          )}
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Executions</h1>
        <button className="btn btn-primary" onClick={() => loadExecutions(filters)}>
          Refresh
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Test Suite</label>
          <select
            className="select"
            value={filters.test_suite_id || ''}
            onChange={(e) => handleFilterChange('test_suite_id', e.target.value || undefined)}
          >
            <option value="">All Test Suites</option>
            {testSuites.map(suite => (
              <option key={suite.id} value={suite.id}>{suite.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <div className="checkbox-group">
            {EXECUTION_STATUS_OPTIONS.map(status => (
              <label key={status} className="checkbox-item">
                <input
                  className="checkbox"
                  type="checkbox"
                  checked={(filters.status || []).includes(status)}
                  onChange={(e) => handleStatusFilterChange(status, e.target.checked)}
                />
                <span className="checkbox-label">{status}</span>
              </label>
            ))}
          </div>
        </div>
        <div className="filter-group">
          <label className="filter-label">Environment</label>
          <div className="checkbox-group">
            {ENVIRONMENT_OPTIONS.map(env => (
              <label key={env} className="checkbox-item">
                <input
                  className="checkbox"
                  type="checkbox"
                  checked={(filters.environment || []).includes(env)}
                  onChange={(e) => handleEnvironmentFilterChange(env, e.target.checked)}
                />
                <span className="checkbox-label">{env}</span>
              </label>
            ))}
          </div>
        </div>
        <div className="filter-group">
          <label className="filter-label">Date From</label>
          <input
            className="input"
            type="date"
            value={filters.date_from || ''}
            onChange={(e) => handleFilterChange('date_from', e.target.value || undefined)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input
            className="input"
            type="date"
            value={filters.date_to || ''}
            onChange={(e) => handleFilterChange('date_to', e.target.value || undefined)}
          />
        </div>
      </div>

      {error && (
        <div className="card" style={{ background: 'rgba(239, 68, 68, 0.05)', borderColor: 'var(--danger)' }}>
          <p style={{ color: 'var(--danger)', margin: 0 }}>Error: {error}</p>
        </div>
      )}

      <DataTable
        data={executions}
        columns={columns}
        loading={loading}
        emptyMessage="No test executions found."
      />

      {toast && (
        <div className={`toast ${error ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}
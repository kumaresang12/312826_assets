import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { get_test_suites, create_test_suite, update_test_suite, delete_test_suite, create_test_execution } from '../api-client'
import type { TestSuiteResponse, TestSuiteRequest, TestSuiteListParams } from '../types'
import { TEST_TYPE_OPTIONS, TEST_SUITE_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function TestSuitesPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [suites, setSuites] = useState<TestSuiteResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editingSuite, setEditingSuite] = useState<TestSuiteResponse | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [runningTest, setRunningTest] = useState<string | null>(null)
  const [filters, setFilters] = useState<TestSuiteListParams>({
    service_name: searchParams.get('service_name') || '',
    test_type: (searchParams.get('test_type') as any) || '',
    status: (searchParams.get('status') as any) || ''
  })
  const [formData, setFormData] = useState<TestSuiteRequest>({
    name: '',
    description: '',
    service_name: '',
    test_type: 'functional',
    endpoints: [],
    configuration: {},
    status: 'draft'
  })

  const loadSuites = async (params: TestSuiteListParams = {}) => {
    try {
      setLoading(true)
      const cleanParams = Object.fromEntries(
        Object.entries(params).filter(([_, v]) => v !== '' && v !== null && v !== undefined)
      )
      const response = await get_test_suites(cleanParams)
      setSuites(response.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSuites(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof TestSuiteListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined }
    setFilters(newFilters)
  }

  const handleCreate = () => {
    setEditingSuite(null)
    setFormData({
      name: '',
      description: '',
      service_name: '',
      test_type: 'functional',
      endpoints: [],
      configuration: {},
      status: 'draft'
    })
    setShowModal(true)
  }

  const handleEdit = (suite: TestSuiteResponse) => {
    setEditingSuite(suite)
    setFormData({
      name: suite.name,
      description: suite.description || '',
      service_name: suite.service_name,
      test_type: suite.test_type,
      endpoints: suite.endpoints || [],
      configuration: suite.configuration || {},
      status: suite.status
    })
    setShowModal(true)
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this test suite?')) return
    try {
      await delete_test_suite(id)
      setSuites(suites.filter(s => s.id !== id))
      setToast('Test suite deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleRunTests = async (suiteId: string) => {
    setRunningTest(suiteId)
    try {
      const execution = await create_test_execution({
        test_suite_id: suiteId,
        environment: 'dev',
        triggered_by: 'manual'
      })
      setToast('Test execution started')
      navigate(`/executions`)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setRunningTest(null)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const endpoints = typeof formData.endpoints === 'string' 
        ? JSON.parse(formData.endpoints as string || '[]')
        : formData.endpoints || []
      
      const configuration = typeof formData.configuration === 'string'
        ? JSON.parse(formData.configuration as string || '{}')
        : formData.configuration || {}

      const payload = {
        ...formData,
        endpoints,
        configuration
      }

      if (editingSuite) {
        const updated = await update_test_suite(editingSuite.id, payload)
        setSuites(suites.map(s => s.id === updated.id ? updated : s))
        setToast('Test suite updated successfully')
      } else {
        const created = await create_test_suite(payload)
        setSuites([...suites, created])
        setToast('Test suite created successfully')
      }
      setShowModal(false)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const getStatusBadgeClass = (status: string): string => {
    switch (status) {
      case 'active': return 'badge-active'
      case 'disabled': return 'badge-disabled'
      case 'draft': return 'badge-draft'
      default: return 'badge-draft'
    }
  }

  const getTestTypeBadgeClass = (testType: string): string => {
    switch (testType) {
      case 'functional': return 'badge-functional'
      case 'contract': return 'badge-contract'
      case 'performance': return 'badge-performance'
      case 'reliability': return 'badge-reliability'
      default: return 'badge-functional'
    }
  }

  const getCoverageClass = (coverage?: number): string => {
    if (!coverage) return 'progress-low'
    if (coverage <= 50) return 'progress-low'
    if (coverage <= 80) return 'progress-medium'
    return 'progress-high'
  }

  const columns: Column<TestSuiteResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'service_name', header: 'Service Name' },
    {
      key: 'test_type',
      header: 'Test Type',
      render: (value) => (
        <span className={`badge ${getTestTypeBadgeClass(String(value))}`}>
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
      key: 'current_coverage',
      header: 'Coverage',
      render: (value) => (
        <div style={{ width: '100px' }}>
          <div className="progress-bar">
            <div
              className={`progress-fill ${getCoverageClass(value as number)}`}
              style={{ width: `${(value as number) || 0}%` }}
            />
          </div>
          <div style={{ fontSize: '0.75rem', textAlign: 'center', marginTop: '0.25rem' }}>
            {Math.round((value as number) || 0)}%
          </div>
        </div>
      )
    },
    {
      key: 'updated_at',
      header: 'Last Updated',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            className="btn btn-sm btn-primary"
            onClick={() => navigate(`/test-suites/${row.id}`)}
          >
            Details
          </button>
          <button
            className="btn btn-sm btn-success"
            onClick={() => handleRunTests(row.id)}
            disabled={runningTest === row.id}
          >
            {runningTest === row.id ? 'Starting...' : 'Run Tests'}
          </button>
          <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Suites</h1>
        <button className="btn btn-primary" onClick={handleCreate}>
          + Add Test Suite
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Service Name</label>
          <input
            className="input"
            type="text"
            placeholder="Filter by service..."
            value={filters.service_name || ''}
            onChange={(e) => handleFilterChange('service_name', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Test Type</label>
          <select
            className="select"
            value={filters.test_type || ''}
            onChange={(e) => handleFilterChange('test_type', e.target.value)}
          >
            <option value="">All Types</option>
            {TEST_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {TEST_SUITE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">&nbsp;</label>
          <button className="btn btn-secondary" onClick={() => loadSuites(filters)}>
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="card" style={{ background: 'rgba(239, 68, 68, 0.05)', borderColor: 'var(--danger)' }}>
          <p style={{ color: 'var(--danger)', margin: 0 }}>Error: {error}</p>
        </div>
      )}

      <DataTable
        data={suites}
        columns={columns}
        loading={loading}
        emptyMessage="No test suites found. Create your first test suite to get started."
      />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingSuite ? 'Edit Test Suite' : 'Create Test Suite'}
              </h2>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input
                    className="form-input"
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={formData.description || ''}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Service Name</label>
                  <input
                    className="form-input"
                    type="text"
                    required
                    value={formData.service_name}
                    onChange={(e) => setFormData({ ...formData, service_name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Test Type</label>
                  <select
                    className="form-select"
                    required
                    value={formData.test_type}
                    onChange={(e) => setFormData({ ...formData, test_type: e.target.value as any })}
                  >
                    {TEST_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Endpoints (JSON Array)</label>
                  <textarea
                    className="form-textarea"
                    placeholder='["/api/endpoint1", "/api/endpoint2"]'
                    value={typeof formData.endpoints === 'string' ? formData.endpoints : JSON.stringify(formData.endpoints || [])}
                    onChange={(e) => setFormData({ ...formData, endpoints: e.target.value as any })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Configuration (JSON)</label>
                  <textarea
                    className="form-textarea"
                    placeholder='{"timeout": 30, "retries": 3}'
                    value={typeof formData.configuration === 'string' ? formData.configuration : JSON.stringify(formData.configuration || {})}
                    onChange={(e) => setFormData({ ...formData, configuration: e.target.value as any })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  >
                    {TEST_SUITE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingSuite ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}